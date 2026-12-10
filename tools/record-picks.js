#!/usr/bin/env node
// Sports Algo paper-pick recorder: Live Picks without a browser.
// Every 30 seconds it reads ESPN's scoreboards, runs the lab's model on every live game against DraftKings' live
// lines, and records each suggested line once as a paper bet (¼ Kelly from $100 a day), into the same file the
// site uses: Logs/sports-algo-paper.json. Finished games settle themselves. It uses the site's own code
// (js/core/*.js), so its picks are the same as the Live Picks page's.
//
// Run it in Terminal from the SportbettingAlgo folder, and leave the window open:
//   caffeinate -i node tools/record-picks.js
// (caffeinate keeps the Mac from going to sleep while it runs; the screen can still turn off.)
// Options: --file path/to/sports-algo-paper.json   --every 30 (seconds)   --once (one pass, then quit)
// Needs Node 18 or newer. Ctrl+C stops it.
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:d};
const FILE=path.resolve(arg('file',path.join(ROOT,'Logs','sports-algo-paper.json')));
const EVERY=Math.max(15,+arg('every',30)||30)*1000,ONCE=process.argv.includes('--once');

// ---------- the site's code, loaded the way the browser loads it (one shared set of globals) ----------
function boot(){if(global.__saBooted)return;
 if(typeof fetch!=='function'){console.error('This needs Node 18 or newer (it uses fetch). Check with: node -v');process.exit(1)}
 const mem={};global.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
 for(const f of['js/shared/tz.js','js/core/model.js','js/data/teamdata.js','js/data/teams.js','js/core/loader.js','js/core/live.js','js/core/bets.js','js/core/scan.js','js/core/paper.js'])
  vm.runInThisContext(fs.readFileSync(path.join(ROOT,f),'utf8'),{filename:f});
 global.__saBooted=true}
const G=n=>vm.runInThisContext(n); // the site's globals (GL, LV, BT, SCAN, PB, ptKey…)

// ---------- the file ----------
function readFile(){try{const t=fs.readFileSync(FILE,'utf8');if(!t.trim())return{bets:[],settings:null};const o=JSON.parse(t);return{bets:G('BT').fromFile(o).bets,settings:o.settings||null}}
 catch(e){if(e.code==='ENOENT')return{bets:[],settings:null};throw new Error(`Can't read ${FILE}: ${e.message}`)}}
function writeFile(list,settings){fs.mkdirSync(path.dirname(FILE),{recursive:true});const tmp=FILE+'.tmp';
 fs.writeFileSync(tmp,JSON.stringify(G('PB').toFile(list,settings),null,2)+'\n');fs.renameSync(tmp,FILE)}
// settings: the ones the site saved into the file (your Model and Staking boxes), else the defaults
function settingsOf(fileSettings){const S=G('SCAN').settings(null);if(fileSettings)for(const k of['thresh','fee','maxP','mom','mode'])if(fileSettings[k]!=null)S[k]=fileSettings[k];return S}

