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
// Alerts: a Mac notification and a phone push (the free ntfy app) for each new pick with power 8+, or on a Game of the
// Day or a game you follow, and an iMessage to your phone if you set a number. Settings in Logs/alerts.json (made on the
// first run). Texts: --text-to 5551234567 (saves it and turns the ntfy push off). Test them: --test-alert
// Snapshots: every live game, every update, goes into Logs/snapshots/YYYY-MM-DD.jsonl (one JSON object per line: the
// state, the pregame and live lines, what the model said about each line), and a final row when the game ends. It's
// data for testing and fitting the model; picks and texts don't use it. A row is only written when something changed.
// Live odds: every live game's in-game spread, total and moneyline (and the score) each time one moves, in
// LiveOdds/YYYY-MM-DD.jsonl; earlier days are compressed to .jsonl.gz. See tools/live-odds.js for the fields.
// Finished games: one gzipped ESPN summary (play-by-play, period scores and closing lines) per game in
// Logs/archive/<league>/<date>/<id>.json.gz, for future live replay backtests.
// Options: --file path/to/sports-algo-paper.json   --every 30 (seconds)   --once (one pass, then quit)   --no-alerts   --no-snapshots   --no-live-odds   --live-odds-dir path   --no-pregame-lines   --pregame-lines-dir path   --no-game-archive   --archive-dir path   --no-sync
// Bet sync: once node tools/sync-bets.js --setup has been run, each pass also copies bets logged on the phone (through
// the secret sync gist) into Logs/sports-algo-bets.json and the profile folder, at most once a minute.
// Needs Node 18 or newer. Ctrl+C stops it.
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0&&process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:d};
const FILE=path.resolve(arg('file',path.join(ROOT,'Logs','sports-algo-paper.json')));
const EVERY=Math.max(15,+arg('every',30)||30)*1000,ONCE=process.argv.includes('--once'),QUIET=process.argv.includes('--no-alerts');
const NOSYNC=process.argv.includes('--no-sync');
// Mod account (Wesley 2026-12-16): the paper file takes only the Mod models' calls (tools/mod-paper.js), no power-score picks.
// --all-paper records the power-score picks anyway.
const MP=require('./mod-paper.js'),MODACCT=()=>!process.argv.includes('--all-paper')&&MP.isMod(path.dirname(FILE));
const AL=require('./alerts.js'),ALERTS=path.join(path.dirname(FILE),'alerts.json'),SNAPS=!process.argv.includes('--no-snapshots');
// live odds log (tools/live-odds.js): every live game's in-game spread, total and moneyline, one compressed file a day in LiveOdds/
const LIVEODDS=!process.argv.includes('--no-live-odds'),LO=require('./live-odds.js').make(path.resolve(arg('live-odds-dir',path.join(ROOT,'LiveOdds'))));
const PREGAME=!process.argv.includes('--no-pregame-lines'),PGS=require('./pregame-lines.js').SPORTS,PG=require('./pregame-lines.js').make(path.resolve(arg('pregame-lines-dir',path.join(path.dirname(FILE),'..','PregameOdds'))));
const ARCHIVE=!process.argv.includes('--no-game-archive'),GA=require('./game-archive.js').make(path.resolve(arg('archive-dir',path.join(path.dirname(FILE),'archive'))));

// ---------- the site's code, loaded the way the browser loads it (one shared set of globals) ----------
function boot(){if(global.__saBooted)return;
 if(typeof fetch!=='function'){console.error('This needs Node 18 or newer (it uses fetch). Check with: node -v');process.exit(1)}
 const mem={};global.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
 for(const f of['js/shared/tz.js','js/core/model.js','js/data/teamdata.js','js/data/teams.js','js/core/loader.js','js/core/live.js','js/core/bets.js','js/core/scan.js','js/core/paper.js','js/core/kalshi.js'])
  vm.runInThisContext(fs.readFileSync(path.join(ROOT,f),'utf8'),{filename:f});
 global.__saBooted=true}
const G=n=>vm.runInThisContext(n); // the site's globals (GL, LV, BT, SCAN, PB, ptKey…)

