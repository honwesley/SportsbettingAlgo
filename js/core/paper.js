// Sports Algo: paper picks. Every line Live Picks suggests is recorded once, the first time it shows up, as a
// hypothetical bet at that moment's price: ¼ Kelly from a $100 bankroll ($2,500 on a Mod account) that starts over each day (Pacific).
// They settle from the final score like real bets and live apart from them: this browser keeps them under
// 'sa-paper', and they save into their own file, sports-algo-paper.json (same format as the bet file).
// Needs bets.js (BT) and tz.js (ptKey).
const PB=(()=>{
const KEY='sa-paper',FILE='sports-algo-paper.json',KF=.25;
// the day's starting bankroll: $100, or $2,500 on a Mod account (Wesley 2026-12-17; the recorder sets it with setBank)
let BANKSET=0;const setBank=n=>{BANKSET=+n>0?+n:0};
const bankNow=()=>{if(BANKSET)return BANKSET;try{if(typeof Premium!=='undefined'&&Premium.realTier()==='mod')return 2500}catch(e){}return 100};
// A Mod account's paper picks are only the Mod models' calls (Quarter Pace, Q3 blowout Under, the pregame Mod signals: ids qp-… / qpb-… / mod-…,
// tools/mod-paper.js). Power-score Live Picks this browser recorded before are cleared for good on the first load.
const modAcct=()=>{try{return!BANKSET&&typeof Premium!=='undefined'&&Premium.realTier()==='mod'}catch(e){return false}};
// (a main-line Quarter Pace call rated over 65% is from before the watcher was calibrated on 12-17: dropped too)
const modOnly=v=>v.filter(b=>/^(qp|qpb|mod)-/.test(String(b&&b.id))&&!(/^qp-[a-z]+-\d+-[A-Za-z0-9]+-[ou]$/.test(String(b.id))&&+b.mp>0.651&&!/real-price edge/.test(String(b.notes))));
const load=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(v))return[];
 if(modAcct()){const m=modOnly(v);if(m.length!==v.length)try{localStorage.setItem(KEY,JSON.stringify(m))}catch(e){}return m}return v}catch(e){return[]}};
const save=list=>{try{localStorage.setItem(KEY,JSON.stringify(modAcct()?modOnly(list):list))}catch(e){}tell()};
const tell=()=>{try{window.dispatchEvent(new CustomEvent('sa-paper'))}catch(e){}};
const dayOf=b=>BT.dayOf(b);
const today=()=>typeof ptKey==='function'?ptKey(Date.now()):new Date().toISOString().slice(0,10);
// the day's bankroll: $100 plus what that day's settled paper bets made; cash = bankroll minus open stakes
// picks taken out by the stale-feed rules (drop: why) stay in storage, so a merge can't bring them back, but count nowhere
const shown=L=>L.filter(b=>!b.drop);
function day(k,list=load()){const L=list.filter(b=>dayOf(b)===k&&!b.drop),done=L.filter(b=>b.res),open=L.filter(b=>!b.res);
 const pnl=done.reduce((s,b)=>s+(+b.pnl||0),0),risk=open.reduce((s,b)=>s+(+b.stake||0),0);
 return{day:k,n:L.length,open:open.length,w:done.filter(b=>b.res==='win').length,l:done.filter(b=>b.res==='loss').length,p:done.filter(b=>b.res==='push').length,
  pnl,risk,bank:bankNow()+pnl,cash:Math.max(0,bankNow()+pnl-risk),start:bankNow(),gain:pnl/bankNow()}}