// ---------- one pass ----------
const ORDER=['nfl','nba','nhl','cfb','cbb'];
const hm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const log=(...a)=>console.log(`${hm(Date.now()).padStart(8)}  `+a.join(''));
let lastSweep=0,quietUntil=0;
async function cycle(){const GL=G('GL'),LV=G('LV'),SCAN=G('SCAN'),PB=G('PB'),BT=G('BT');
 // start from the file, so picks the browser added (or settled) aren't lost
 const F=readFile(),S=settingsOf(F.settings);PB.save(PB.mergePaper([],F.bets));const before=JSON.stringify(PB.load());
 const day=GL.today(),games={};let live=[],soon=Infinity,fails=0;
 await Promise.all(ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,day,undefined,true);games[sp]=r.games}catch(e){games[sp]=[];fails++}}));
 // finished games settle their picks
 const open=new Set(PB.load().filter(b=>!b.res).map(b=>b.sp+':'+b.gid));
 for(const sp of ORDER)for(const g of games[sp]){
  if(g.st==='post'&&open.has(sp+':'+g.id)&&g.a.score!=null&&g.h.score!=null){const n=PB.settleGame(sp,g.id,g.a.score,g.h.score);
   if(n)for(const b of PB.load().filter(b=>b.sp===sp&&String(b.gid)===String(g.id)&&b.res))log(`settled  ${GL.NAME[sp].padEnd(4)} ${b.label}: ${b.res}${b.pnl?` (${b.pnl>0?'+':'−'}$${Math.abs(b.pnl).toFixed(2)})`:''}`)}
  if(g.st==='in')live.push([sp,g]);else if(g.st==='pre')soon=Math.min(soon,Date.parse(g.t))}
 // older open picks (games that ended while the recorder was off)
 if(Date.now()-lastSweep>10*60e3){lastSweep=Date.now();const n=await PB.sweep();if(n)log(`settled ${n} older pick${n>1?'s':''}`)}
 // every live game: the feed and the live lines, then the model
 let i=0,added=0,priced=0;
 const work=async()=>{while(i<live.length){const[sp,g]=live[i++];
  const[sum,od]=await Promise.all([fetch(GL.SUMMARY(sp)+encodeURIComponent(g.id),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),GL.odds(sp,g.id).catch(()=>null)]);
  const r=sum&&LV.parse(sum,sp);if(!r||r.final||r.state==='post'||!od||!od.live)continue;
  const N={h:GL.name(g.h,sp),a:GL.name(g.a,sp)};let o;try{o=SCAN.run(sp,r,g.o||od.pre||{},od.live,S,N)}catch(e){continue}priced++;
  const have=new Set(PB.load().map(b=>b.id)),n=PB.record(sp,g,o,{...r,hs:o.I.hs,as:o.I.as},N,S.mode);added+=n;
  if(n)for(const x of o.picks)if(!have.has(PB.idOf(sp,g.id,x.label))){const b=PB.load().find(b=>b.id===PB.idOf(sp,g.id,x.label));if(b)log(`new pick ${GL.NAME[sp].padEnd(4)} ${N.a} at ${N.h} (${b.state.split(' · ')[1]||''}): ${b.label} at ${(b.listed*100).toFixed(1)}%, power ${b.power}, stake $${b.stake.toFixed(2)}`)}}};
 await Promise.all(Array.from({length:Math.min(6,live.length)},work));
 if(JSON.stringify(PB.load())!==before){
  // the browser may have saved in the meantime: merge once more just before writing
  const again=readFile();writeFile(PB.mergePaper(again.bets,PB.load()),F.settings||again.settings||null)}
 const T=PB.day(PB.today());
 return{live:live.length,priced,added,fails,soon,today:T}}

// ---------- the loop ----------
async function main(){boot();const PB=G('PB');
 console.log(`Sports Algo paper-pick recorder\nFile: ${FILE}\nEvery ${EVERY/1000} s while games are on (every 5 min when nothing is close). Ctrl+C stops it.\n`);
 let lastLine='';
 for(;;){let s;try{s=await cycle()}catch(e){log('error: '+e.message);if(ONCE)process.exitCode=1}
  if(s){const line=`${s.live} live game${s.live===1?'':'s'}${s.live?`, ${s.priced} with live lines`:''} · today ${s.today.n} pick${s.today.n===1?'':'s'}, ${s.today.w}-${s.today.l}, ${s.today.pnl>=0?'+':'−'}$${Math.abs(s.today.pnl).toFixed(2)}, bankroll $${s.today.bank.toFixed(2)}${s.fails?` · couldn't reach ESPN for ${s.fails} league${s.fails>1?'s':''}`:''}`;
   if(line!==lastLine||s.added){log(line);lastLine=line}}
  if(ONCE)break;
  // nothing on and nothing starting within 15 minutes: check every 5 minutes
  const idle=s&&!s.live&&!(s.soon-Date.now()<15*60e3);
  await new Promise(r=>setTimeout(r,idle?5*60e3:EVERY))}}
if(require.main===module)main();
module.exports={boot,cycle,main,readFile,settingsOf,FILE};