// ---------- the file ----------
function readFile(){try{const t=fs.readFileSync(FILE,'utf8');if(!t.trim())return{bets:[],settings:null,follow:null};const o=JSON.parse(t);return{bets:G('BT').fromFile(o).bets,settings:o.settings||null,follow:Array.isArray(o.follow)?o.follow:null,teams:Array.isArray(o.my_teams)?o.my_teams:null,reset_at:o.reset_at||null}}
 catch(e){if(e.code==='ENOENT')return{bets:[],settings:null,follow:null};throw new Error(`Can't read ${FILE}: ${e.message}`)}}
// reset_at: picks the browser holds from before it are dropped when it reads the file (paper.js take), so keep it
function writeFile(list,settings,follow,teams,reset_at){fs.mkdirSync(path.dirname(FILE),{recursive:true});const tmp=FILE+'.tmp';
 const o=G('PB').toFile(list,settings,follow,teams);if(reset_at&&!o.reset_at)o.reset_at=reset_at;fs.writeFileSync(tmp,JSON.stringify(o,null,2)+'\n');fs.renameSync(tmp,FILE)}
// settings: the ones the site saved into the file (your Model and Staking boxes), else the defaults
function settingsOf(fileSettings){const S=G('SCAN').settings(null);if(fileSettings)for(const k of['thresh','fee','maxP','mom','mode'])if(fileSettings[k]!=null)S[k]=fileSettings[k];return S}


// ---------- game snapshots: Logs/snapshots/YYYY-MM-DD.jsonl ----------
// One line per live game per update (skipped when nothing changed), then {type:'final'} with the final score.
// Fields: t, sp, gid, gt, away, home; state {period, clock (minutes left in the period), hs, as, poss, ytg, down, dist,
// pp, rounds, half, detail; baseball: top, outs, bases (bits: 1 first, 2 second, 4 third)}; pre and live (the lines as they came: American odds from DraftKings, probabilities from
// Kalshi); model {tRem, meanM, meanT, sdM, sdT, wH (home win), mom, src, tsrc; for fights pFin, pDec}; lines [{k, label,
// price, mp (model), edge, power, pick}] (pick = taken after the stale-feed guards); held [{k, why}]; set (settings).
const SNAPDIR=path.join(path.dirname(FILE),'snapshots'),SNAP={day:'',last:new Map(),seen:new Set(),fin:new Set(),n:0};
const r4=v=>typeof v==='number'?(isFinite(v)?Math.round(v*1e4)/1e4:null):v==null?null:v;
const snapFile=day=>path.join(SNAPDIR,day+'.jsonl');
function snapDay(day){if(SNAP.day===day)return;Object.assign(SNAP,{day,n:0});SNAP.last.clear();SNAP.seen.clear();SNAP.fin.clear();
 // after a restart: which games already have rows (so their finals still get written) and which are done
 try{for(const l of fs.readFileSync(snapFile(day),'utf8').split('\n')){if(!l)continue;try{const x=JSON.parse(l),k=x.sp+':'+x.gid;if(x.type==='final')SNAP.fin.add(k);else{SNAP.seen.add(k);SNAP.n++}}catch(e){}}}catch(e){}}
function snapAdd(day,row){try{fs.mkdirSync(SNAPDIR,{recursive:true});fs.appendFileSync(snapFile(day),JSON.stringify(row)+'\n');return true}catch(e){log('snapshot not saved: '+e.message);return false}}
function snapshot(day,sp,g,r,od,o,N,S){const I=o.I,m=o.m,k=sp+':'+g.id;
 const wH=m.mma?m.wH:G('sumIf')(m.D.pm,x=>x>0)+(m.D.pm.get(0)||0)/2;
 const state={period:I.period,clock:r4(I.clock),hs:I.hs,as:I.as,poss:I.poss||0,ytg:I.ytg,down:r4(I.down),dist:r4(I.dist),pp:r4(I.pp),rounds:I.rounds||undefined,half:!!r.half,detail:r.detail||g.sd||'',...(sp==='mlb'?{top:I.half!=='bot',outs:I.outs,bases:I.bases}:{})};
 const sig=JSON.stringify([state,od.live,o.lines.filter(x=>x.pick).map(x=>x.key)]); // a row when the state, the lines or the picks taken changeif(SNAP.last.get(k)===sig)return false;
 const row={t:new Date().toISOString(),sp,gid:String(g.id),gt:g.t||null,away:N.a,home:N.h,state,pre:od.pre||g.o||null,live:od.live||null,
  model:Object.assign({tRem:r4(m.tRem),meanM:r4(m.meanM),meanT:r4(m.meanT),sdM:r4(m.sM),sdT:r4(m.sT),wH:r4(wH),mom:r4(m.momIdx),src:m.src,tsrc:m.tsrc},m.mma?{pFin:r4(m.pFin),pDec:r4(m.pDec)}:{}),
  lines:o.lines.map(x=>({k:x.key+(x.yes===false&&S.mode==='yn'?'-':''),label:x.label,price:r4(x.listed),mp:r4(x.mp),edge:r4(x.edge),power:isFinite(x.power)?Math.round(x.power*10)/10:null,pick:!!x.pick})),
  held:(o.held||[]).map(h=>({k:h.x.key,why:h.why})),set:{mom:S.mom,thresh:S.thresh,fee:S.fee,maxP:S.maxP,mode:S.mode}};
 if(!snapAdd(day,row))return false;SNAP.last.set(k,sig);SNAP.seen.add(k);SNAP.n++;return true}
