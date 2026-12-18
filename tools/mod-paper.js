// Sports Algo: Mod paper picks (Wesley 2026-12-16). On a Mod account the paper file (Logs/sports-algo-paper.json) holds
// only the Mod models' calls, never the power-score Live Picks:
//   Quarter Pace: the watcher's paper calls (model/intra-game/quarter-pace-data/<day>.jsonl, verdict OVER/UNDER PAPER),
//     at the watcher's live price (Robinhood-style cents) plus the fee
//   pregame Mod signals (tools/mod-signals.js): Strength of Teams (straddle / inside combos), Muse's listed bets,
//     Line Move (line direction), Combined Net, and any Mod model added there later. Logged once, the first time
//     the signal shows up, at that moment's DraftKings total (PregameOdds/<day>.jsonl), no-vig price plus the fee.
// Stakes: ¼ Kelly from the day's $2,500 (BANK; paper.js PB.setBank) on a real-line win chance. Quarter Pace (main line, ladder)
// and the Q3 blowout Under have no real-line edge yet (their chances come from a stand-in curve; real breaks went 5-8), so
// they are tracked at $0 (track:true) until a real record clears break-even.; a model with no win chance (Line Move, Combined Net) bets a flat 2%.
// Each pick has its own id, so a pass that sees it again changes nothing.
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const QPDIR=path.join(ROOT,'model','intra-game','quarter-pace-data'),PGDIR=path.join(ROOT,'PregameOdds');
const Q3EDGE=.025; // after-Q3 Quarter Pace: win % minus price paid, median of the Kalshi backtest's after-Q3 variants (+2.5 pts)
const FLAT=.02,BANK=2500; // a Mod account's paper bankroll each day (Wesley 2026-12-17: $2,500)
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
// D's live call at a break (Wesley 2026-12-18): after Q3 only, a clean, non-stale break whose Kalshi main line (the strike
// whose mid is nearest 50¢, book no wider than 6¢, as in model/intra-game/kalshi-backtest.js) sits DGAP+ off the reset
// line. Kalshi only: the DraftKings live total is often stale at a break (12-14 to 12-17 it fired 5-8 times a night off
// stale DK lines while Kalshi sat at the reset), and the backtest never tested it. Under when above the reset, Over below.
// limit: bid + 1¢, never above the ask (whole cents). Returns null when D doesn't fire.
const DGAP=3;
function dCall(r){if(!r||r.type!=='break'||r.stage!=='endQ3'||!r.clean||r.stale_line)return null;
 const reset=r.reset_line!=null&&isFinite(+r.reset_line)?+r.reset_line:NaN;if(!isFinite(reset))return null;
 const Lad=(Array.isArray(r.ladder)?r.ladder:[]).filter(x=>isFinite(+x.strike)&&+x.over_ask>0&&+x.under_ask>0&&+x.over_ask+ +x.under_ask-100<=6);
 let L,ask,bid,src,side;
 if(Lad.length){const m=Lad.slice().sort((a,b)=>Math.abs((+a.over_ask+100-a.under_ask)/2-50)-Math.abs((+b.over_ask+100-b.under_ask)/2-50))[0];L=+m.strike;
  side=L-reset>0?'u':'o';ask=side==='u'?+m.under_ask:+m.over_ask;bid=100-(side==='u'?+m.over_ask:+m.under_ask);src='Kalshi'}
 else return null
 const gap=Math.round((L-reset)*10)/10;if(Math.abs(gap)<DGAP)return null;
 const limit=Math.max(1,Math.min(ask,bid+1));if(!(limit>0&&limit<100))return null;
 return{gid:String(r.gid),game:String(r.game||''),side,L,reset:Math.round(reset*10)/10,gap,ask,bid,limit,src,at:r.at||r.logged,score:`${r.away_score}–${r.home_score} (${+r.away_score + +r.home_score})`}}
