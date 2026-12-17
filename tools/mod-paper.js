// Sports Algo: Mod paper picks (Wesley 2026-12-16). On a Mod account the paper file (Logs/sports-algo-paper.json) holds
// only the Mod models' calls, never the power-score Live Picks:
//   Quarter Pace: the watcher's paper calls (model/intra-game/quarter-pace-data/<day>.jsonl, verdict OVER/UNDER PAPER),
//     at the watcher's live price (Robinhood-style cents) plus the fee
//   pregame Mod signals (tools/mod-signals.js): Strength of Teams (straddle / inside combos), Muse's listed bets,
//     Line Move (line direction), Combined Net, and any Mod model added there later. Logged once, the first time
//     the signal shows up, at that moment's DraftKings total (PregameOdds/<day>.jsonl), no-vig price plus the fee.
// Stakes: ¼ Kelly from the day's $100 (paper.js); a model with no win chance (Line Move, Combined Net) bets a flat 2%.
// Each pick has its own id, so a pass that sees it again changes nothing.
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const QPDIR=path.join(ROOT,'model','intra-game','quarter-pace-data'),PGDIR=path.join(ROOT,'PregameOdds');
const FLAT=.02;
// a Mod account: the bet file's unlock is Wesley's (premium.js: a legacy unlock named Wesley Hon is mod) or says mod
function isMod(logsDir){try{const o=JSON.parse(fs.readFileSync(path.join(logsDir,'sports-algo-bets.json'),'utf8'));
  if(String(o.premiumTier||o.tier||'').toLowerCase()==='mod')return true;
  return!!o.premiumCodeHash&&String(o.premiumName||'').trim()==='Wesley Hon'}catch(e){return false}}
const lines=f=>{try{return fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch(e){return null}}).filter(Boolean)}catch(e){return[]}};
const r4=v=>Math.round(v*1e4)/1e4;
const STAGE={endQ1:'end of Q1',halftime:'halftime',endQ3:'end of Q3'};
const amP=a=>{const n=+String(a).replace('+','');if(!isFinite(n)||!n)return NaN;return n<0?-n/(-n+100):100/(n+100)};
// ¼ Kelly of the day's bankroll (never more than the cash not riding on open paper bets); no win chance: flat 2%
function stakeOf(PB,list,k,p,cost){const D=PB.day(k,list),f=isFinite(p)?Math.max(0,(p-cost)/(1-cost))*PB.KF:FLAT;
 return Math.round(Math.min(D.cash,Math.max(0,D.bank*f))*100)/100}
// the Quarter Pace watcher's paper calls for one day, as paper bets (newest last); finals: gid -> {as,hs}
function qpCalls(day,dir=QPDIR){const rows=lines(path.join(dir,day+'.jsonl')),fin=new Map(),out=[],seen=new Set();
 for(const r of rows)if(r.type==='final'&&isFinite(r.away_score)&&isFinite(r.home_score))fin.set(String(r.gid),{as:+r.away_score,hs:+r.home_score});
 for(const r of rows){if(r.type!=='break'||!/(OVER|UNDER) PAPER/.test(String(r.verdict||'')))continue;
  const side=/UNDER/.test(r.verdict)?'u':'o',L=+r.live_total,pct=+(side==='u'?r.under_pct:r.over_pct)/100;if(!isFinite(L)||!(pct>0&&pct<1))continue;
  const id=`qp-nba-${r.gid}-${r.stage}-${side}`;if(seen.has(id))continue;seen.add(id);
  const[away,home]=String(r.game||'').split(' @ ');
  out.push({id,day,at:r.at||r.logged,gid:String(r.gid),away:away||'Away',home:home||'Home',side,L,price:pct,prob:isFinite(+r.over_prob)?(side==='o'?+r.over_prob:1-r.over_prob):NaN,
   state:`${away} ${r.away_score}, ${home} ${r.home_score} · ${r.clk||STAGE[r.stage]||r.stage}`,
   notes:`Quarter Pace · ${STAGE[r.stage]||r.stage} · fair total ${r.fair_total} vs ${L} (${r.edge_points>0?'+':''}${r.edge_points}) · ${r.src||'live'} price`,
   strategy:'Quarter Pace',pre:false,fin:fin.get(String(r.gid))||null})}
 return out}