function snapFinal(day,sp,g){const k=sp+':'+g.id;if(!SNAP.seen.has(k)||SNAP.fin.has(k)||g.a.score==null||g.h.score==null)return;
 if(snapAdd(day,{type:'final',t:new Date().toISOString(),sp,gid:String(g.id),gt:g.t||null,away:g.a.loc||g.a.name,home:g.h.loc||g.h.name,as:+g.a.score,hs:+g.h.score,x:g.mma&&g.mma.x||null}))SNAP.fin.add(k)}

// ---------- week-ahead lines for v6.4 (NFL totals, college football spreads) ----------
// The day's scoreboard only shows today's games, so NFL lines were first saved on game day: hours old, not openers.
// Every 30 minutes this also reads the next 8 days of NFL and college football and saves any new pregame line, so paper
// tracking sees lines days ahead (model/backtesting/v6.4-prereg.json, stage 2). Same file and format as today's lines.
const AHEAD={nfl:'football/nfl/scoreboard?',cfb:'football/college-football/scoreboard?groups=80&limit=300&'},AHEAD_DAYS=8,AHEAD_EVERY=30*60e3;let aheadAt=0;
async function aheadLines(GL,pg=PG,force=false){if(!force&&Date.now()-aheadAt<AHEAD_EVERY)return 0;aheadAt=Date.now();let n=0;
 // one request per day (ESPN answered a date range with HTTP 400), the same day format the site's own fetchDay uses
 const ymd=t=>new Date(t).toISOString().slice(0,10).replace(/-/g,'');
 for(const [sp,url] of Object.entries(AHEAD))for(let d=0;d<=AHEAD_DAYS;d++){const day=ymd(Date.now()+d*864e5);
  try{const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+url+'dates='+day);if(!r.ok)throw new Error('HTTP '+r.status);
   for(const g of GL.parse(await r.json()))if(g.st==='pre'&&pg.game(sp,g,{a:GL.name(g.a,sp),h:GL.name(g.h,sp)}))n++}
  catch(e){log('week-ahead lines ('+sp+' '+day+'): '+e.message)}}
 if(n)log(`week-ahead lines: ${n} new NFL/college line${n===1?'':'s'} saved`);return n}