// D's calls for a day, one per game (the first break row that fires), with the stake at ⅛ Kelly on the Mod bankroll
function dCalls(day,dir=QPDIR){const out=[],seen=new Set();
 for(const r of lines(path.join(dir,day+'.jsonl'))){const d=dCall(r);if(!d||seen.has(d.gid))continue;seen.add(d.gid);
  const cost=d.limit/100+.02,p=cost+Q3EDGE,f=Math.max(0,(p-cost)/(1-cost))*.125,n=Math.floor(BANK*f/cost+1e-9);out.push(Object.assign(d,{n,usd:Math.round(n*cost*100)/100}))}
 return out}
// the Telegram alert for one D call (tools/record-picks.js sends it once, as soon as the watcher logs the break)
const dAlertText=d=>`D · after Q3 · ${d.game} ${d.score}\n${d.side==='u'?'UNDER':'OVER'} ${d.L} on Kalshi · reset ${d.reset} · gap ${d.gap>0?'+':''}${d.gap}\nLimit ${d.limit}¢ (bid ${d.bid} · ask ${d.ask})${d.n?` · ${d.n} contracts ≈ $${d.usd.toFixed(2)}`:' · no size at this price'}\n⅛ Kelly on $${BANK.toLocaleString('en-US')} · edge +${Q3EDGE*100} pts over the price`;
function qpCalls(day,dir=QPDIR){const rows=lines(path.join(dir,day+'.jsonl')),fin=new Map(),out=[],seen=new Set();
 for(const r of rows)if(r.type==='final'&&isFinite(r.away_score)&&isFinite(r.home_score))fin.set(String(r.gid),{as:+r.away_score,hs:+r.home_score});
 // D (Reset-Line Gap) after Q3 is the one staked live call (Wesley 2026-12-18): dCall below, the rule the Kalshi backtest
 // tested. 1/8 Kelly on a win chance of the price paid + Q3EDGE. It takes the id a verdict call would have, so it wins.
 for(const r of rows){const d=dCall(r);if(!d)continue;const id=`qp-nba-${d.gid}-endQ3-${d.side}`;if(seen.has(id))continue;seen.add(id);const[away,home]=String(r.game||'').split(' @ ');
  out.push({id,day,at:r.at||r.logged,gid:d.gid,away:away||'Away',home:home||'Home',side:d.side,L:d.L,price:d.limit/100,prob:Math.round((d.limit/100+.02+Q3EDGE)*1e4)/1e4,kelly:.125,
   state:`${away} ${r.away_score}–${r.home_score} ${home} (${+r.away_score + +r.home_score}) · ${STAGE[r.stage]||r.stage}`,
   notes:`Quarter Pace · D (Reset-Line Gap) · ${STAGE[r.stage]} · line ${d.L} vs reset ${d.reset} (${d.gap>0?'+':''}${d.gap}) · ${d.src} · limit ${d.limit}¢ · real-price edge +${Q3EDGE*100} pts over the price (Kalshi backtest, after Q3) · ⅛ Kelly`,
   strategy:'Quarter Pace',track:false,pre:false,fin:fin.get(String(r.gid))||null})}
 // only the calibrated watcher's calls (2026-12-17: rows with raw_over_prob); older rows rated themselves up to 99%
 for(const r of rows){if(r.type!=='break'||!/(OVER|UNDER) PAPER/.test(String(r.verdict||''))||!('raw_over_prob' in r))continue;
  const side=/UNDER/.test(r.verdict)?'u':'o',L=+r.live_total,pct=+(side==='u'?r.under_pct:r.over_pct)/100;if(!isFinite(L)||!(pct>0&&pct<1))continue;
  const id=`qp-nba-${r.gid}-${r.stage}-${side}`;if(seen.has(id))continue;seen.add(id);
  const[away,home]=String(r.game||'').split(' @ ');
  out.push({id,day,at:r.at||r.logged,gid:String(r.gid),away:away||'Away',home:home||'Home',side,L,price:pct,prob:isFinite(+r.over_prob)?(side==='o'?+r.over_prob:1-r.over_prob):NaN,
   state:`${away} ${r.away_score}–${r.home_score} ${home} (${+r.away_score + +r.home_score}) · ${STAGE[r.stage]||r.clk||r.stage}`,
   notes:`Quarter Pace · ${STAGE[r.stage]||r.stage} · fair total ${r.fair_total} vs ${L} (${r.edge_points>0?'+':''}${r.edge_points}) · ${r.src||'live'} price`,
   strategy:'Quarter Pace',track:true,pre:false,fin:fin.get(String(r.gid))||null})}
 // Q3 blowout Under (Wesley 2026-12-17): its own signal, kept apart from Quarter Pace (ids qpb-…). No win chance, so a flat
 // 2% stake; a stale line is no bet
 for(const r of rows){const q=r.type==='break'&&r.signal_q3_blowout;if(!q||q.stale_line)continue;const L=+q.line,pct=+q.price_pct/100;if(!isFinite(L)||!(pct>0&&pct<1))continue;
  const side=q.side==='over'?'o':'u',id=`qpb-nba-${r.gid}-${r.stage}-${side}`;if(seen.has(id))continue;seen.add(id);const[away,home]=String(r.game||'').split(' @ ');
  out.push({id,day,at:r.at||r.logged,gid:String(r.gid),away:away||'Away',home:home||'Home',side,L,price:pct,prob:NaN,
   state:`${away} ${r.away_score}–${r.home_score} ${home} (${+r.away_score + +r.home_score}) · ${STAGE[r.stage]||r.clk||r.stage}`,
   notes:`Q3 Blowout Under · ${STAGE[r.stage]||r.stage}${q.note?' · '+q.note:''}`,strategy:'Q3 Blowout Under',track:true,pre:false,fin:fin.get(String(r.gid))||null})}
 // the ladder (Wesley 2026-12-17: a call spread over several Kalshi alternate totals): each leg its own paper pick at
 // the model's stake (stake_pct of the bankroll, one joint ¼ Kelly across the legs, at most 5% a break)
 for(const r of rows){if(r.type!=='break'||!('raw_over_prob' in r)||!r.clean||!Array.isArray(r.ladder_paper))continue;const[away,home]=String(r.game||'').split(' @ ');
  for(const g of r.ladder_paper){const side=g.side==='over'?'o':'u',L=+g.strike,ask=+g.ask/100,cost=+g.cost;if(!isFinite(L)||!(ask>0&&ask<1)||!(+g.stake_pct>0))continue;
   const id=`qp-nba-${r.gid}-${r.stage}-${side}-k${L}`;if(seen.has(id))continue;seen.add(id);
   out.push({id,day,at:r.at||r.logged,gid:String(r.gid),away:away||'Away',home:home||'Home',side,L,price:ask,fee:isFinite(cost)&&cost>ask?cost-ask:undefined,prob:+g.prob,stakePct:+g.stake_pct,
    state:`${away} ${r.away_score}–${r.home_score} ${home} (${+r.away_score + +r.home_score}) · ${STAGE[r.stage]||r.clk||r.stage}`,
    notes:`Quarter Pace · ${STAGE[r.stage]||r.stage} · ladder leg ${g.side} ${L} at ${g.ask}¢ (Kalshi) · ${(+g.stake_pct).toFixed(2)}% of bankroll`,
    strategy:'Quarter Pace',track:true,pre:false,fin:fin.get(String(r.gid))||null})}}
 return out}
