// Sports Algo: Mod picks on Live Picks (mod tier only, Wesley 2026-12-16).
// A third view next to "Suggested lines" and "Every line" that shows only the Mod strategies' bets:
//   Live: Quarter Pace (js/core/quarter-pace.js) on every live NBA game, checked at the end of Q1, halftime and end of Q3.
//         A break snapshot is kept for the rest of the day so a signal stays on screen after play resumes.
//   Pregame: the listed Mod Recommended Bets (wesley-tests/mod-recommended-bets/model.js) for the chosen date.
// Dates: prev / date / next / Today in the box. Each page shows the chosen day and the next day, with every NBA game
// on the Quarter Pace list (upcoming, live with its break checks, final).
// Paper only. Thresholds from strategies/quarter-pace.md and model/intra-game/quarter-break-check.js (7 / 5 / 4 pts);
// price cap and fee from the lab's Model and Staking settings (SCAN.settings). No model logic changes here.
const MODP=(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isMod=()=>{try{return !!(typeof Premium!=='undefined'&&Premium.premiumTier&&Premium.premiumTier()==='mod')}catch(e){return false}};
const TH={afterQ1:7,halftime:5,afterQ3:4};
const STAGE={afterQ1:'End of Q1',halftime:'Halftime',afterQ3:'End of Q3'};
const ORDER=['afterQ1','halftime','afterQ3'];
const fx=(v,d=1)=>isFinite(v)?(+v).toFixed(d):'—';
const sg=(v,d=1)=>isFinite(v)?(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d):'—';
const pc=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
// Kelly stake: bank × Kelly fraction (Model and Staking settings, default $1,000 and ¼) × (p − cost) / (1 − cost),
// cost = price + fee per $1 contract. Whole contracts only; the dollars shown are what those contracts cost with the fee.
let LS={bank:1000,kelly:.25,fee:.02};
function size(p,price,S){S=S||LS;const fee=isFinite(S.fee)?S.fee:.02,c=price+fee,bank=isFinite(S.bank)?S.bank:1000,kf=isFinite(S.kelly)?S.kelly:.25;
 if(!(p>0&&p<1)||!(price>0&&c<1)||p<=c)return{n:0,usd:0,f:0};
 const f=(p-c)/(1-c),n=Math.floor(bank*kf*f/c);return{n,usd:Math.round(n*c*100)/100,f,c,bank,kf}}
const ct=v=>(Math.round(v*10)/10).toString()+'¢';
const money=v=>'$'+(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const kellyTxt=z=>`${z.kf===.25?'¼':z.kf===.5?'½':z.kf===1?'full':z.kf+'×'} Kelly on ${money(z.bank).replace('.00','')}`;
// break snapshots, today only: {day, g:{gid:{stage:snap}}}
const SK='sa-mod-qp',QK='sa-mod-quotes';
const today=()=>GL.today();
function snaps(){let s={};try{s=JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){}if(s.day!==today())s={day:today(),g:{}};s.g=s.g||{};return s}
function saveSnaps(s){try{localStorage.setItem(SK,JSON.stringify(s))}catch(e){}}
// an empty box is "no price" (Number('') would be 0, which reads as a take)
const qv=v=>String(v??'').trim()===''?NaN:v;
function quotes(){try{return JSON.parse(localStorage.getItem(QK)||'{}')||{}}catch(e){return{}}}
function saveQuote(id,v){const q=quotes();if(v==='')delete q[id];else q[id]=v;try{localStorage.setItem(QK,JSON.stringify(q))}catch(e){}}

// PAPER TAKE: edge clears the stage's threshold and the price (with your fee) is under the model's chance and your cap
function judge(s,S){const cost=isFinite(s.price)?s.price+S.fee:NaN,big=Math.abs(s.edge)>=s.th;
 if(!big)return{cost,v:'NO EDGE',cls:'flat'};
 if(!isFinite(cost))return{cost,v:'NO PRICE',cls:'flat'};
 if(cost>S.maxP)return{cost,v:'OVER CAP',cls:'bad'};
 if(s.mp<=cost)return{cost,v:'PRICE PASS',cls:'bad'};
 return{cost,v:'PAPER TAKE',cls:'good',take:true}}
// one live NBA game -> its Quarter Pace state. x = Live Picks' {sp,g,r,lo,qp}
function qpGame(x,S,store){
 const q=x.qp,r=x.r||{},g=x.g,live=(x.lo&&x.lo.live)||{},pre=g.o||(x.lo&&x.lo.pre)||{};
 const closing=isFinite(+pre.tot)&&+pre.tot>0?+pre.tot:q&&q.line&&q.line.total!=null?q.line.total:NaN;
 const spreadHome=isFinite(+pre.spH)?+pre.spH:q&&q.line&&q.line.spread!=null?q.line.spread:NaN;
 const per=+r.period||+g.per||0,atBreak=!!(r.half||r.endPer)&&per>=1&&per<=3;
 const out={x,per,atBreak,closing,snaps:[]};
 const mine=store.g[g.id]||{};
 // a break: price it against the DraftKings live total and keep it (the latest price at this break wins)
 if(atBreak&&q&&isFinite(closing)&&typeof QuarterPace!=='undefined'){
  const n=per,stage=ORDER[n-1],qt=[0,1,2].map(i=>i<n?(q.teams.a.ls[i]||0)+(q.teams.h.ls[i]||0):undefined);
  const A=q.teams.a.ls.slice(0,n).reduce((t,v)=>t+(v||0),0),H=q.teams.h.ls.slice(0,n).reduce((t,v)=>t+(v||0),0);
  const lt=+live.tot;
  if(isFinite(lt)){try{const c=QuarterPace.fairLiveTotal({closingTotal:closing,q1Total:qt[0],q2Total:qt[1],q3Total:qt[2],margin:Math.abs(H-A),spreadHome,liveTotal:lt});
   const side=c.edgePoints>=0?'Over':'Under',mp=side==='Over'?c.overProb:c.underProb,price=GL.amP(side==='Over'?live.ov:live.un);
   mine[stage]={stage,at:Date.now(),score:A+'-'+H,closing,live:lt,fair:c.fairTotal,edge:c.edgePoints,side,mp,price,th:TH[stage]};
   store.g[g.id]=mine}catch(e){}}}
 for(const st of ORDER)if(mine[st])out.snaps.push(Object.assign({},mine[st],judge(mine[st],S)));
 out.next=per<1?'End of Q1':per>3?null:atBreak?null:STAGE[ORDER[per-1]];
 return out}

const team=t=>esc(GL.name(t,'nba'));
const QPREG={};
function snapRow(s,S,g){const k=g?g.id+':'+s.stage:'';if(g&&s.take)QPREG[k]={s,g};return `<div class="lpm-snap${s.take?' is-take':''}">
 <span class="lpm-st">${esc(STAGE[s.stage])}<small>${esc(s.score)}</small></span>
 <span class="lpm-bet"><b>${esc(s.side)} ${fx(s.live)}</b><small>fair ${fx(s.fair)} · close ${fx(s.closing)}</small></span>
 <span><small>Edge</small><b class="${Math.abs(s.edge)>=s.th?'pos':''}">${sg(s.edge)} pts</b><i>needs ${s.th}</i></span>
 <span><small>Model</small><b>${pc(s.mp)}</b></span>
 <span><small>Price</small><b>${pc(s.price)}</b>${S.fee>0&&isFinite(s.price)?`<i>${pc(s.cost)} w/ fee</i>`:''}</span>
 <span class="lpm-v ${s.cls}">${esc(s.v)}</span>${s.take?(z=>z.n?`<span class="lpm-size">Bet <b>${money(z.usd)}</b> · ${z.n} contract${z.n===1?'':'s'} at ${ct(s.price*100)} · ${kellyTxt(z)}${g?` <button type="button" class="lpm-logbtn sm" data-qplog="${esc(k)}">Log fill</button>`:''}</span>`:'')(size(s.mp,s.price,S)):''}${g&&s.take?logged('quarter-pace',k):''}</div>`}
function liveCard(o,S){const{x}=o,g=x.g,r=x.r||{};
 const st=r.half?'Halftime':r.detail?GL.status({sd:r.detail}):GL.status(g),take=o.snaps.some(s=>s.take);
 const as=isFinite(r.as)?r.as:g.a.score,hs=isFinite(r.hs)?r.hs:g.h.score;
 const why=!isFinite(o.closing)?'No pregame total for this game, so Quarter Pace can’t price it.'
  :o.atBreak&&!o.snaps.some(s=>s.stage===ORDER[o.per-1])?'At the break: waiting for the DraftKings live total.'
  :o.next?`Next check: <b>${esc(o.next)}</b>.`:o.snaps.length?'':'Past the last check (end of Q3).';
 return `<article class="lpm-card${take?' is-take':''}${o.atBreak?' at-break':''}">
  <button type="button" class="lp-gh lpm-gh" data-s="nba" data-id="${esc(g.id)}" aria-label="Open ${team(g.a)} at ${team(g.h)} in the lab">
   <span class="lpm-teams"><span>${team(g.a)}<b>${as??''}</b></span><span>${team(g.h)}<b>${hs??''}</b></span></span>
   <span class="lpm-stat${o.atBreak?' brk':''}"><i class="ldot" aria-hidden="true"></i>${esc(st)}</span>
   <span class="lp-open">Open in lab ›</span></button>
  ${o.snaps.map(s=>snapRow(s,S,g)).join('')}
  ${why?`<p class="lpm-why">${why}</p>`:''}
 </article>`}

// pregame: the listed Mod Recommended Bets, today and later, matched to the NBA scoreboard by team code.
// You type the total line you're actually being offered and the Robinhood price; the verdict needs both.
// If the bet carries the line its True % was worked out at (b.line in model.js), True % is moved to your line
// along a normal curve with the Strength of Teams total SD (18.09 pts, wesley-tests/strength-of-teams), and the
// take/breakeven caps move with it (same cents below True % as listed). Without b.line, True % stays as listed.
const LK='sa-mod-lines',SD_TOTAL=18.09;
function lines(){try{return JSON.parse(localStorage.getItem(LK)||'{}')||{}}catch(e){return{}}}
const BK='sa-mod-mkt-bids';
function bids(){try{return JSON.parse(localStorage.getItem(BK)||'{}')||{}}catch(e){return{}}}
function saveBid(id,v){const q=bids();if(String(v).trim()==='')delete q[id];else q[id]=v;try{localStorage.setItem(BK,JSON.stringify(q))}catch(e){}}
function saveLine(id,v){const q=lines();if(String(v).trim()==='')delete q[id];else q[id]=v;try{localStorage.setItem(LK,JSON.stringify(q))}catch(e){}}
const ncdf=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const ninv=p=>{let lo=-8,hi=8;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(ncdf(m)<p)lo=m;else hi=m}return(lo+hi)/2};
function atLine(b,line){const L=parseFloat(line),R=+b.line,p0=+b.truePct/100;
 if(!isFinite(L)||!isFinite(R)||!(p0>0&&p0<1))return{truePct:+b.truePct,takeMax:+b.takeMax,breakevenMax:+b.breakevenMax,moved:false};
 const under=/under/i.test(b.bet),z=ninv(p0)+(under?1:-1)*(L-R)/(b.sd||SD_TOTAL),t=ncdf(z)*100,r=v=>Math.round(v*10)/10;
 return{truePct:r(t),takeMax:r(t-(+b.truePct-+b.takeMax)),breakevenMax:r(t-(+b.truePct-+b.breakevenMax)),moved:L!==R}}
// A limit more than FILL_GAP cents under the ask is unlikely to fill, so the card says WAIT instead of suggesting it.
const FILL_GAP=0.75;
// Suggested limit: 1¢ above the current Robinhood bid, never above the paper take price (Muse's cap).
// Without a bid typed it falls back to Muse's limitPlan() bid (take − 2).
function suggest(b,line,q,bid){const A=atLine(b,line),p=ModRecommendedBets.limitPlan(Object.assign({},b,A,{quoted:qv(q)})),bd=parseFloat(qv(bid));
 if(!isFinite(bd))return{A,p,lim:p.bid,fromBid:false,ok:true};
 const lim=Math.round(Math.min(bd+1,A.takeMax)*2)/2,ask=parseFloat(qv(q)),gap=isFinite(ask)?ask-lim:NaN;
 return{A,p,lim,fromBid:true,ok:lim>bd,gap,far:gap>FILL_GAP}}
// Action: TAKE ASK when the ask is at or under the take price. Otherwise, with a bid typed, a SUGGESTED LIMIT of bid + 1¢
// (or PASS when the bid is already at the take price). With no bid, Muse's verdict() as before.
function preVerdict(b,line,q,bid){if(String(line??'').trim()==='')return{label:'ENTER LINE',cls:'flat'};
 const{A,lim,fromBid,ok,far}=suggest(b,line,q,bid),ask=parseFloat(qv(q));
 if(isFinite(ask)&&ask<=A.takeMax)return ModRecommendedBets.verdict(Object.assign({},b,A,{quoted:ask}));
 if(fromBid&&ok&&far)return{label:'WAIT',cls:'flat',edge:null};
 if(fromBid)return ok?{label:'LIMIT '+lim+'¢',cls:'flat',edge:A.breakevenMax-lim}:{label:'PASS',cls:'bad',edge:null};
 return ModRecommendedBets.verdict(Object.assign({},b,A,{quoted:qv(q)}))}
function planTxt(b,ln,q,bid){const{A,p,lim,fromBid,ok,far,gap}=suggest(b,ln,q,bid),ask=parseFloat(qv(q));
 if(fromBid&&!(isFinite(ask)&&ask<=A.takeMax))return(ok&&far?`A limit at ${lim}¢ sits ${fx(gap)}¢ under the ${ask}¢ ask, too far to fill. Wait for the market to tighten or the ask to reach ${fx(A.takeMax)}¢.`
  :ok?`Place a limit at ${lim}¢, 1¢ over the ${parseFloat(bid)}¢ bid (cap ${fx(A.takeMax)}¢). Edge at ${lim}¢: ${sg(A.breakevenMax-lim)}¢.`
  :`The bid is already at or above the ${fx(A.takeMax)}¢ take price, so there's no room for a limit. Pass.`)+' Edge = breakeven − price.';
 return p.instruction+' Edge = breakeven − price.'}
// bet size for the card's action: the ask on TAKE ASK, the limit price on LIMIT
function preSize(b,line,q,bid){const v=preVerdict(b,line,q,bid);if(!/^(TAKE ASK|LIMIT)/.test(v.label))return'<span class="lpm-nosize">No bet size until the action says Take ask or Limit.</span>';
 const A=atLine(b,line),take=/^TAKE/.test(v.label),pr=take?parseFloat(qv(q)):(/LIMIT (\d+(?:\.\d+)?)/.exec(v.label)||[])[1]*1,z=size(A.truePct/100,pr/100);
 if(!z.n)return'<span class="lpm-nosize">Too small to size at this price.</span>';
 return`<span>Bet <b>${money(z.usd)}</b></span><span>${z.n} contract${z.n===1?'':'s'} ${take?'at the':'with a limit at'} ${ct(pr)}${take?' ask':''}</span><small>${kellyTxt(z)}, ${Math.round(LS.fee*100)}¢ fee included</small>`}
// ---------- strategy logs (js/core/mod-log.js) ----------
const hasLog=()=>typeof MODLOG!=='undefined';
function logged(slug,ref){if(!hasLog())return'';const L=MODLOG.list(slug).filter(e=>e.ref===ref);if(!L.length)return'';
 return `<ul class="lpm-logged">${L.map(e=>`<li><b>${e.contracts} @ ${ct(e.price)}</b><span>${money(e.cost)} · ${esc(e.order||'fill')}</span><span class="lpm-res ${esc(e.result||'open')}">${e.result?esc(e.result)+(isFinite(e.pnl)&&e.pnl!==null?' '+(e.pnl>=0?'+':'−')+money(Math.abs(e.pnl)):''):'open'}</span><button type="button" class="lpm-x" data-unlog="${esc(slug)}|${esc(e.id)}" aria-label="Remove this fill">×</button></li>`).join('')}</ul>`}
// what the card would log right now: the action's price and its sized contracts
function preFill(b,ln,q,bd){const v=preVerdict(b,ln,q,bd),take=/^TAKE/.test(v.label),lim=(/LIMIT (\d+(?:\.\d+)?)/.exec(v.label)||[])[1];
 const pr=take?parseFloat(qv(q)):lim?+lim:parseFloat(qv(q)),A=String(ln).trim()?atLine(b,ln):null,z=A&&isFinite(pr)?size(A.truePct/100,pr/100):{n:0};
 return{pr,n:z.n||'',order:take?'take ask':lim?'limit':'fill'}}
function logRow(b,ln,q,bd){if(!hasLog())return'';const f=preFill(b,ln,q,bd);
 return `<div class="lpm-log" data-logrow="${esc(b.id)}"><span class="lpm-logt">Log your fill</span>
  <label><small>Fill</small><span class="lpm-u"><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-fp placeholder="${isFinite(f.pr)?f.pr:''}"><i>¢</i></span></label>
  <label><small>Contracts</small><input type="number" inputmode="numeric" step="1" min="1" data-fn placeholder="${f.n}"></label>
  <button type="button" class="btn sm lpm-logbtn" data-prelog="${esc(b.id)}">Log fill</button>
  <span class="lpm-logmsg" role="status"></span></div><div data-loglist="${esc(b.id)}">${logged(MODLOG.slugOf(b.strategy),b.id)}</div>`}
// the model numbers under the inputs: one tidy row of stats
function preTiles(b,line,q,bid){const{A,p,lim}=suggest(b,line,q,bid);p.edgeBid=A.breakevenMax-lim;
 const fmt=x=>x==null||!isFinite(x)?'—':(x>=0?'+':'−')+Math.abs(x).toFixed(1)+'¢',cl=x=>x==null||!isFinite(x)?'':x>=0?' pos':' neg';
 return `<span><small>True %${A.moved?' (your line)':''}</small><b>${fx(A.truePct)}%</b></span>
    <span><small>Take ≤</small><b>${fx(A.takeMax)}¢</b></span>
    <span><small>Breakeven ≤</small><b>${fx(A.breakevenMax)}¢</b></span>
    <span><small>Sugg. limit</small><b>${lim}¢</b></span>
    <span><small>Edge @ limit</small><b class="${cl(p.edgeBid)}">${fmt(p.edgeBid)}</b></span>
    <span><small>Edge @ ask</small><b class="${cl(p.edgeAsk)}">${fmt(p.edgeAsk)}</b></span>`}
// pregame cards for one date: the listed Mod Recommended Bets with that date, matched to that day's scoreboard by team code
function preCards(day,games){const L=(typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[],Q=quotes(),N=lines(),BD=bids();
 return L.filter(b=>String(b.date)===day).map(b=>{
  const[aw,hm]=String(b.game).split('@').map(s=>s.trim().toUpperCase());
  const g=(games||[]).find(g=>(g.a.abbr||'').toUpperCase()===aw&&(g.h.abbr||'').toUpperCase()===hm);
  const q=Q[b.id]??'',ln=N[b.id]??'',bd=BD[b.id]??'',v=preVerdict(b,ln,q,bd);
  const when=g?GL.status(g):b.date,ph=isFinite(+b.line)?b.line:(g&&g.o&&isFinite(+g.o.tot)?g.o.tot:'224.5');
  return `<article class="lpm-card lpm-pre" data-b="${esc(b.id)}"${g?` data-gid="${esc(g.id)}"`:''}>
   <div class="lpm-ph"><div><b class="lpm-game">${esc(b.game)}</b><small>${esc(when)} · ${esc(b.strategy)} · ${esc(b.reason)}</small></div><b class="lpm-side">${esc(b.bet)}${ln!==''?' '+esc(ln):''}</b></div>
   <div class="lpm-act">
    <label class="lpm-in lpm-main"><small>Robinhood line · ${esc(b.bet)}</small><input type="number" inputmode="decimal" step="0.5" min="100" max="350" data-l="${esc(b.id)}" value="${esc(ln)}" placeholder="${esc(ph)}"></label>
    <label class="lpm-in lpm-sm"><small>Ask</small><span class="lpm-u"><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-q="${esc(b.id)}" value="${esc(q)}" placeholder="49"><i>¢</i></span></label>
    <label class="lpm-in lpm-sm"><small>Bid</small><span class="lpm-u"><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-bb="${esc(b.id)}" value="${esc(bd)}" placeholder="46"><i>¢</i></span></label>
    <div class="lpm-do"><small>Action</small><b class="lpm-v ${v.cls}" data-v="${esc(b.id)}">${esc(v.label)}</b></div>
   </div>
   <div class="lpm-size lpm-psize" data-size="${esc(b.id)}">${preSize(b,ln,q,bd)}</div>
   <div class="lpm-stats lpm-calc">${preTiles(b,ln,q,bd)}</div>
   <p class="lpm-why" data-plan="${esc(b.id)}">${esc(planTxt(b,ln,q,bd))}</p>
   ${logRow(b,ln,q,bd)}</article>`})}

// ---------- dates ----------
// The Mod box pages through dates (default today). Each page shows the chosen day and the day after.
// Today's games come from Live Picks' own scoreboard; any other day is fetched once from the same ESPN feed.
let DAY=null,RERENDER=null;const DAYS={},LOADING={};
const shift=(d,n)=>typeof GL.shiftDay==='function'?GL.shiftDay(d,n):(([y,m,dd])=>{const t=new Date(Date.UTC(y,m-1,dd+n));return t.toISOString().slice(0,10)})(d.split('-').map(Number));
const curDay=()=>DAY||today();
function setDay(d){DAY=d&&d!==today()?d:null;if(RERENDER)RERENDER()}
function dayGames(d,games){if(d===today())return games.nba||[];
 if(DAYS[d])return DAYS[d];
 if(!LOADING[d]&&typeof GL.fetchDay==='function'){LOADING[d]=1;GL.fetchDay('nba',d).then(r=>{DAYS[d]=(r&&r.games)||[]}).catch(()=>{DAYS[d]=[]}).finally(()=>{delete LOADING[d];if(RERENDER&&DAYS[d])RERENDER()})}
 return null}
function dayName(d){const t=today();if(d===t)return'Today';if(d===shift(t,1))return'Tomorrow';if(d===shift(t,-1))return'Yesterday';
 const[y,m,dd]=d.split('-').map(Number);return new Date(Date.UTC(y,m-1,dd,12)).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})}