// ---------- one pass ----------
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb','mma'];
const BET_LEAGUES=new Set(['nba']); // Wesley 2026-12-15: NBA-only paper bets; other leagues still recorded/archived, no bets
const hm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const log=(...a)=>console.log(`${hm(Date.now()).padStart(8)}  `+a.join(''));
let lastSweep=0,quietUntil=0;
// the Robinhood page for a game (a fight's comes from Kalshi's listing, looked up in this pass)
const rhOf=(GL,sp,g)=>sp==='mma'?(GL.betLinks('mma',g).robinhood||null):GL.rhLink(sp,g);
// what the model suggests right now, game by game ('sp:id' → entries), for the texted list. A game whose feed or lines
// didn't load this pass keeps its last entries, so a hiccup isn't texted as lines going away.
const BOARD=new Map(),ENDED=new Set();
// stale-feed guards (SCAN.guard): what each game's last update looked like
const GUARDS=new Map();
// Game of the Day, as the home page picks it: needs a Comp team (ranked in college, top 4 in the pros' conferences)
const ST={};async function standings(GL){for(const sp of['nba','nfl','nhl','mlb'])if(!ST[sp]||Date.now()-ST[sp].at>3*36e5){try{ST[sp]={m:await GL.standings(sp),at:Date.now()}}catch(e){}}}
function gotdIds(GL,sp,games){if(sp==='mma')return new Set((games||[]).filter(g=>g.mma&&g.mma.main).map(g=>String(g.id))); // a card's main event
 const comp=(t,s)=>s==='cbb'||s==='cfb'?!!t.rank:!!(ST[s]&&ST[s].m&&t.abbr&&(ST[s].m.get(t.abbr)||{}).comp);
 const place=(t,s)=>{const x=ST[s]&&ST[s].m&&t.abbr?ST[s].m.get(t.abbr):null;return x&&x.comp?x.seed:null};
 return new Set(GL.gotd(games||[],sp,{comp,place}).map(x=>String(x.g.id)))}