// the latest DraftKings total for a game today: {L, over, under} as no-vig chances
// (before the tip only, when the tip is known)
function pregameLine(day,gid,dir=PGDIR,tip=null){const T=Date.parse(tip);let last=null;for(const r of lines(path.join(dir,day+'.jsonl')))if(r.sp==='nba'&&String(r.gid)===String(gid)&&isFinite(+r.tot)&&!(isFinite(T)&&Date.parse(r.t)>=T))last=r;
 if(!last)return null;const o=amP(last.ov),u=amP(last.un);if(!isFinite(o)||!isFinite(u))return null;return{L:+last.tot,over:o/(o+u),under:u/(o+u),at:last.t,src:last.src||'DraftKings'}}
// the pregame Mod signals as paper picks: only before the tip (a signal for a game that started is never logged),
// with a game id and a DraftKings total today. Models that call the same game and side make one pick, tagged with
// all of them ("Strength of Teams + Combined Net"); its win chance is the first model's that has one.
// NBA totals trade only at Kalshi strikes (Wesley 2026-12-18): even + .5 (218.5, 220.5), or the game's own ladder when given.
// A pick moves to the harder strike (Over 219.5 -> Over 220.5, Under 219.5 -> Under 218.5); no side gives [below, above].
// Same function as GL.strikeOf in js/core/loader.js.
function strikeOf(x,side,ladder){x=+x;if(!isFinite(x))return NaN;const L=(ladder||[]).map(Number).filter(isFinite).sort((a,b)=>a-b);
 const up=L.length?L.find(s=>s>=x-1e-9):Math.ceil((x-.5)/2-1e-9)*2+.5,dn=L.length?[...L].reverse().find(s=>s<=x+1e-9):Math.floor((x-.5)/2+1e-9)*2+.5;
 if(/^o/i.test(side||''))return up!=null?up:NaN;if(/^u/i.test(side||''))return dn!=null?dn:NaN;return up===dn?[up]:[dn,up].filter(v=>v!=null)}