const longDay=d=>{const[y,m,dd]=d.split('-').map(Number);return new Date(Date.UTC(y,m-1,dd,12)).toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'})};

// a scheduled or finished game on the Quarter Pace list (live ones use liveCard)
function slateCard(g,d,store,S){const st=g.st||'pre',fin=st==='post',open=d===today();
 const mine=open&&store.g[g.id]||{},sn=ORDER.filter(k=>mine[k]).map(k=>Object.assign({},mine[k],judge(mine[k],S)));
 const tot=g.o&&isFinite(+g.o.tot)&&+g.o.tot>0?+g.o.tot:NaN,take=sn.some(s=>s.take);
 const head=`<span class="lpm-teams"><span>${team(g.a)}<b>${fin?g.a.score??'':''}</b></span><span>${team(g.h)}<b>${fin?g.h.score??'':''}</b></span></span>
   <span class="lpm-stat ${fin?'fin':'pre'}">${esc(GL.status(g))}</span>`;
 const why=fin?(sn.length?'':'Final. No break signal was saved for this game.')
  :`Checks at end of Q1 (7+), halftime (5+), end of Q3 (4+).${isFinite(tot)?` Pregame total <b>${fx(tot)}</b>.`:' No pregame total yet.'}`;
 return `<article class="lpm-card lpm-slate${fin?' is-fin':''}${take?' is-take':''}">
  ${open?`<button type="button" class="lp-gh lpm-gh" data-s="nba" data-id="${esc(g.id)}" aria-label="Open ${team(g.a)} at ${team(g.h)} in the lab">${head}<span class="lp-open">Open in lab ›</span></button>`:`<div class="lp-gh lpm-gh">${head}</div>`}
  ${sn.map(s=>snapRow(s,S,g)).join('')}${why?`<p class="lpm-why">${why}</p>`:''}</article>`}

function daySection(d,all,games,S,store){const list=dayGames(d,games),isT=d===today();
 const live=isT?all.filter(x=>x.sp==='nba').map(x=>qpGame(x,S,store)):[];
 const liveIds=new Set(live.map(o=>String(o.x.g.id)));
 live.sort((a,b)=>(b.snaps.some(s=>s.take)-a.snaps.some(s=>s.take))||(b.atBreak-a.atBreak)||(b.per-a.per));
 const rest=(list||[]).filter(g=>!liveIds.has(String(g.id))).sort((a,b)=>((a.st==='post')-(b.st==='post'))||String(a.t||'').localeCompare(String(b.t||'')));
 const pre=preCards(d,list||[]),n=live.length+rest.length;
 const qp=list===null&&!live.length?'<p class="lpm-empty">Loading the NBA schedule…</p>'
  :n?`<div class="lpm-grid">${live.map(o=>liveCard(o,S)).join('')}${rest.map(g=>slateCard(g,d,store,S)).join('')}</div>`:'<p class="lpm-empty">No NBA games on this date.</p>';
 return{takes:live.reduce((t,o)=>t+o.snaps.filter(s=>s.take).length,0),pre:pre.length,games:n,live:live.length,
  html:`<div class="lpm-day" data-day="${esc(d)}">
  <h3 class="lpm-dh"><span>${esc(dayName(d))}</span><small>${esc(longDay(d))}</small><i>${n} game${n===1?'':'s'}${live.length?` · ${live.length} live`:''}</i></h3>
  <h4 class="lpm-sec">Pregame · Strength of Teams &amp; Unidirectional Total <small>enter the Robinhood line and the current ask and bid</small></h4>
  ${pre.length?`<div class="lpm-grid">${pre.join('')}</div>`:'<p class="lpm-empty">No listed Mod pregame bets for this date.</p>'}
  <h4 class="lpm-sec">Quarter Pace <small>every NBA game, checked at end of Q1 (7+ pts), halftime (5+) and end of Q3 (4+)</small></h4>
  ${qp}
  </div>`}}

let PULLED=false;
function logStrip(){if(!hasLog())return'';
 return `<div class="lpm-logs"><span class="lpm-logt">Strategy logs</span>${Object.entries(MODLOG.STRATS).map(([slug,st])=>{const m=MODLOG.summary(MODLOG.list(slug));
  return `<span class="lpm-lg"><b>${esc(st.name.replace(/ \(.*\)$/,''))}</b><i>${m.wins}–${m.losses}${m.pushes?'–'+m.pushes:''}${m.open?` · ${m.open} open`:''} · ${money(m.staked)} in${m.wins+m.losses?` · ${m.profit>=0?'+':'−'}${money(Math.abs(m.profit))}`:''}</i><button type="button" class="lpm-dl" data-logdl="${esc(slug)}" title="Download ${esc(slug)}.json for Logs/mod/">↓</button></span>`}).join('')}</div>`}
function render(all,games,S){LS=S||LS;const store=snaps(),d=curDay(),d2=shift(d,1);
 if(hasLog()){if(!PULLED){PULLED=true;MODLOG.pull().then(ok=>{if(ok&&RERENDER)RERENDER()}).catch(()=>{})}
  if(MODLOG.settleTotals([...(games.nba||[]),...Object.values(DAYS).flat()])&&RERENDER)setTimeout(RERENDER,0)}
 const A=daySection(d,all,games,S,store),B=daySection(d2,all,games,S,store);saveSnaps(store);
 const takes=A.takes+B.takes,pre=A.pre+B.pre,t=today();
 return `<section class="lp-mod" aria-labelledby="lpmT">
  <div class="lpm-head"><span class="lpm-badge"><span class="lpm-bstar" aria-hidden="true">★</span>MOD</span><div class="lpm-ht"><h2 id="lpmT">Mod picks</h2><p>Only the Mod strategies' bets, kept apart from the power score. Paper only: max price ${Math.round(S.maxP*100)}%, your ${Math.round(S.fee*100)}¢ fee included, ${esc(kellyTxt({kf:isFinite(S.kelly)?S.kelly:.25,bank:isFinite(S.bank)?S.bank:1000}))} bankroll.</p><button type="button" class="btn sm lpm-back" data-back-suggested>← Back to Suggested Lines</button></div>
   <div class="lpm-counts"><span><b>${takes}</b><small>live take${takes===1?'':'s'}</small></span><span><b>${pre}</b><small>pregame</small></span></div></div>
  <nav class="lpm-dates" aria-label="Mod picks date">
   <button type="button" class="lpm-dbtn" data-mod-day="-1" aria-label="Previous day">‹</button>
   <input type="date" class="lpm-dpick" data-mod-date value="${esc(d)}" aria-label="Pick a date">
   <span class="lpm-dlab">${esc(dayName(d))} &amp; ${esc(dayName(d2))}</span>
   <button type="button" class="lpm-dbtn" data-mod-day="1" aria-label="Next day">›</button>
   <button type="button" class="btn sm lpm-today" data-mod-day="0"${d===t?' disabled':''}>Today</button>
  </nav>
  ${logStrip()}
  ${A.html}${B.html}
  <p class="lpm-foot"><a href="test-model-mod-recommended.html">Mod Recommended Bets ›</a><a href="test-model-quarter-pace.html">Quarter Pace calculator ›</a><a href="strategies.html">Strategies ›</a></p>
 </section>`}
// typing a line or price updates that card in place (no re-render, so the box keeps focus). rerender: Live Picks' render()
function bind(el,rerender){RERENDER=rerender||null;
 el.addEventListener('click',e=>{if(e.target.closest('[data-back-suggested]')){const b=document.querySelector('#lpShow [data-v="picks"]');if(b)b.click();return}
  const n=e.target.closest('[data-mod-day]');if(n){const k=+n.dataset.modDay;setDay(k===0?today():shift(curDay(),k));return}
  if(!hasLog())return;
  const dl=e.target.closest('[data-logdl]');if(dl){MODLOG.download(dl.dataset.logdl);return}
  const un=e.target.closest('[data-unlog]');if(un){const[slug,id]=un.dataset.unlog.split('|');if(confirmRemove())MODLOG.remove(slug,id).finally(()=>RERENDER&&RERENDER());return}
  const pl=e.target.closest('[data-prelog]');if(pl){logPre(el,pl.dataset.prelog);return}
  const ql=e.target.closest('[data-qplog]');if(ql){logQP(ql)}});
 el.addEventListener('change',e=>{const i=e.target.closest('input[data-mod-date]');if(i&&/^\d{4}-\d{2}-\d{2}$/.test(i.value))setDay(i.value)});
 el.addEventListener('input',e=>{const i=e.target.closest('input[data-q],input[data-l],input[data-bb]');if(!i)return;
 const id=i.dataset.q||i.dataset.l||i.dataset.bb;if(i.dataset.q)saveQuote(id,i.value);else if(i.dataset.bb)saveBid(id,i.value);else saveLine(id,i.value);
 const b=((typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[]).find(b=>b.id===id);if(!b)return;
 const card=[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);if(!card)return;
 const ln=card.querySelector('input[data-l]').value,q=card.querySelector('input[data-q]').value,bd=card.querySelector('input[data-bb]').value,v=preVerdict(b,ln,q,bd);
 card.querySelector('.lpm-calc').innerHTML=preTiles(b,ln,q,bd);const side=card.querySelector('.lpm-side');if(side)side.textContent=b.bet+(String(ln).trim()!==''?' '+ln:'');
 const pl=card.querySelector('[data-plan]');if(pl)pl.textContent=planTxt(b,ln,q,bd);
 const sz=card.querySelector('[data-size]');if(sz)sz.innerHTML=preSize(b,ln,q,bd);
 const o=card.querySelector('[data-v]');if(o){o.textContent=v.label;o.className='lpm-v '+v.cls}
 const lr=card.querySelector('[data-logrow]');if(lr){const f=preFill(b,ln,q,bd);lr.querySelector('[data-fp]').placeholder=isFinite(f.pr)?f.pr:'';lr.querySelector('[data-fn]').placeholder=f.n}})}
const confirmRemove=()=>{try{return window.confirm('Remove this fill from the strategy log?')}catch(e){return true}};
function logPre(el,id){const b=((typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[]).find(b=>b.id===id);
 const card=[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);if(!b||!card)return;
 const ln=card.querySelector('input[data-l]').value,q=card.querySelector('input[data-q]').value,bd=card.querySelector('input[data-bb]').value;
 const row=card.querySelector('[data-logrow]'),msg=row.querySelector('.lpm-logmsg'),f=preFill(b,ln,q,bd);
 const pr=parseFloat(row.querySelector('[data-fp]').value)||f.pr,A=String(ln).trim()?atLine(b,ln):null;
 if(!A){msg.textContent='Enter the Robinhood line first.';return}if(!(pr>0&&pr<100)){msg.textContent='Enter your fill price.';return}
 const z=size(A.truePct/100,pr/100),n=parseInt(row.querySelector('[data-fn]').value,10)||z.n;if(!(n>0)){msg.textContent='Enter how many contracts filled.';return}
 const ask=parseFloat(qv(q)),slug=MODLOG.slugOf(b.strategy);
 MODLOG.add(slug,{ref:b.id,date:b.date,game:b.game,game_id:card.dataset.gid||null,strategy:b.strategy,hypothesis:b.reason,side:b.bet,line:parseFloat(ln),
  order:isFinite(ask)&&pr>=ask?'take ask':'limit',price:pr,contracts:n,fee:Math.round(LS.fee*100),ask:isFinite(ask)?ask:null,bid:parseFloat(qv(bd))||null,
  true_pct:A.truePct,take_max:A.takeMax,breakeven_max:A.breakevenMax,edge_cents:Math.round((A.breakevenMax-pr)*10)/10,
  kelly:LS.kelly,bankroll:LS.bank,suggested_contracts:z.n||0}).then(r=>{
  card.querySelector('[data-loglist]').innerHTML=logged(slug,b.id);row.querySelector('[data-fp]').value='';row.querySelector('[data-fn]').value='';
  msg.textContent=r.saved?`Saved to Logs/mod/${slug}.json`:'Saved in this browser. Connect your Logs folder (profile button) or use ↓ to download the file.';
  if(RERENDER)setTimeout(RERENDER,1500)})}
function logQP(btn){const x=QPREG[btn.dataset.qplog];if(!x)return;const{s,g}=x,z=size(s.mp,s.price);if(!z.n)return;btn.disabled=true;
 MODLOG.add('quarter-pace',{ref:btn.dataset.qplog,date:today(),game:(g.a.abbr||GL.name(g.a,'nba'))+' @ '+(g.h.abbr||GL.name(g.h,'nba')),game_id:g.id,strategy:'Quarter Pace',hypothesis:STAGE[s.stage]+' check',
  stage:s.stage,side:s.side,line:s.live,order:'take ask',price:Math.round(s.price*1000)/10,contracts:z.n,fee:Math.round(LS.fee*100),model_pct:Math.round(s.mp*1000)/10,
  fair_total:s.fair,closing_total:s.closing,edge_pts:Math.round(s.edge*10)/10,kelly:LS.kelly,bankroll:LS.bank}).finally(()=>RERENDER&&RERENDER())}
// re-rendering every 20 s would wipe a price being typed: skip while a price box has focus
const typing=el=>!!(el&&el.contains(document.activeElement)&&document.activeElement.matches('input[data-q],input[data-l],input[data-bb],input[data-mod-date],input[data-fp],input[data-fn]'));
return{isMod,render,bind,judge,typing,atLine,preVerdict,setDay,curDay,size,TH}})();
if(typeof module!=='undefined')module.exports={MODP};