// "Started $100 → ended $511.00 (+411.0%)": the day's bankroll at the start and now ("now" while picks are still open or it's today)
function dayLine(D,isToday){const g=D.gain*100,s=(g>0?'+':g<0?'−':'')+Math.abs(g).toFixed(1)+'%';return{start:`$${D.start}`,end:`$${D.bank.toFixed(2)}`,word:D.open||isToday?'now':'ended',pct:s,cls:g>0?'pos':g<0?'neg':''}}
// "Knicks 54, Hornets 50 · 3rd qtr 4:12": the score and where the game is
const perOf=(sp,r)=>r.half?'Halftime':r.period?`${r.period>SPORTS[sp].per?'OT':SPORTS[sp].lab[r.period-1]||'P'+r.period}${r.clock?' '+r.clock:''}`:'';
const ORD=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
const bbState=r=>{const n=r.inning||r.period||1;return(r.outs>=3?(r.top!==false?`Mid ${ORD(n)}`:`End ${ORD(n)}`):`${r.top!==false?'Top':'Bot'} ${ORD(n)} · ${r.outs||0} out${r.outs===1?'':'s'}`)+(r.bases&&r.outs<3?` · on ${[r.bases&1?'1st':'',r.bases&2?'2nd':'',r.bases&4?'3rd':''].filter(Boolean).join(', ')}`:'')};
const sNames=(A,a,H,h)=>typeof scoreNames==='function'?scoreNames(A,a,H,h):`${A} ${a}, ${H} ${h}`;
const stateOf=(sp,r,N)=>{if(sp==='mlb')return `${sNames(N.a,r.as,N.h,r.hs)} · ${bbState(r)}`;if(sp==='mma')return `${N.a} vs ${N.h} · ${r.between?`End of round ${r.period}`:`Round ${r.period||1}`}${r.clock&&!r.between?` · ${r.clock} left`:''}`;const p=perOf(sp,r);return `${sNames(N.a,r.as,N.h,r.hs)}${p?' · '+p:''}`};
const idOf=(sp,gid,label)=>{let h=0;for(const c of String(label))h=(h*31+c.charCodeAt(0))>>>0;return`p-${sp}-${gid}-${h.toString(36)}`};
// record the suggested lines of one game. o = SCAN.run result, r = live state, N = {a,h} names. Returns how many were new.
function record(sp,g,o,r,N,mode,list=load(),now=Date.now()){if(!o||!o.picks||!o.picks.length)return 0;
 const have=new Set(list.map(b=>b.id)),k=typeof ptKey==='function'?ptKey(g.t||now):today();let n=0;
 for(const x of o.picks){const id=idOf(sp,g.id,x.label);if(have.has(id))continue;
  const rule=BT.ruleFromSide(x.key,x.yes,o.I.spLine,o.I.totLine,mode==='yn');if(!rule||!(x.cost>0&&x.cost<1))continue;
  // ¼ Kelly of the day's bankroll, never more than the cash not already riding on open paper bets
  const D=day(k,list),stake=Math.round(Math.min(D.cash,Math.max(0,D.bank*(x.kelly||0)*KF))*100)/100;
  const per=perOf(sp,r);
  const at=new Date(now).toISOString();
  list.unshift({id,at,mod:at,sp,gid:String(g.id),gt:g.t||null,away:N.a,home:N.h,label:x.label,rule,listed:x.listed,cost:x.cost,mp:x.mp,fair:isFinite(x.fair)?x.fair:null,
   edge:x.edge,power:isFinite(x.power)?Math.round(x.power*10)/10:null,stake,mdl:true,src:'paper',mode:mode==='yn'?'yn':'book',ct:mode==='yn'?(x.yes?'yes':'no'):null,
   state:stateOf(sp,r,N),pre:false});
  have.add(id);n++}
 if(n)save(list);return n}
// a finished game settles its open paper bets
function settleGame(sp,gid,as,hs,x){if(!gid||!isFinite(as)||!isFinite(hs))return 0;const L=load();let n=0;
 for(const b of L){if(b.res||b.drop||b.sp!==sp||String(b.gid)!==String(gid))continue;const r=BT.outcome(b.rule,+as,+hs,x);if(r){BT.settle(b,r,{as:+as,hs:+hs,x});b.auto=true;n++}}
 if(n)save(L);return n}