// the latest DraftKings total for a game today: {L, over, under} as no-vig chances
// (before the tip only, when the tip is known)
function pregameLine(day,gid,dir=PGDIR,tip=null){const T=Date.parse(tip);let last=null;for(const r of lines(path.join(dir,day+'.jsonl')))if(r.sp==='nba'&&String(r.gid)===String(gid)&&isFinite(+r.tot)&&!(isFinite(T)&&Date.parse(r.t)>=T))last=r;
 if(!last)return null;const o=amP(last.ov),u=amP(last.un);if(!isFinite(o)||!isFinite(u))return null;return{L:+last.tot,over:o/(o+u),under:u/(o+u),at:last.t,src:last.src||'DraftKings'}}
// the pregame Mod signals as paper picks: only before the tip (a signal for a game that started is never logged),
// with a game id and a DraftKings total today
function signalCalls(day,sigs,dir=PGDIR,now=Date.now()){const out=[],seen=new Set();
 for(const s of sigs||[]){const k=s.pick;if(!k||!k.gid||!k.tip||!(now<Date.parse(k.tip)))continue;const pg=pregameLine(day,k.gid,dir,k.tip);if(!pg)continue;
  const side=k.side==='over'?'o':'u',id=`mod-nba-${k.gid}-${String(s.strategy).toLowerCase().replace(/[^a-z]+/g,'')}-${side}`;if(seen.has(id))continue;seen.add(id);
  const[away,home]=String(k.game).split(/\s*@\s*/);
  out.push({id,day,at:new Date(now).toISOString(),gid:k.gid,gt:k.tip,away:away||'Away',home:home||'Home',side,L:pg.L,price:side==='o'?pg.over:pg.under,prob:k.prob,
   state:'Pregame',notes:`${s.strategy} · ${pg.src} total ${pg.L}${k.line!=null&&k.line!==pg.L?` (signal line ${k.line})`:''}, no-vig price`,strategy:s.strategy,pre:true,fin:null})}
 return out}
// add calls to the paper list (PB's in-memory list); returns how many were new
function add(PB,BT,calls,fee=.02,list=PB.load()){const have=new Set(list.map(b=>b.id));let n=0;
 for(const c of[...calls].sort((x,y)=>String(x.at).localeCompare(String(y.at)))){if(have.has(c.id))continue;
  const cost=r4(c.price+fee),rule={m:'tot',p:c.side,L:c.L,ex:'push'};
  const b={id:c.id,at:c.at,mod:c.at,sp:'nba',gid:c.gid,gt:c.gt||null,away:c.away,home:c.home,label:`${c.side==='o'?'Over':'Under'} ${c.L}`,rule,listed:r4(c.price),cost,
   mp:isFinite(c.prob)?r4(c.prob):NaN,fair:null,edge:isFinite(c.prob)?r4(c.prob-cost):NaN,power:null,stake:0,mdl:true,src:'paper',mode:'book',ct:null,state:c.state,pre:!!c.pre,notes:c.notes};
  b.stake=stakeOf(PB,list,c.day,c.prob,cost);list.unshift(b);have.add(b.id);n++;
  if(c.fin){const r=BT.outcome(rule,c.fin.as,c.fin.hs);if(r){BT.settle(b,r,c.fin);b.auto=true}}}
 if(n)PB.save(list);return n}
// a Mod paper pick (the only kind a Mod account's paper file keeps)
const modPick=b=>/^(qp|mod)-/.test(String(b&&b.id));
// when the paper file went Mod-only (the power-score picks were cleared): a browser drops what it holds from before it
const RESET='2026-12-17T04:05:00.000Z'; // 03:47 the power-score picks; 04:05 pregame picks wrongly logged after tip
module.exports={RESET,modPick,isMod,qpCalls,signalCalls,pregameLine,add,amP,QPDIR,PGDIR};
