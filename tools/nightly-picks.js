#!/usr/bin/env node
// Sports Algo: the one Mod alert of the night (Wesley 2026-12-16). At midnight Pacific the Mac sends one notification
// (and the ntfy phone push, when "phone" is on in Logs/alerts.json): a newsletter of the day's pregame Mod picks, one line
// per pick, each backed by the Mod models that call it:
// Strength of Teams (straddle / inside combos), Muse's listed bets, Line Move (line direction), Combined Net, and any
// Mod model added to tools/mod-signals.js later. Never an iMessage. Quarter Pace calls are live, so they aren't in it.
// Line Move and Combined Net only show up once their files (line-move-picks.json, combined-net-picks.json) have the day.
//
// Try it:      node tools/nightly-picks.js --dry         (prints it, sends nothing)
// Send now:    node tools/nightly-picks.js --force       (even if tonight's already went out)
// Schedule it: bash tools/install-nightly.sh             (every night at 12:00 AM; undo with --remove)
// Options: --day 2026-12-17 (that day)   Off: "nightly": false in Logs/alerts.json
const fs=require('fs'),path=require('path'),vm=require('vm');
const R=require('./record-picks.js'),AL=require('./alerts.js'),MS=require('./mod-signals.js');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:d};
const DRY=process.argv.includes('--dry'),FORCE=process.argv.includes('--force');
const LOGS=path.dirname(R.FILE),ALERTS=path.join(LOGS,'alerts.json'),SENT=path.join(LOGS,'mod','nightly-sent.json');
const SITE='https://honwesley.github.io/SportsbettingAlgo/picks.html';
// which day: today (Pacific); a run in the last hour before midnight is about tomorrow
function dayFor(now,ptKey,ptShift){const h=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',hourCycle:'h23'}).format(now);
 const today=ptKey(now);return h>=23?ptShift(today,1):today}
const dayName=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
// a newsletter: one line per pick (game and side), backed by every Mod model that calls it, e.g.
// "MIA @ MEM Under 228.5 · backed by Strength of Teams, Combined Net · take ask ≤ 49.5¢"
// the same game however a model spells it (WSH / WAS, spaces): one line per game and side
const ALIAS={WSH:'WAS',GS:'GSW',NY:'NYK',NO:'NOP',SA:'SAS',UTAH:'UTA'};
const gameKey=g=>String(g).toUpperCase().split('@').map(t=>{t=t.trim();return ALIAS[t]||t}).join('@');
function compose(day,sigs,missing=[]){const by=new Map();
 for(const s of sigs){const k=s.pick||{},side=k.side==='over'?'Over':k.side==='under'?'Under':'',key=k.game&&side?gameKey(k.game)+':'+side:k.gid?k.gid+':'+side:String(s.title);
  const take=String(s.body||'').split('\n').find(l=>/^Take ask/.test(l));let c=by.get(key);
  if(!c){c={game:k.game||String(s.title).replace(/^Mod pick · /,'').replace(/ \((Line Move|Combined Net)\)$/,''),side,line:null,models:[],take:null};by.set(key,c)}
  if(!c.models.includes(s.strategy))c.models.push(s.strategy);
  // the line shown: a model's that quotes one (Strength of Teams, the listed bets) before Combined Net's model total
  if(k.line!=null&&(c.line==null||(take&&!c.take)))c.line=k.line;if(take&&!c.take)c.take=take.split(' · ')[0].replace('Take ask','take ask')}
 const L=[...by.values()].map(c=>`• ${c.side?`${c.game} ${c.side}${c.line!=null?' '+c.line:''}`:c.game} · backed by ${c.models.join(', ')}${c.take?' · '+c.take:''}`);
 const title=`Mod picks · ${dayName(day)}`;
 const body=(L.length?L.join('\n'):'No pregame Mod picks for today yet.')+(missing.length?`\n(${missing.join(' and ')}: not posted for today yet)`:'')+'\nPrices and limits on Mod picks.';
 return{title,body,n:L.length}}
async function main(){R.boot();const GL=vm.runInThisContext('GL'),ptKey=vm.runInThisContext('ptKey'),ptShift=vm.runInThisContext('ptShift');
 const{c}=AL.config(ALERTS);if(c.nightly===false&&!FORCE){console.log('The nightly Mod alert is off ("nightly": false in Logs/alerts.json).');return}
 const day=arg('day',dayFor(new Date(),ptKey,ptShift));
 let sent={};try{sent=JSON.parse(fs.readFileSync(SENT,'utf8'))||{}}catch(e){}
 if(sent[day]&&!FORCE&&!DRY){console.log(`Tonight's Mod alert for ${day} already went out.`);return}
 let games=[];try{games=(await GL.fetchDay('nba',day)).games||[]}catch(e){console.log("Couldn't reach ESPN for the NBA scoreboard: "+e.message)}
 let rows=[];try{rows=(await GL.standingsFull('nba')||[]).flatMap(x=>x.rows||[])}catch(e){}
 const lm=MS.readLineMove(),cn=MS.readCombinedNet(),has=(f)=>((f&&f.games)||[]).some(x=>MS.ptDay(x.kickoff)===day);
 const sigs=MS.signals({day,games,rows,lineMove:lm,combinedNet:cn});
 const missing=[!has(lm)?'Line Move':'',!has(cn)?'Combined Net':''].filter(Boolean);
 const m=compose(day,sigs,missing);console.log(m.title+'\n'+m.body);if(DRY)return;
 let ok=false;if(c.mac){const r=await AL.mac(m.title,m.body);console.log(r?'Mac notification sent.':'Mac notification not sent.');ok=ok||r}
 if(c.phone&&c.ntfy_topic){const r=await AL.phone(c,m.title,m.body,3,SITE);console.log(r?'Sent to ntfy.':'ntfy push failed.');ok=ok||r}
 if(ok){sent[day]=new Date().toISOString();for(const k of Object.keys(sent))if(k<ptShift(day,-14))delete sent[k];fs.mkdirSync(path.dirname(SENT),{recursive:true});fs.writeFileSync(SENT,JSON.stringify(sent,null,1)+'\n')}
 else process.exitCode=1}
if(require.main===module)main().catch(e=>{console.error(e.message||e);process.exitCode=1});
module.exports={compose,dayFor};