// games that ended while no page was watching: look them up and settle them
let busy=false;
async function sweep(){if(busy||typeof fetch!=='function')return 0;busy=true;let n=0;
 try{const open=load().filter(b=>!b.res&&b.gid&&Date.now()>Date.parse(b.gt||b.at)+60*60e3);const games=[...new Map(open.map(b=>[b.sp+'|'+b.gid,b])).values()].slice(0,25);
  for(const g of games){try{if(g.sp==='mma'){const f=await GL.mmaFight(g.gid,g.gt||g.at);if(f&&f.final)n+=settleGame('mma',g.gid,f.as,f.hs,f.x);continue}
   const r=await fetch(GL.SUMMARY(g.sp)+encodeURIComponent(g.gid),{cache:'no-store'});if(!r.ok)continue;const f=BT.finalFrom(await r.json());if(f)n+=settleGame(g.sp,g.gid,f.as,f.hs)}catch(e){}}}
 finally{busy=false}return n}
// ---------- the stale-feed rules, applied to picks already recorded ----------
// Live Picks and the recorder now only take a pick that holds up across two updates, not in the last minute, not
// over 25 pts of edge, and not the other side of a line taken in the last 5 minutes (SCAN.guard). guardFix applies
// what can be checked after the fact (the update-to-update check can't: only the first update was kept) and then
// replays each day's stakes as they'd have been without the removed picks: same ¼ Kelly share of the bankroll each
// pick got, the bankroll = $100 + what had settled by then, never more than the cash not riding on open picks.
const lateOf=b=>{if(b.sp==='mma'||b.sp==='mlb')return false;const c=SPORTS[b.sp];if(!c)return false;const m=String(b.state||'').match(/·\s*(.+?)\s+(\d+):(\d{2})\s*$/);if(!m)return false;
 const last=c.lab[c.per-1];return(m[1]===last||m[1]==='OT')&&(+m[2])*60+(+m[3])<60};
function replay(list){const out=new Map(),days=new Map();for(const b of list){const k=dayOf(b);if(!days.has(k))days.set(k,[]);days.get(k).push(b)}
 for(const L of days.values()){L.sort((x,y)=>String(x.at).localeCompare(String(y.at)));const done=[];
  for(const b of L){const t=String(b.at),settled=done.filter(z=>z.res&&String(z.setAt||z.mod||'')<=t),bank=bankNow()+settled.reduce((s,z)=>s+(+z.pnl||0),0);
   const risk=done.filter(z=>!z.res||String(z.setAt||z.mod||'')>t).reduce((s,z)=>s+(+z.stake||0),0);out.set(b.id,{bank,cash:Math.max(0,bank-risk)});done.push(b)}}
 return out}
function guardFix(list,now=new Date().toISOString(),G={maxEdge:.25,flipMs:5*60e3}){
 const L=list.map(b=>Object.assign({},b)),why=new Map(),last=new Map();
 for(const b of[...L].sort((x,y)=>String(x.at).localeCompare(String(y.at)))){if(b.drop)continue;
  if(lateOf(b))why.set(b.id,'last minute of the game');else if(+b.edge>G.maxEdge)why.set(b.id,'over 25 pts of edge');
  else{const g=`${b.sp}:${b.gid}:${b.rule&&b.rule.m}`,p=last.get(g);
   if(p&&p.side!==(b.rule&&b.rule.p)&&Date.parse(b.at)-p.t<G.flipMs)why.set(b.id,'the other side of a line taken in the last 5 min');else last.set(g,{side:b.rule&&b.rule.p,t:Date.parse(b.at)})}}
 // the Kelly share each pick got, from the bankroll it was staked from
 const before=replay(L.filter(b=>!b.drop)),share=new Map();for(const b of L){const x=before.get(b.id);if(x)share.set(b.id,x.bank>0?(+b.stake||0)/x.bank:0)}
 for(const b of L)if(why.has(b.id)){b.drop=why.get(b.id);b.res='void';b.pnl=0;b.notes=`Removed by the stale-feed rules: ${b.drop}`;b.rev=1;b.mod=now}
 // replay the kept picks day by day, in order: stakes first, then each result at the new stake
 const keep=L.filter(b=>!b.drop).sort((x,y)=>String(x.at).localeCompare(String(y.at))),days=new Map();for(const b of keep){const k=dayOf(b);if(!days.has(k))days.set(k,[]);days.get(k).push(b)}
 for(const D of days.values()){const done=[];for(const b of D){const t=String(b.at),bank=bankNow()+done.filter(z=>z.res&&String(z.setAt||z.mod||'')<=t).reduce((s,z)=>s+(+z.pnl||0),0);
   const risk=done.filter(z=>!z.res||String(z.setAt||z.mod||'')>t).reduce((s,z)=>s+(+z.stake||0),0),cash=Math.max(0,bank-risk);
   const st=Math.round(Math.min(cash,Math.max(0,bank*(share.get(b.id)||0)))*100)/100;
   if(Math.abs(st-(+b.stake||0))>.004){b.stake=st;if(b.res)b.pnl=+BT.pnl(b.res,st,b.cost).toFixed(2);b.rev=1;b.mod=now}done.push(b)}}
 return{list:L,dropped:L.filter(b=>why.has(b.id)),changed:L.filter(b=>b.rev===1&&!why.has(b.id)).length}}