// a win chance or price moved from one line to another along a normal curve with the NBA total SD (18.09 pts, the
// Strength of Teams test; the same curve the Mod page uses for "your line"). 1 pt off a coin flip is about 2.2 pts.
const SD_TOTAL=18.09,ncdf=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const ninv=p=>{let lo=-8,hi=8;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(ncdf(m)<p)lo=m;else hi=m}return(lo+hi)/2};
const moveP=(p,side,from,to)=>!(p>0&&p<1)||!isFinite(from)||!isFinite(to)||from===to?p:ncdf(ninv(p)+(/^u/i.test(side)?1:-1)*(to-from)/SD_TOTAL);
// an open pregame pick whose line isn't one of its game's Kalshi strikes (logged before the ladder was known, or the ladder
// moved): the recorder takes it out so the same call is logged again at the right strike (rev+1, so it wins the file merge)
function offLadder(b,ladders,now=Date.now()){if(!b||!/^mod-nba-/.test(String(b.id))||!b.pre||b.res||b.fin||!(now<Date.parse(b.gt)))return false;
 const L=ladders&&ladders.get&&ladders.get(String(b.gid));return!!(L&&L.length&&b.rule&&isFinite(+b.rule.L)&&!L.some(k=>Math.abs(k-b.rule.L)<1e-9))}
// ladders: Map(game id -> the game's Kalshi total strikes), js/core/kalshi.js totalLadders; even + .5 for a game not in it
function signalCalls(day,sigs,dir=PGDIR,now=Date.now(),ladders=null){const by=new Map();
 for(const s of sigs||[]){const k=s.pick;if(!k||!k.gid||!k.tip||!(now<Date.parse(k.tip)))continue;
  const side=k.side==='over'?'o':'u',id=`mod-nba-${k.gid}-${side}`,c=by.get(id);
  if(c){if(!c.models.includes(s.strategy))c.models.push(s.strategy);if(!isFinite(c.prob)&&isFinite(k.prob))c.prob=k.prob;continue}
  const pg=pregameLine(day,k.gid,dir,k.tip);if(!pg)continue;const[away,home]=String(k.game).split(/\s*@\s*/);
  // snapped to the harder Kalshi strike (the game's own ladder when known, else even + .5); the price and the win chance move with it (normal curve, SD 18.09)
  let L=strikeOf(pg.L,side,ladders&&ladders.get&&ladders.get(String(k.gid)));if(!isFinite(L))L=strikeOf(pg.L,side);const p0=side==='o'?pg.over:pg.under;
  by.set(id,{id,day,at:new Date(now).toISOString(),gid:k.gid,gt:k.tip,away:away||'Away',home:home||'Home',side,L,price:moveP(p0,side,pg.L,L),prob:isFinite(k.prob)?moveP(k.prob,side,pg.L,L):k.prob,
   state:'Pregame',models:[s.strategy],src:L===pg.L?`${pg.src} total ${pg.L}, no-vig price`:`${pg.src} total ${pg.L}, moved to the ${L} strike (price and win chance moved with it)`,pre:true,fin:null})}
 return[...by.values()].map(c=>Object.assign(c,{strategy:c.models.join(' + '),notes:`${c.models.join(' + ')} · ${c.src}`}))}