async function cycle(alerts){const GL=G('GL'),LV=G('LV'),SCAN=G('SCAN'),PB=G('PB'),BT=G('BT');
 // start from the file, so picks the browser added (or settled) aren't lost
 const F=readFile(),S=settingsOf(F.settings),MOD=MODACCT();PB.setBank(MOD?MP.BANK:0); // Mod: MP.BANK a day ($2,000)
 PB.save(PB.mergePaper([],F.bets));const before=JSON.stringify(PB.load());
 // Mod account: anything else in the file (power-score picks from an older recorder or browser) comes out
 if(MOD)PB.save(PB.load().filter(MP.modPick));
 const day=GL.today(),games={},fresh=[];let live=[],soon=Infinity,fails=0;await standings(GL);if(SNAPS)snapDay(day);
 if(LIVEODDS){const p=LO.start(day);if(p)log(`live odds: compressed ${p} earlier day${p>1?'s':''} into .jsonl.gz`)}
 if(PREGAME){const p=PG.start(day);if(p)log(`pregame lines: compressed ${p} earlier day${p>1?'s':''} into .jsonl.gz`)}
 await Promise.all(ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,day,undefined,true);games[sp]=r.games}catch(e){games[sp]=[];fails++}}));
 if(PREGAME)for(const sp of PGS)for(const g of games[sp]||[])if(g.st==='pre')try{PG.game(sp,g,{a:GL.name(g.a,sp),h:GL.name(g.h,sp)})}catch(e){log('pregame lines error: '+e.message)}
 if(PREGAME)await aheadLines(GL);
 // finished games settle their picks
 const open=new Set(PB.load().filter(b=>!b.res).map(b=>b.sp+':'+b.gid));
 for(const sp of ORDER)for(const g of games[sp]){
  if(g.st==='post'&&open.has(sp+':'+g.id)&&g.a.score!=null&&g.h.score!=null){const n=PB.settleGame(sp,g.id,g.a.score,g.h.score,g.mma&&g.mma.x);
   if(n)for(const b of PB.load().filter(b=>b.sp===sp&&String(b.gid)===String(g.id)&&b.res))log(`settled  ${GL.NAME[sp].padEnd(4)} ${b.label}: ${b.res}${b.pnl?` (${b.pnl>0?'+':'−'}$${Math.abs(b.pnl).toFixed(2)})`:''}`)}
  if(SNAPS&&g.st==='post'&&!/postpon|cancel/i.test(String(g.sd||'')))snapFinal(day,sp,g);
  if(LIVEODDS&&g.st==='post'&&!/postpon|cancel/i.test(String(g.sd||'')))try{LO.final(sp,g)}catch(e){}
  if(g.st==='in')live.push([sp,g]);else if(g.st==='pre')soon=Math.min(soon,Date.parse(g.t))}
 // Save each completed ESPN feed once. Existing files are checked before a network call, so subsequent
 // recorder passes are free. Six workers keep large college slates from blocking one request at a time.
 let archived=0,archiveFails=0;
 if(ARCHIVE){const finals=[];for(const sp of ORDER)for(const g of games[sp]||[])if(g.st==='post'&&!/postpon|cancel/i.test(String(g.sd||''))&&!GA.exists(sp,GA.day(g.t),g.id))finals.push([sp,g]);
  let ai=0;const archiveWork=async()=>{while(ai<finals.length){const[sp,g]=finals[ai++],r=await GA.game(sp,g,GL.SUMMARY(sp)+encodeURIComponent(g.id));
    if(r.status==='saved')archived++;else if(r.status==='failed'){archiveFails++;log(`game archive (${sp} ${g.id}): ${r.error}`)}}};
  await Promise.all(Array.from({length:Math.min(6,finals.length)},archiveWork));if(archived)log(`game archive: ${archived} finished game${archived===1?'':'s'} saved`)}
 // older open picks (games that ended while the recorder was off)
 if(Date.now()-lastSweep>10*60e3){lastSweep=Date.now();const n=await PB.sweep();if(n)log(`settled ${n} older pick${n>1?'s':''}`)}
 // every live game: the feed and the live lines, then the model
 let i=0,added=0,priced=0;
 const work=async()=>{while(i<live.length){const[sp,g]=live[i++];
  let sum=null,od=null,r=null;
  // a fight: the round and clock from the scoreboard, Kalshi's prices as the live lines
  if(sp==='mma'){const f=await GL.mmaLive(g,true).catch(()=>null);if(f){r=f.r;od=f.lo}}
  else{[sum,od]=await Promise.all([fetch(GL.SUMMARY(sp)+encodeURIComponent(g.id),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),GL.odds(sp,g.id).catch(()=>null)]);r=sum&&LV.parse(sum,sp)}
  const gk=sp+':'+g.id;if(r&&(r.final||r.state==='post')){BOARD.delete(gk);continue}if(!r||!od||!od.live)continue;
  const N={h:GL.name(g.h,sp),a:GL.name(g.a,sp)};if(LIVEODDS&&sp!=='mma')try{LO.game(sp,g,r,od,N)}catch(e){log('live odds error: '+e.message)}let o;try{o=SCAN.guard(GUARDS,gk,sp,SCAN.run(sp,r,g.o||od.pre||{},od.live,S,N))}catch(e){continue}priced++;
  if(SNAPS)try{snapshot(day,sp,g,r,od,o,N,S)}catch(e){log('snapshot error: '+e.message)}
  {const st=PB.stateOf(sp,{...r,hs:o.I.hs,as:o.I.as},N),rh=rhOf(GL,sp,g),gd=gotdIds(GL,sp,games[sp]).has(String(g.id)),fo=!!(F.follow&&F.follow.includes(gk));
   BOARD.set(gk,o.picks.map(x=>({key:`${gk}:${x.key}${S.mode==='yn'?(x.yes?'+':'-'):''}`,gk,sp,lg:sp==='mma'&&g.mma?g.mma.lg:GL.NAME[sp],am:G('toAm')(x.listed),rh,gotd:gd,followed:fo,
    b:{away:N.a,home:N.h,state:st,label:x.label,listed:x.listed,power:isFinite(x.power)?Math.round(x.power*10)/10:null}})))}
  const have=new Set(PB.load().map(b=>b.id)),n=!MOD&&BET_LEAGUES.has(sp)?PB.record(sp,g,o,{...r,hs:o.I.hs,as:o.I.as},N,S.mode):0;added+=n;
  if(n)for(const x of o.picks)if(!have.has(PB.idOf(sp,g.id,x.label))){const b=PB.load().find(b=>b.id===PB.idOf(sp,g.id,x.label));if(!b)continue;
   log(`new pick ${GL.NAME[sp].padEnd(4)} ${N.a} at ${N.h} (${b.state.split(' · ')[1]||''}): ${b.label} at ${(b.listed*100).toFixed(1)}%, power ${b.power}, stake $${b.stake.toFixed(2)}`);
   fresh.push({sp,lg:GL.NAME[sp],b,am:G('toAm')(b.listed),rh:rhOf(GL,sp,g),gotd:gotdIds(GL,sp,games[sp]).has(String(g.id)),followed:!!(F.follow&&F.follow.includes(sp+':'+g.id))})}}};
 await Promise.all(Array.from({length:Math.min(6,live.length)},work));
 // Mod signals (tools/mod-signals.js): the Mod paper picks, and the live alerts when they're on
 const LIVE=!!(alerts&&alerts.live_alerts===true),MODONLY=!!(alerts&&alerts.mod_only!==false);let sig=[];
 if(MOD||(LIVE&&MODONLY)){try{const MS=require('./mod-signals.js');let rows=[];try{rows=(await GL.standingsFull('nba')||[]).flatMap(c=>c.rows||[])}catch(e){}
   sig=MS.signals({day,games:games.nba||[],rows,lineMove:MS.readLineMove(),combinedNet:MS.readCombinedNet()})}catch(e){log('mod signals failed: '+e.message)}}
 // Mod account: tonight's Quarter Pace paper calls (yesterday's too, for games past midnight) and the pregame Mod signals
 if(MOD){try{const yd=new Date(Date.parse(day+'T12:00:00Z')-864e5).toISOString().slice(0,10);
   // totals only at each game's Kalshi strikes (Wesley 2026-12-18): tonight's ladders; an open pregame pick off its game's ladder is re-logged at the right strike
   let lad=new Map();try{lad=await G('KX').totalLadders('nba',(games.nba||[]).filter(g=>g.st==='pre'))}catch(e){log('Kalshi strikes unavailable ('+e.message+'): even + .5 for now')}
   const L0=PB.load(),off=L0.filter(b=>MP.offLadder(b,lad));if(off.length)PB.save(L0.filter(b=>!off.includes(b)));
   const n=MP.add(PB,BT,[...MP.qpCalls(yd),...MP.qpCalls(day),...MP.signalCalls(day,sig.filter(x=>x.pick&&(games.nba||[]).some(g=>g.st==='pre'&&String(g.id)===String(x.pick.gid))),undefined,undefined,lad)],isFinite(+S.fee)?+S.fee:.02);
   if(n){added+=n;for(const b of PB.load().slice(0,n))log(`mod paper: ${b.away} @ ${b.home} ${b.label} · ${String(b.notes).split(' · ')[0]}`)}
   if(off.length){const cur=PB.load();for(const o of off){const nb=cur.find(b=>b.id===o.id);if(nb){nb.rev=(o.rev||0)+1;log(`mod paper: ${o.away} @ ${o.home} ${o.label} moved to ${nb.label} (Kalshi strikes)`)}else cur.push(o)}PB.save(cur)}}catch(e){log('mod paper failed: '+e.message)}}
 if(JSON.stringify(PB.load())!==before){
  // the browser may have saved in the meantime: merge once more just before writing
  const again=readFile();const L=PB.mergePaper(again.bets,PB.load());writeFile(MOD?L.filter(MP.modPick):L,again.settings||F.settings||null,again.follow||F.follow||null,again.teams||F.teams||null,again.reset_at||F.reset_at||(MOD?MP.RESET:null))}
 // D after Q3 (Wesley 2026-12-18): a Telegram alert the moment the Quarter Pace watcher logs a break where D fires (Kalshi
 // main line 3+ off the reset): game, side, line, limit (bid + 1¢) and contracts at ⅛ Kelly. Once per game, only for
 // breaks under 20 minutes old (so a restart doesn't replay old ones). Off with "d_alerts": false in Logs/alerts.json.
 if(alerts&&alerts.d_alerts!==false){try{const TG=require('./telegram.js'),tg=TG.config(),SENT=path.join(path.dirname(FILE),'mod','d-alerts-sent.json');let sent={};try{sent=JSON.parse(fs.readFileSync(SENT,'utf8'))||{}}catch(e){}
   const yd=new Date(Date.parse(day+'T12:00:00Z')-864e5).toISOString().slice(0,10);let ch=false;
   for(const d of[...MP.dCalls(yd),...MP.dCalls(day)]){const k=d.gid+':endQ3';if(sent[k]||!(Date.now()-Date.parse(d.at)<20*60e3))continue;
    const t=MP.dAlertText(d),r=tg?await TG.send(tg,t):'no Telegram bot set up (node tools/telegram.js --setup <token>)';
    if(r===true||!tg){sent[k]=new Date().toISOString();ch=true}log(r===true?`D alert sent: ${d.game} ${d.side==='u'?'Under':'Over'} ${d.L} at ${d.limit}¢`:`D alert not sent (${d.game}): ${r}`);
    if(!tg&&alerts.mac)try{await AL.mac('D · after Q3 · '+d.game,t)}catch(e){}}
   if(ch){for(const k of Object.keys(sent))if(Date.now()-Date.parse(sent[k])>14*864e5)delete sent[k];fs.mkdirSync(path.dirname(SENT),{recursive:true});fs.writeFileSync(SENT,JSON.stringify(sent,null,1)+'\n')}}catch(e){log('D alert failed: '+e.message)}}
 // live alerts: off unless alerts.json has "live_alerts": true (Wesley 2026-12-16: one alert a night instead, tools/nightly-picks.js).
 // Then Mod signals only (mod_only, default true); the old pick alerts and list texts only with mod_only:false
 let alerted=0;
 if(LIVE&&MODONLY){try{const MS=require('./mod-signals.js');const F2=MS.fresh(sig,path.join(path.dirname(FILE),'mod','alerts-sent.json'));
   if(F2.list.length){alerted=await AL.mod(alerts,F2.list);F2.mark();for(const x of F2.list)log('mod signal: '+x.title)}}catch(e){log('mod alert failed: '+e.message)}}
 else if(LIVE&&fresh.length){try{alerted=await AL.send(alerts,fresh)}catch(e){log('alert failed: '+e.message)}}
 // games that are over (or no longer on the scoreboard as live) leave the list
 const liveKeys=new Set(live.map(([sp,g])=>sp+':'+g.id));for(const k of[...BOARD.keys()])if(!liveKeys.has(k)){BOARD.delete(k);ENDED.add(k)}
 if(LIVE&&!MODONLY&&alerts.text_to){try{const t=await AL.board(alerts,[...BOARD.values()].flat(),Date.now(),ENDED);if(t&&t.ok===true)ENDED.clear();
  if(t&&!t.wait)log(t.ok===true?`text sent: ${t.n} line${t.n===1?'':'s'} available (${t.added} new, ${t.gone} gone)`:`text failed: ${t.ok}`)}catch(e){log('text failed: '+e.message)}}
 const T=PB.day(PB.today());
 return{live:live.length,priced,added,fails,soon,today:T,alerted,snaps:SNAPS?SNAP.n:null,lo:LIVEODDS?LO.n:null,pg:PREGAME?PG.n:null,archived,archiveFails}}

