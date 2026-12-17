#!/usr/bin/env node
// Sports Algo nightly text: tomorrow's Comp games and My Teams games, sent at 11:59 PM by the Mac.
// Comp = a ranked college team (AP Top 25) or a top-4 team in its pro conference, the same as the home page.
// My Teams come from Logs/my-teams.json in your profile folder (the site keeps it up to date), else from
// Logs/sports-algo-paper.json. The text goes to text_to in Logs/alerts.json (iMessage from this Mac), and to the ntfy app too
// when phone is on there.
//
// Try it:      node tools/daily-digest.js --dry          (prints the text, sends nothing)
// Send now:    node tools/daily-digest.js
// Schedule it: bash tools/install-digest.sh              (every night at 11:59 PM; undo with --remove)
// Options: --dry   --day 2026-12-13 (that day instead of tomorrow)   --to 5551234567 (that number this once)
//          --file path/to/sports-algo-paper.json
// If the Mac was asleep at 11:59 PM, launchd runs it when the Mac wakes. Before noon that run lists today's games
// (the ones the missed text was about); after noon it lists tomorrow's.
const path=require('path'),vm=require('vm');
const R=require('./record-picks.js'),AL=require('./alerts.js');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:d};
const DRY=process.argv.includes('--dry'),ALERTS=path.join(path.dirname(R.FILE),'alerts.json');
const LEAGUES=['nfl','nba','nhl','mlb','cfb','cbb'],LG={nfl:'NFL',nba:'NBA',nhl:'NHL',mlb:'MLB',cfb:'College football',cbb:'College basketball'};
const TZ='America/Los_Angeles';

// My Teams matching, the same rules as the home page (js/pages/home.js)
const grp=sp=>sp==='cbb'||sp==='cfb'?'college':sp;
const nrm=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9]+/g,' ').trim();
const isMyTeam=(MY,t,sp)=>MY.some(m=>m.g===grp(sp)&&((m.abbr&&t.abbr&&m.abbr===t.abbr)||(nrm(m.loc)===nrm(t.loc)&&(grp(sp)==='college'||nrm(m.name)===nrm(t.name)))));

// which day: tomorrow (Pacific), or today when a missed 11:59 PM run fires the next morning
function dayFor(now,ptKey,ptShift){const h=+new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',hourCycle:'h23'}).format(now);
 const today=ptKey(now);return h<12?today:ptShift(today,1)}
const ptTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const dayName=d=>new Date(d+'T20:00Z').toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});

// one league's games for the day: the Comp and My Teams ones, with why each is listed
// st = pro standings (abbr -> {conf, seed, comp}), or null for college
function pickGames(sp,games,MY,st,name){const out=[];
 for(const g of games){if(!g||!g.a||!g.h)continue;
  const comp=t=>grp(sp)==='college'?(t.rank?`#${t.rank}`:''):(()=>{const x=st&&t.abbr?st.get(t.abbr):null;return x&&x.comp?`${x.conf} #${x.seed}`:''})();
  const ca=comp(g.a),ch=comp(g.h),mine=isMyTeam(MY,g.a,sp)||isMyTeam(MY,g.h,sp);
  if(!ca&&!ch&&!mine)continue;
  const nm=(t,c)=>grp(sp)==='college'&&t.rank?`#${t.rank} ${name(t,sp)}`:name(t,sp);
  const tags=grp(sp)==='college'?[]:[[g.a,ca],[g.h,ch]].filter(x=>x[1]).map(([t,c])=>`${t.abbr||name(t,sp)} ${c}`);
  out.push({t:g.t,mine,comp:!!(ca||ch),line:`${mine?'★ ':''}${nm(g.a,ca)} @ ${nm(g.h,ch)} · ${g.st==='post'?'Final':ptTime(g.t)}${tags.length?' · '+tags.join(', '):''}`})}
 return out.sort((x,y)=>(y.mine-x.mine)||String(x.t).localeCompare(String(y.t)))}

// the whole text
function compose(day,blocks,MY){const n=blocks.reduce((s,b)=>s+b.list.length,0),mine=blocks.reduce((s,b)=>s+b.list.filter(x=>x.mine).length,0);
 const L=[`Sports Algo · ${dayName(day)}`,n?`${n} game${n>1?'s':''} to watch${mine?` (${mine} with My Teams ★)`:''} · times Pacific`:'No Comp or My Teams games.'];
 for(const b of blocks){if(!b.list.length)continue;L.push('',b.lg);for(const x of b.list)L.push(x.line)}
 if(!MY.length)L.push('','(No My Teams found in Logs/my-teams.json yet: log in on the site once with your Logs folder.)');
 const bad=blocks.filter(b=>b.err).map(b=>b.lg);if(bad.length)L.push('',`Couldn't load: ${bad.join(', ')}`);
 return L.join('\n')}

async function main(){R.boot();const GL=vm.runInThisContext('GL'),ptKey=vm.runInThisContext('ptKey'),ptShift=vm.runInThisContext('ptShift');
 const day=arg('day',dayFor(new Date(),ptKey,ptShift));
 // My Teams: your profile folder's my-teams.json (the site keeps it), else the copy in the paper file
 let MY=[];try{const v=JSON.parse(require('fs').readFileSync(path.join(path.dirname(R.FILE),'my-teams.json'),'utf8'));if(Array.isArray(v))MY=v}catch(e){}
 if(!MY.length)try{MY=R.readFile().teams||[]}catch(e){console.error(e.message)}
 const blocks=await Promise.all(LEAGUES.map(async sp=>{
  // ESPN's days are Eastern, so a late West Coast game can sit on the next one: read both, keep the Pacific day
  let games=[],err=false;
  for(const d of[day,ptShift(day,1)]){try{const r=await GL.fetchDay(sp,d);games.push(...(r.games||[]))}catch(e){if(d===day)err=true}}
  const seen=new Set();games=games.filter(g=>ptKey(g.t)===day&&!seen.has(String(g.id))&&seen.add(String(g.id)));
  let st=null;if(grp(sp)!=='college'&&games.length){try{st=await GL.standings(sp)}catch(e){}}
  return{sp,lg:LG[sp],err,list:pickGames(sp,games,MY,st,GL.name)}}));
 const msg=compose(day,blocks,MY);
 console.log(msg);if(DRY)return;
 const{c}=AL.config(ALERTS);if(c.digest===false){console.log('\nThe nightly text is off ("digest": false in Logs/alerts.json).');return}
 const to=arg('to',c.text_to);let sent=false;
 if(to){const ok=await AL.text(to,msg);console.log(ok===true?`\nTexted ${to}.`:`\nText not sent: ${ok}`);sent=ok===true}
 if(c.phone&&c.ntfy_topic){const ok=await AL.phone(c,`Sports Algo · ${dayName(day)}`,msg.split('\n').slice(1).join('\n'),3,'https://honwesley.github.io/SportsbettingAlgo/index.html');console.log(ok?'Sent to ntfy.':'ntfy push failed.');sent=sent||ok}
 if(!to&&!(c.phone&&c.ntfy_topic))console.log(`\nNowhere to send it: set your number with  node tools/record-picks.js --text-to 5551234567`);
 if(!sent)process.exitCode=1}
if(require.main===module)main().catch(e=>{console.error(e.message||e);process.exitCode=1});
module.exports={pickGames,compose,dayFor,isMyTeam};