// the models a pick is tagged with (the start of its notes)
const tagsOf=b=>String(b&&b.notes||'').split(' · ')[0].split(' + ').filter(Boolean);
// add calls to the paper list (PB's in-memory list); returns how many were new
function add(PB,BT,calls,fee=.02,list=PB.load()){const have=new Set(list.map(b=>b.id));let n=0;
 let tagged=false;
 for(const c of[...calls].sort((x,y)=>String(x.at).localeCompare(String(y.at)))){
  // already logged: a model that calls it later is added to its tags (price and stake stay)
  if(have.has(c.id)){const b=c.models&&list.find(z=>z.id===c.id),T=b?tagsOf(b):[],add=(c.models||[]).filter(m=>!T.includes(m));
   if(b&&add.length){const rest=String(b.notes).split(' · ').slice(1);b.notes=[[...T,...add].join(' + '),...rest].join(' · ');b.mod=new Date().toISOString();tagged=true}continue}
  // whole cents only (Wesley 2026-12-16): the price rounds to the nearest cent
  const price=Math.round(r4(c.price)*100)/100,cost=r4(price+(c.fee!=null?c.fee:fee)),rule={m:'tot',p:c.side,L:c.L,ex:'push'};
  const b={id:c.id,at:c.at,mod:c.at,sp:'nba',gid:c.gid,gt:c.gt||null,away:c.away,home:c.home,label:`${c.side==='o'?'Over':'Under'} ${c.L}`,rule,listed:price,cost,
   mp:isFinite(c.prob)?r4(c.prob):NaN,fair:null,edge:isFinite(c.prob)?r4(c.prob-cost):NaN,power:null,stake:0,mdl:true,src:'paper',mode:'book',ct:null,state:c.state,pre:!!c.pre,notes:c.notes};
  if(c.stakePct!=null){const D=PB.day(c.day,list);b.stake=Math.round(Math.min(D.cash,Math.max(0,D.bank*c.stakePct/100))*100)/100}else b.stake=Math.round(stakeOf(PB,list,c.day,c.prob,cost)*(c.kelly!=null?c.kelly/PB.KF:1)*100)/100;// c.kelly: a smaller Kelly share (after Q3: ⅛)// whole contracts only (Wesley 2026-12-17): the stake is what that many cost; none at that stake: no bet
  if(c.track){b.stake=0;b.qty=0;b.notes+=' · tracked at $0: no real-line edge yet'}
  else{const q=Math.floor(b.stake/cost+1e-9);if(q<1)continue;b.qty=q;b.stake=Math.round(q*cost*100)/100}
  list.unshift(b);have.add(b.id);n++;
  if(c.fin){const r=BT.outcome(rule,c.fin.as,c.fin.hs);if(r){BT.settle(b,r,c.fin);b.auto=true}}}
 if(n||tagged)PB.save(list);return n}