// ---------- the file: Logs/sports-algo-paper.json, picked once, then saved into whenever the browser allows ----------
// your Model and Staking settings go in the file too, so the Terminal recorder (tools/record-picks.js) prices the same way
const mySettings=()=>{try{if(typeof SCAN==='undefined'||typeof localStorage==='undefined')return null;const raw=JSON.parse(localStorage.getItem('lll')||'null');if(!raw)return null;const S=SCAN.settings(raw);return{thresh:S.thresh,fee:S.fee,maxP:S.maxP,mom:S.mom,mode:S.mode}}catch(e){return null}};
// the games you follow (the stars), so the recorder can alert on them
const myFollows=()=>{try{if(typeof GL==='undefined'||typeof window==='undefined')return null;return GL.followed().map(f=>f.k)}catch(e){return null}};
// My Teams, so the nightly text (tools/daily-digest.js) knows them
const myTeamsNow=()=>{try{if(typeof window==='undefined')return null;const v=JSON.parse(localStorage.getItem('sa-myteams')||'null');return Array.isArray(v)?v:null}catch(e){return null}};
const toFile=(list,settings,follow,teams)=>{const st=settings||mySettings(),fo=myFollows()||follow||null,mt=myTeamsNow()||teams||null;return Object.assign(BT.toFile(list,[],{name:BT.profile().name}),{kind:'paper',reset_at:(()=>{try{return localStorage.getItem('sa-paper-reset')||undefined}catch(e){return undefined}})(),paper:{bankroll_per_day:bankNow(),kelly_fraction:KF,resets:'every day at midnight Pacific',note:'Hypothetical bets: every line Live Picks suggested, at the price when it first showed up'},settings:st||undefined,follow:fo||undefined,my_teams:mt||undefined})};
// two copies of the same pick (this browser, the file, the recorder): keep the one recorded first, at its price,
// and take a result from whichever copy has one. A rewritten copy (higher rev: the stale-feed rules applied after the
// fact, with stakes replayed) wins over older ones, and a pick taken out (drop) stays out whatever the other copy says.
function mergePaper(a,b){const by=new Map();
 for(const x of[...a,...b]){const y=by.get(x.id);if(!y){by.set(x.id,x);continue}
  const rx=x.rev||0,ry=y.rev||0,[first,later]=rx!==ry?(rx>ry?[x,y]:[y,x]):String(x.at)<String(y.at)?[x,y]:[y,x],keep=Object.assign({},first);
  if(first.drop||later.drop){const d=first.drop?first:later;Object.assign(keep,{drop:d.drop,res:'void',pnl:0,notes:d.notes||keep.notes,rev:Math.max(rx,ry)});by.set(x.id,keep);continue}
  const done=[first,later].filter(z=>z.res).sort((p,q)=>String(q.mod||q.setAt||'').localeCompare(String(p.mod||p.setAt||'')))[0];
  if(done){if(done!==first||!first.res){BT.settle(keep,done.res,done.fin);keep.auto=done.auto;keep.setAt=done.setAt||keep.setAt;keep.mod=done.mod||keep.mod}}
  else if(first.res==null)delete keep.res;
  by.set(x.id,keep)}
 return[...by.values()].sort((x,y)=>String(y.at).localeCompare(String(x.at)))}