// ---------- the loop ----------
async function main(){boot();const PB=G('PB');
 let alerts=null;if(!QUIET){try{const{c,fresh}=AL.config(ALERTS);alerts=c;
  const to=arg('text-to','');if(to){const n=to.replace(/[^\d+]/g,'');const num=n.startsWith('+')?n:n.length===10?'+1'+n:n.length===11&&n[0]==='1'?'+'+n:n;
   alerts=AL.set(ALERTS,{text_to:num,phone:false});console.log(`Texts go to ${num} (saved in ${ALERTS}). The ntfy push is off; set "phone": true there to have both.\n`)}
  else if(fresh)console.log(AL.setup(c)+`\nAlert settings: ${ALERTS}\n`)}catch(e){console.log('Alerts off: '+e.message)}}
 if(process.argv.includes('--test-alert')){if(!alerts){console.log('Alerts are off (--no-alerts).');return}const r=await AL.test(alerts);
  console.log(`Mac notification: ${r.mac===null?'off':r.mac?'sent':process.platform==='darwin'?'failed (check System Settings → Notifications → Script Editor)':'only on a Mac'}
Text to ${alerts.text_to||'(no number set: --text-to 5551234567)'}: ${r.text===null?'off':r.text===true?'sent (check your phone)':'failed: '+r.text+(/not allowed|-1743/i.test(String(r.text))?' (allow Terminal to control Messages: System Settings → Privacy & Security → Automation)':'')}
Phone push (ntfy): ${r.phone===null?'off':r.phone?'sent':'failed (check the internet connection)'}`);return}
 const how=alerts&&alerts.live_alerts!==true?'one Mod alert a night at midnight (tools/nightly-picks.js, scheduled by tools/install-nightly.sh)'+(alerts.d_alerts!==false?'; during games, a Telegram alert when D fires after Q3':'; none during games'):alerts&&alerts.mod_only!==false?([alerts.mac&&process.platform==='darwin'?'Mac':'',alerts.text_to?'texts to '+alerts.text_to:'',alerts.phone?'ntfy push':''].filter(Boolean).join(' + ')||'off')+', Mod signals only (Strength of Teams, Line Move, Combined Net)':alerts?([alerts.mac&&process.platform==='darwin'?'Mac':'',alerts.text_to?'texts to '+alerts.text_to:'',alerts.phone?'ntfy push':''].filter(Boolean).join(' + ')||'off')+', power '+alerts.min_power+'+'+(alerts.games_of_the_day?', Games of the Day':'')+(alerts.followed_games?', games you follow':''):'off';
 console.log('Sports Algo paper-pick recorder\nFile: '+FILE+'\nEvery '+EVERY/1000+' s while games are on (every 5 min when nothing is close). Ctrl+C stops it.\nAlerts: '+how+'\nSnapshots: '+(SNAPS?SNAPDIR+' (every live game, for model work)':'off')+'\nLive odds: '+(LIVEODDS?LO.file('YYYY-MM-DD').replace(/YYYY-MM-DD\.jsonl$/,'')+' (live spread, total and moneyline; earlier days compressed to .jsonl.gz)':'off')+'\nGame archive: '+(ARCHIVE?GA.root+' (one gzipped ESPN feed per final)':'off')+'\n');
 if(PREGAME)console.log('Pregame lines: recording '+PGS.map(s=>s.toUpperCase()).join(', ')+' line changes in PregameOdds/\n');
 let lastLine='',lastAt=0;
 for(;;){
  // alert settings are read again every pass, so edits to Logs/alerts.json apply without a restart
  if(!QUIET){try{alerts=AL.config(ALERTS).c}catch(e){}}
  let s;try{s=await cycle(alerts)}catch(e){log('error: '+e.message);if(ONCE)process.exitCode=1}
  if(s){const next=!s.live&&isFinite(s.soon)?` · next game ${hm(s.soon)}`:'';
   const line=`${s.live} live game${s.live===1?'':'s'}${s.live?`, ${s.priced} with live lines`:''}${next} · today ${s.today.n} pick${s.today.n===1?'':'s'}, ${s.today.w}-${s.today.l}, ${s.today.pnl>=0?'+':'−'}$${Math.abs(s.today.pnl).toFixed(2)}, bankroll $${s.today.bank.toFixed(2)}${s.fails?` · couldn't reach ESPN for ${s.fails} league${s.fails>1?'s':''}`:''}${s.snaps?` · ${s.snaps} snapshot${s.snaps===1?'':'s'} today`:''}${s.lo?` · ${s.lo} live odds line${s.lo===1?'':'s'} today`:''}${s.pg?` · ${s.pg} pregame line${s.pg===1?'':'s'} today`:''}`;
   // a line when something changes, and at least every 30 minutes so you can see it's still running
   if(line!==lastLine||s.added||Date.now()-lastAt>30*60e3){log(line+(line===lastLine&&!s.added?' · still running':''));lastLine=line;lastAt=Date.now()}}
  if(ONCE)break;
  // nothing on and nothing starting within 15 minutes: check every 5 minutes
  const idle=s&&!s.live&&!(s.soon-Date.now()<15*60e3);
  // the wait, a minute at a time, so phone bets reach the files in Logs/ within about a minute (tools/sync-bets.js)
  const until=Date.now()+(idle?5*60e3:EVERY);await syncBets();
  while(Date.now()<until){await new Promise(r=>setTimeout(r,Math.min(60e3,until-Date.now())));await syncBets()}}}
// bet sync with the phone (tools/sync-bets.js): only once it's set up (Logs/sync.json); quiet unless bets moved
let SB=null;
async function syncBets(){if(NOSYNC)return;try{if(!SB)SB=require('./sync-bets.js').make(path.dirname(FILE));await SB.tick(log)}catch(e){log('bet sync failed: '+e.message)}}
// anything unexpected is logged, and the loop keeps going (record-picks.command restarts it if it ever quits)
process.on('unhandledRejection',e=>log('error: '+(e&&e.message||e)));
if(require.main===module)main();
module.exports={boot,cycle,main,aheadLines,readFile,writeFile,settingsOf,FILE,SNAPDIR,GA};