// a Mod paper pick (the only kind a Mod account's paper file keeps). A pregame one logged at or after its tip is not
// (an earlier version logged some): the recorder drops those from the file on every pass
const lateMod=b=>/^mod-/.test(String(b.id))&&!!b.gt&&isFinite(Date.parse(b.gt))&&!(Date.parse(b.at)<Date.parse(b.gt));
// a main-line Quarter Pace call rated over 65% came from the watcher before it was calibrated (12-17): not a pick
const oldQP=b=>/^qp-[a-z]+-\d+-[A-Za-z0-9]+-[ou]$/.test(String(b.id))&&+b.mp>0.651&&!/real-price edge/.test(String(b.notes));
const modPick=b=>/^(qp|qpb|mod)-/.test(String(b&&b.id))&&!lateMod(b)&&!oldQP(b);
// when the paper file went Mod-only (the power-score picks were cleared): a browser drops what it holds from before it
const RESET='2026-12-17T09:30:00.000Z'; // the last cleanup: a browser drops paper picks it holds from before this (paper.js take)
// how a pick's models read in lists: "Strength of Teams + Combined Net", or "Quarter Pace · end Q3" (the break it was taken at)
const QPAT={endQ1:'end Q1',halftime:'halftime',endQ3:'end Q3'};
const modelsLabel=b=>{const t=tagsOf(b).join(' + ')||'—',m=String(b&&b.id).match(/^qp-[a-z]+-\d+-([A-Za-z0-9]+)-[ou](-k[\d.]+)?$/);return m?`${t} · ${QPAT[m[1]]||m[1]}${m[2]?' · ladder':''}`:t};
// the ladder a leg belongs to ("qp-nba-<gid>-<stage>-<side>"), or null
const ladderOf=b=>{const m=String(b&&b.id).match(/^(qp-[a-z]+-\d+-[A-Za-z0-9]+-[ou])-k[\d.]+$/);return m?m[1]:null};
// the analysts (Analysts page letters, Wesley 2026-12-17): desk first (clears 0.5 on real lines), then watching, then short.
// Keep in step with js/pages/analysts.js. Combined Net backs picks but isn't on the desk (52.4%), so it has no letter.
const ANALYSTS=[
 {letter:'A',name:'Line Move',key:'Pregame. Takes the side the total should move from the opener (1.5+ points). Real lines: 53.5% (n=655).'},
 {letter:'B',name:'Strength of Teams',key:'Pregame. Tier matchups by record, incl. the straddle and inside combos. Real lines: 53.1% (n=2,225).'},
 {letter:'C',name:'Q3 Blowout Under',key:'Live, end of Q3. A 20+ blowout with a slow Q3: the Under. Real Kalshi prices: 9-11, ROI -18%. Tracked at $0.'},
 {letter:'D',name:'Reset-Line Gap',key:'Quarter Pace. After Q3: 1/8 Kelly on a +2.5 pt real-price edge (not proven). Q1, halftime: tracked at $0.'}];
const OFFDESK={name:'Combined Net',key:'Not an analyst: backs picks at 52.4% (n=2,845), under the 0.5 bar.'};
// a model name as an analyst: "A · Line Move"; Combined Net by name; Muse's listed combos are Strength of Teams
const analystOfModel=m=>{if(m==='Combined Net')return'Combined Net';const a=ANALYSTS.find(x=>x.name===m||(m==='Quarter Pace'&&x.letter==='D'))||(/Line Move/.test(m)?ANALYSTS[0]:ANALYSTS[1]);return`${a.letter} · ${a.name}`};
// a paper pick's analysts: "A · Line Move + B · Strength of Teams", "D · Reset-Line Gap · end Q3"
const analystsOf=b=>{const id=String(b&&b.id);if(/^qpb-/.test(id))return'C · Q3 Blowout Under';
 const m=id.match(/^qp-[a-z]+-\d+-([A-Za-z0-9]+)-[ou](-k[\d.]+)?$/);if(m)return`D · Reset-Line Gap · ${QPAT[m[1]]||m[1]}${m[2]?' · ladder':''}`;
 const T=tagsOf(b);return T.length?[...new Set(T.map(analystOfModel))].join(' + '):'—'};
module.exports={offLadder,strikeOf,moveP,SD_TOTAL,dCall,dCalls,dAlertText,DGAP,Q3EDGE,ANALYSTS,OFFDESK,analystOfModel,analystsOf,stakeOf,FLAT,ladderOf,BANK,modelsLabel,tagsOf,RESET,modPick,isMod,qpCalls,signalCalls,pregameLine,add,amP,QPDIR,PGDIR};