function take(o){let cur=load();if(o&&o.reset_at){cur=cur.filter(b=>String(b.at||'')>o.reset_at);try{localStorage.setItem('sa-paper-reset',o.reset_at)}catch(e){}}const L=mergePaper(cur,o.bets);save(L);return L.length}
const idb=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 return{get:k=>db().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})),
  set:(k,v)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)}))}})();
const F={h:null,st:'none',at:0,err:''}; // st: none (no file yet) · ask (browser needs a click) · ok · busy · err · cant
const canFile=typeof window!=='undefined'&&typeof window.showSaveFilePicker==='function'&&!BT.FRAMED;
async function write(){const t=await(await F.h.getFile()).text();let old=null,oldF=null;
 if(t.trim()){try{const o=JSON.parse(t);old=o.settings||null;oldF=o.follow||null;take(Object.assign(BT.fromFile(o),{reset_at:o.reset_at}))}catch(e){if(!(e instanceof SyntaxError))throw e}}
 const w=await F.h.createWritable();await w.write(JSON.stringify(toFile(load(),mySettings()||old,oldF),null,2)+'\n');await w.close();F.st='ok';F.at=Date.now();F.err=''}
// quietly save if the file is connected and the browser still allows it
async function autosave(){if(!canFile||F.st==='busy')return F.st;
 try{if(!F.h){const h=await idb.get('paperFile');if(!h){F.st='none';return F.st}F.h=h}
  const p=await F.h.queryPermission({mode:'readwrite'});if(p!=='granted'){F.st='ask';return F.st}
  F.st='busy';await write()}catch(e){F.st='err';F.err=e&&e.message||'Couldn\'t save'}tell();return F.st}
// the Save button: pick the file the first time (Logs folder), ask the browser again after a restart
async function saveNow(){if(!canFile){download();return 'download'}
 try{if(!F.h)F.h=await idb.get('paperFile').catch(()=>null);
  if(!F.h){F.h=await showSaveFilePicker({suggestedName:FILE,startIn:'documents',types:[{description:'Sports Algo paper picks',accept:{'application/json':['.json']}}]});try{await idb.set('paperFile',F.h)}catch(e){}}
  const p=await F.h.requestPermission({mode:'readwrite'});if(p!=='granted'){F.st='ask';tell();return F.st}
  F.st='busy';await write()}catch(e){if(e&&e.name==='AbortError'){F.h=F.h||null}else{F.st='err';F.err=e&&e.message||'Couldn\'t save'}}tell();return F.st}
async function forget(){F.h=null;F.st='none';try{await idb.set('paperFile',null)}catch(e){}tell()}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(toFile(load()),null,2)+'\n'],{type:'application/json'}));a.download=FILE;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
// follow or unfollow a game on any page: save, so the recorder knows (only if the file is connected and allowed)
if(typeof window!=='undefined'){let t=null;const later=()=>{clearTimeout(t);t=setTimeout(()=>autosave(),2000)};window.addEventListener('sa-follow',later);window.addEventListener('sa-myteams',later)}
return Object.defineProperty({setBank,dayLine,shown,guardFix,stateOf,mergePaper,mySettings,KEY,FILE,KF,load,save,day,today,record,settleGame,sweep,toFile,take,autosave,saveNow,forget,download,canFile,F,idOf},'BANK',{get:bankNow,enumerable:true})})();
if(typeof module!=='undefined')module.exports={PB};
