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
// Kelly stake: bank × Kelly fraction (the Mod bankroll, $2,000, and the ¼ Kelly setting) × (p − cost) / (1 − cost),
// cost = price + fee per $1 contract. Whole contracts only; the dollars shown are what those contracts cost with the fee.
let LS={bank:2000,kelly:.25,fee:.02};
// Mod picks size on the Mod bankroll ($2,000, Wesley 2026-12-18: paper.js bankNow / tools/mod-paper.js BANK), not the
// Live Picks setting, so the cards, the board and the paper log agree
const MODBANK=2000,modBank=()=>{try{if(typeof PB!=='undefined'&&isFinite(PB.BANK)&&PB.BANK>100)return PB.BANK}catch(e){}return MODBANK};
function size(p,price,S){S=S||LS;const fee=isFinite(S.fee)?S.fee:.02,c=price+fee,bank=modBank(),kf=isFinite(S.kelly)?S.kelly:.25;
 if(!(p>0&&p<1)||!(price>0&&c<1)||p<=c)return{n:0,usd:0,f:0};
 const f=(p-c)/(1-c),n=Math.floor(bank*kf*f/c);return{n,usd:Math.round(n*c*100)/100,f,c,bank,kf}}
const ct=v=>(Math.round(v*10)/10).toString()+'¢';
const money=v=>'$'+(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
// hover briefs for each strategy name (from strategies/*.md); shown by one floating tip so cards never clip it
const BRIEF={
 'Strength of Teams':'Pregame. Ranks every NBA team by win % (top 8, middle, bottom 8) and bets the total only when a top team is in the game: top vs top Under (true 53.5%), bottom home vs top Over (55.1%), top home vs bottom Over (52.2%). Each combo has a max price to take.',
 'Unidirectional Total':'Pregame. The H-NBA-115 model says the true total sits a few points off the opener in one direction, so it bets one leg that way (one vig, one fee) instead of a straddle or in-range pair, which lose to the vig. Low volume, win-first.',
 'Line Move':'Pregame. Predicts how far the NBA total moves from the opener before tipoff, from the factors that move lines (pace, efficiency, back-to-backs, 3pt luck, O/U form, free throws). Bets the predicted direction early when the move is 1.5+ pts; in the backtest the line moved that way 57% of the time.',
 'Combined Net':'Pregame. One neural net over every hypothesis factor plus Strength of Teams tiers predicts the final total. Bets Over or Under when its total is 2+ pts off the line. Backtest at 2+ pts: 52.4% wins over 2,845 games.',
 'Quarter Pace':'Live, still in development (no alerts). At the end of Q1, halftime and end of Q3 it compares the live total with points scored plus the expected remaining points. A hot or cold quarter mostly banks or loses points, so it bets against a line that runs too far with the early pace.',
 'Direction':'The Strength of Teams lean for every game by tier combo, with how far totals in that combo landed from the close historically. Use it to pick the side for straddle and inside setups.',
 'Pregame':'Strength of Teams and Unidirectional Total bets for this date. Enter the Robinhood line, ask and bid to get Take ask, Limit or Pass and a bet size.'};
const bkey=n=>String(n||'').replace(/ \(.*\)$/,'').replace(/ — .*$/,'').trim();
const tipS=(n,label)=>{const k=bkey(n),t=BRIEF[k];return t?`<span class="lpm-tip" tabindex="0" data-tip="${esc(t)}">${esc(label||k)}</span>`:esc(label||n)};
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

// comp teams get the yellow C wherever a team shows (js/shared/comp.js)
const cmk=t=>typeof COMP!=='undefined'?COMP.c('nba',t):'';
const gm=lbl=>typeof COMP!=='undefined'?COMP.game('nba',lbl):esc(lbl);
const team=t=>esc(GL.name(t,'nba'))+cmk(t);
const QPREG={};
function snapRow(s,S,g){const k=g?g.id+':'+s.stage:'';if(g&&s.take)QPREG[k]={s,g};return `<div class="lpm-snap${s.take?' is-take':''}">
 <span class="lpm-st">${esc(STAGE[s.stage])}<small>${esc(s.score)}</small></span>
 <span class="lpm-bet"><b>${esc(s.side)} ${fx(GL.strikeOf(s.live,s.side,LD(g)))}</b><small>fair ${fx(s.fair)} · close ${GL.totTxt(s.closing,1,LD(g))}</small></span>
 <span><small>Edge</small><b class="${Math.abs(s.edge)>=s.th?'pos':''}">${sg(s.edge)} pts</b><i>needs ${s.th}</i></span>
 <span><small>Model</small><b>${pc(s.mp)}</b></span>
 <span><small>Price</small><b>${pc(s.price)}</b>${S.fee>0&&isFinite(s.price)?`<i>${pc(s.cost)} w/ fee</i>`:''}</span>
 <span class="lpm-v ${s.cls}">${esc(s.v)}</span>${s.take?(z=>z.n?`<span class="lpm-size">Bet <b>${money(z.usd)}</b> · ${z.n} contract${z.n===1?'':'s'} at ${ct(s.price*100)}${g?` <button type="button" class="lpm-logbtn sm" data-qplog="${esc(k)}">Log fill</button>`:''}</span>`:'')(size(s.mp,s.price,S)):''}${g&&s.take?logged('quarter-pace',k):''}</div>`}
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
// the win chance a pregame bet is SIZED on (Wesley 2026-12-19: the row said 122 contracts on a 48¢ limit): never more than
// the 53.1% the strategy won on real lines (tools/mod-signals.js REAL), lowered on the same curve when your line is worse. The listed
// True % (53.5%, 55.1%…) still sets the take and breakeven caps, but it isn't a real-line result, so it doesn't size bets.
const REAL_P=53.1;
// A line better than the close isn't counted as extra edge for sizing (the books disagreeing isn't proof the model is right); a worse one lowers it.
function realP(b,line){const p0=Math.min(+b.truePct,REAL_P),R=atLine(Object.assign({},b,{truePct:p0}),line);return Math.min(p0,R.truePct)/100}
// A limit more than FILL_GAP cents under the ask is unlikely to fill, so the card says WAIT instead of suggesting it.
const FILL_GAP=0.75;
// Suggested limit: 1¢ above the current Robinhood bid, never above the paper take price (Muse's cap).
// Without a bid typed it falls back to Muse's limitPlan() bid (take − 2).
function suggest(b,line,q,bid){const A=atLine(b,line),p=ModRecommendedBets.limitPlan(Object.assign({},b,A,{quoted:qv(q)})),bd=parseFloat(qv(bid));
 // limits are whole cents (Robinhood takes no half cents), rounded down so they never pass the take price
 if(!isFinite(bd))return{A,p,lim:isFinite(+p.bid)?Math.floor(+p.bid):p.bid,fromBid:false,ok:true};
 const lim=Math.floor(Math.min(bd+1,A.takeMax)),ask=parseFloat(qv(q)),gap=isFinite(ask)?ask-lim:NaN;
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
 const A=atLine(b,line),take=/^TAKE/.test(v.label),pr=take?parseFloat(qv(q)):(/LIMIT (\d+(?:\.\d+)?)/.exec(v.label)||[])[1]*1,z=size(realP(b,line),pr/100);
 if(!z.n)return'<span class="lpm-nosize">Too small to size at this price.</span>';
 return`<span>Bet <b>${money(z.usd)}</b></span><span>${z.n} contract${z.n===1?'':'s'} ${take?'at the':'with a limit at'} ${ct(pr)}${take?' ask':''}</span><small class="lpm-szn">¼ Kelly on $${(z.bank||0).toLocaleString('en-US')} at ${(realP(b,line)*100).toFixed(1)}% (real-line win chance), if it fills at ${ct(pr)}</small>`}
// ---------- strategy logs (js/core/mod-log.js) ----------
const hasLog=()=>typeof MODLOG!=='undefined';
function logged(slug,ref){if(!hasLog())return'';const L=MODLOG.list(slug).filter(e=>e.ref===ref);if(!L.length)return'';
 return `<ul class="lpm-logged">${L.map(e=>`<li><b>${e.contracts} @ ${ct(e.price)}</b><span>${money(e.cost)}${e.total_cost!=null?' actual':''} · ${esc(e.order||'fill')}</span><span class="lpm-res ${esc(e.result||'open')}">${e.result?esc(e.result)+(isFinite(e.pnl)&&e.pnl!==null?' '+(e.pnl>=0?'+':'−')+money(Math.abs(e.pnl)):''):'open'}</span><button type="button" class="lpm-x" data-unlog="${esc(slug)}|${esc(e.id)}" aria-label="Remove this fill">×</button></li>`).join('')}</ul>`}
// what the card would log right now: the action's price and its sized contracts
function preFill(b,ln,q,bd){const v=preVerdict(b,ln,q,bd),take=/^TAKE/.test(v.label),lim=(/LIMIT (\d+(?:\.\d+)?)/.exec(v.label)||[])[1];
 const pr=take?parseFloat(qv(q)):lim?+lim:parseFloat(qv(q)),A=String(ln).trim()?atLine(b,ln):null,z=A&&isFinite(pr)?size(realP(b,ln),pr/100):{n:0};
 return{pr,n:z.n||'',order:take?'take ask':lim?'limit':'fill'}}
// the card keeps only a small "Log fill" button and its fills; the form itself is the panel at the bottom of the left menu
function logRow(){return''} // fills are logged from the left panel: click a row or card to pick it
// the model numbers under the inputs: one tidy row of stats
function preTiles(b,line,q,bid){const{A,p,lim}=suggest(b,line,q,bid);p.edgeBid=A.breakevenMax-lim;
 const fmt=x=>x==null||!isFinite(x)?'—':(x>=0?'+':'−')+Math.abs(x).toFixed(1)+'¢',cl=x=>x==null||!isFinite(x)?'':x>=0?' pos':' neg';
 return `<span><small>True %${A.moved?' (your line)':''}</small><b>${fx(A.truePct)}%</b></span>
    <span><small>Take ≤</small><b>${fx(A.takeMax)}¢</b></span>
    <span><small>Breakeven ≤</small><b>${fx(A.breakevenMax)}¢</b></span>
    <span><small>Sugg. limit</small><b>${lim}¢${(n=>n?`, ${n}`:'')(isFinite(lim)?size(realP(b,line),lim/100).n:0)}</b></span>
    <span><small>Edge @ limit</small><b class="${cl(p.edgeBid)}">${fmt(p.edgeBid)}</b></span>
    <span><small>Edge @ ask</small><b class="${cl(p.edgeAsk)}">${fmt(p.edgeAsk)}</b></span>`}
// ---------- Strength of Teams, found automatically (wesley-tests/strength-of-teams/model.js) ----------
// Tiers from the NBA standings by win % (min 10 games): top = ranks 1–8, middle 9–22, bottom 23–30. A game's combo is
// home tier _ away tier. Every combo gets a direction (the historical actual − closing total: + = Over, − = Under) for the
// straddle / inside methods; the three priced combos (PRICE_CAPS) also get a full pregame card, like Muse's listed bets.
// Ranks are today's standings, so a future date uses today's tiers.
const SOT=()=>typeof StrengthOfTeamsModel!=='undefined'?StrengthOfTeamsModel:null;
const PRICED={top_top:['top_top_under','Under','Top vs top Under'],bottom_top:['bottom_home_top_over','Over','Bottom home vs top Over'],top_bottom:['top_home_bottom_over','Over','Weak top-home Over lean']};
const TIERNAME={top:'Top',middle:'Middle',bottom:'Bottom'};
let RANKS=null,RANK_TRY=false;
// win % from the row, or worked out from its W-L record when ESPN leaves it out
const recWL=r=>{const m=/^(\d+)-(\d+)/.exec(String(r.rec||''));return m?[+m[1],+m[2]]:null};
function tierMap(rows){const ok=rows.map(r=>{const wl=recWL(r),pct=isFinite(+r.pct)&&r.pct!==null&&r.pct!==''?+r.pct:wl&&wl[0]+wl[1]?wl[0]/(wl[0]+wl[1]):NaN,gp=isFinite(+r.gp)&&+r.gp>0?+r.gp:wl?wl[0]+wl[1]:NaN;return{...r,pct,gp}})
  .filter(r=>r.abbr&&isFinite(r.pct)&&(!isFinite(r.gp)||r.gp>=10)).sort((a,b)=>b.pct-a.pct);
 const m=new Map();ok.forEach((r,i)=>{const k=i+1;m.set(String(r.abbr).toUpperCase(),{rank:k,tier:k<=8?'top':k<=22?'middle':'bottom',pct:r.pct,rec:r.rec})});return m}
// standings drive every auto card. A failed or short answer used to leave RANKS empty for the rest of the visit
// (only Muse's listed bets showed); now it retries every 20 s and redraws as soon as the ranks arrive.
let RANK_ERR=0,RANK_DIRTY=false;
// ESPN's standings read straight from the API, without the site loader or its caches (the backup source)
const ST_URL='https://site.api.espn.com/apis/v2/sports/basketball/nba/standings';
function parseStandings(j){const out=[],walk=n=>{if(!n)return;const E=n.standings&&n.standings.entries;if(Array.isArray(E))for(const e of E){const t=e.team||{},st=e.stats||[],val=k=>{const s=st.find(x=>x.name===k||x.type===String(k).toLowerCase());return s&&isFinite(+s.value)?+s.value:NaN},
  tot=st.find(x=>x.type==='total'),w=val('wins'),l=val('losses');out.push({abbr:t.abbreviation||'',pct:val('winPercent'),gp:isFinite(w)&&isFinite(l)?w+l:NaN,rec:tot?String(tot.displayValue||tot.summary||''):''})}
  (n.children||[]).forEach(walk)};walk(j);return out}
async function standingsDirect(){const r=await fetch(ST_URL,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return parseStandings(await r.json())}
// what the last try found, for checking from the browser console: MODP.rankInfo()
let RANK_INFO={src:'',teams:0,err:''};
function ranks(){if(RANKS||RANK_TRY)return RANKS;RANK_TRY=true;
 const retry=e=>{RANK_ERR++;RANK_INFO.err=String(e&&e.message||e||'too few teams');setTimeout(()=>{RANK_TRY=false;if(RERENDER)RERENDER()},20000)};
 const use=(rows,src)=>{const m=tierMap(rows||[]);RANK_INFO={src,teams:m.size,rows:(rows||[]).length,err:''};if(m.size<20)return false;RANKS=m;if(RERENDER)RERENDER();else RANK_DIRTY=true;return true};
 const loader=typeof GL.standingsFull==='function'?GL.standingsFull('nba').then(c=>(c||[]).flatMap(x=>x.rows||[])):Promise.reject(new Error('no loader'));
 loader.then(rows=>use(rows,'site loader')).catch(()=>false)
  .then(ok=>ok||(typeof fetch==='function'?standingsDirect().then(rows=>use(rows,'ESPN direct')||retry()):retry())).catch(retry);return RANKS}
const setRanks=rows=>{RANKS=tierMap(rows)};
function sotGame(g){const R=ranks(),M=SOT();if(!R||!M)return null;const h=R.get(String(g.h.abbr||'').toUpperCase()),a=R.get(String(g.a.abbr||'').toUpperCase());
 if(!h||!a)return{g,h,a,combo:null};const combo=h.tier+'_'+a.tier,row=(M.TIER_COMBOS||[]).find(c=>c.combo===combo)||{},P=PRICED[combo];
 const d=+row.total_diff_mean,line=g.o&&isFinite(+g.o.tot)&&+g.o.tot>0?+g.o.tot:NaN;
 return{g,h,a,combo,row,dir:isFinite(d)?(d>=0?'Over':'Under'):'',shift:d,line,fair:isFinite(line)&&isFinite(d)?line+d:NaN,priced:P?Object.assign({key:P[0],side:P[1],label:P[2]},M.PRICE_CAPS[P[0]]):null}}
// an auto bet in the same shape as a listed one, so the card, sizing and log treat it the same
const AUTO={};
function autoBet(s,day){const g=s.g,p=s.priced,game=(g.a.abbr||'')+' @ '+(g.h.abbr||'');
 const b={id:'auto-'+day+'-'+String(g.a.abbr).toLowerCase()+'-'+String(g.h.abbr).toLowerCase()+'-'+p.side.toLowerCase(),date:day,game,bet:p.side,line:isFinite(s.line)?s.line:undefined,
  strategy:'Strength of Teams',classification:'Pregame strategy',reason:p.label+' · auto (#'+s.h.rank+' home vs #'+s.a.rank+')',truePct:p.truePct,takeMax:p.takeMax,breakevenMax:p.breakevenMax,auto:true};
 AUTO[b.id]=b;return b}
const allBets=()=>[...((typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[]),...Object.values(AUTO)];
// every game's direction, one row each
function dirTable(day,games){const M=SOT();if(!M)return'';const R=ranks();
 if(!R)return'<p class="lpm-empty">Loading NBA standings for the tiers…</p>';
 const L=(games||[]).map(sotGame).filter(Boolean);if(!L.length)return'';
 const sg2=v=>isFinite(v)?(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2):'—';
 return `<div class="lpm-dir"><table><thead><tr><th>Game</th><th>Tiers (home v away)</th><th>Direction</th><th>Hist. shift</th><th>Line → hist. fair</th><th>Over rate</th><th>n</th><th></th></tr></thead><tbody>
 ${L.map(s=>{const g=s.g;if(!s.combo)return`<tr class="na"><td><b>${esc(g.a.abbr)}${cmk(g.a)} @ ${esc(g.h.abbr)}${cmk(g.h)}</b></td><td colspan="7">Not ranked yet (under 10 games or missing from the standings)</td></tr>`;
  const r=s.row;return`<tr class="${s.priced?'pr':''}"><td><b>${esc(g.a.abbr)}${cmk(g.a)} @ ${esc(g.h.abbr)}${cmk(g.h)}</b></td>
  <td>${TIERNAME[s.h.tier]} <small>#${s.h.rank}</small> v ${TIERNAME[s.a.tier]} <small>#${s.a.rank}</small></td>
  <td><b class="lpm-dirv ${s.dir==='Over'?'ov':'un'}">${esc(s.dir)}</b></td><td>${sg2(s.shift)} pts</td>
  <td>${isFinite(s.line)?GL.totTxt(s.line,1,LD(s.g))+' → '+fx(s.fair):'—'}</td><td>${isFinite(+r.over_rate)?(r.over_rate*100).toFixed(1)+'%':'—'}</td><td>${(+r.n||0).toLocaleString()}</td>
  <td>${s.priced?`<span class="lpm-pr">Priced · ${esc(s.priced.side)} ${fx(s.priced.truePct)}%</span>`:'<span class="lpm-info">Direction only</span>'}</td></tr>`}).join('')}
 </tbody></table><p class="lpm-why">Direction = the historical average of actual − closing total for that home/away tier combo (2016–2026). Priced combos have a tested True % and get a card above; the rest are lean-only, for straddle / inside sizing. Tiers use today's standings.</p></div>`}
// ---------- Line Move (line-move-picks.json, written by tools/line-move-picks.js) ----------
// Predicts how far the total moves from the opener before tipoff. A bet when |predicted move| ≥ the leg-1 threshold;
// the direction also feeds the straddle / middle. Paper only; fills go to Logs/mod/line-move.json.
let LMV=null,LM_TRY=0;
function lineMove(){if(!LMV&&Date.now()-LM_TRY>120000&&typeof fetch==='function'){LM_TRY=Date.now();
 fetch('line-move-picks.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.games)){LMV=j;if(RERENDER)RERENDER()}}).catch(()=>{})}return LMV}
const ptDay=t=>{try{return typeof ptKey==='function'?ptKey(t):new Date(t).toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'})}catch(e){return String(t).slice(0,10)}};
const lmId=(x,day)=>'lm-'+day+'-'+String(x.gid||x.game).toLowerCase().replace(/[^a-z0-9]+/g,'-');
function lmSection(day){const J=lineMove();if(!J)return'<p class="lpm-empty">No Line Move file yet (run <code>node tools/line-move-picks.js</code>).</p>';
 const th=J.thresholds||{},L=(J.games||[]).filter(x=>ptDay(x.kickoff)===day).sort((a,b)=>(b.bet-a.bet)||Math.abs(b.predicted_move)-Math.abs(a.predicted_move));
 if(!L.length)return'<p class="lpm-empty">No Line Move games for this date.</p>';
 const card=x=>{const id=lmId(x,day),dir=x.direction==='over'?'Over':'Under',mv=+x.predicted_move;
  return `<article class="lpm-card lpm-pre lpm-lm${x.bet?' is-bet':''}${SEL&&SEL.id===id?' is-sel':''}" data-lm="${esc(id)}"${x.bet?` data-sel="lm|${esc(id)}"`:''}>
   <div class="lpm-ph"><div><b class="lpm-game">${gm(x.game)}</b><small>${esc(new Date(x.kickoff).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'}))} PT · ${tipS('Line Move')}</small></div><b class="lpm-side">${esc(dir)}</b></div>
   <div class="lpm-stats lpm-lmstats"><span><small>Opener</small><b>${GL.totTxt(x.open_total,1,LD(x.gid||x.game))}</b></span><span><small>Now</small><b>${GL.totTxt(x.now_total,1,LD(x.gid||x.game))}</b></span><span><small>Predicted move</small><b class="${mv>=0?'pos':'neg'}">${sg(mv,2)}</b></span><span><small>Target</small><b>${fx(+x.open_total+mv)}</b></span><span><small>Moved so far</small><b>${sg(+x.moved_so_far||0)}</b></span><span><small>Bet when</small><b>|move| ≥ ${fx(th.leg1||1.5)}</b></span></div>
   <p class="lpm-why"><b>${esc(x.action||'')}</b></p>
   ${lmFactors(x)}</article>`};
 const bets=L.filter(x=>x.bet),rest=L.filter(x=>!x.bet);LMREG[day]=L;
 return `${bets.length?`<div class="lpm-grid">${bets.map(card).join('')}</div>`:'<p class="lpm-empty">No Line Move bets for this date (no predicted move reaches the threshold).</p>'}
  ${rest.length?`<div class="lpm-dir lpm-lmrest"><table><thead><tr><th>Game</th><th>Opener</th><th>Now</th><th>Predicted move</th><th>Direction</th><th>Action</th></tr></thead><tbody>${rest.map(x=>`<tr><td><b>${gm(x.game)}</b></td><td>${GL.totTxt(x.open_total,1,LD(x.gid||x.game))}</td><td>${GL.totTxt(x.now_total,1,LD(x.gid||x.game))}</td><td>${sg(+x.predicted_move,2)}</td><td><b class="lpm-dirv ${x.direction==='over'?'ov':'un'}">${x.direction==='over'?'Over':'Under'}</b></td><td>${esc(x.action||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="lpm-why">Generated ${J.generated?esc(new Date(J.generated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'—'} · paper only · rerun <code>node tools/line-move-picks.js</code> for fresh lines.</p>`}
// which hypotheses push the predicted move: top 4 by size, the rest behind "all factors" (points add up to the predicted move)
function lmFactors(x){const F=(Array.isArray(x.factors)?x.factors:[]).filter(f=>f&&isFinite(+f.points)).slice().sort((a,b)=>Math.abs(b.points)-Math.abs(a.points));if(!F.length)return'';
 const row=f=>`<li><b class="${+f.points>0?'pos':+f.points<0?'neg':''}">${sg(+f.points,2)}</b><span>${esc(f.label||f.key)}</span></li>`;
 return `<div class="lpm-fx"><span class="lpm-logt">Why it moves</span><ul>${F.slice(0,4).map(row).join('')}</ul>${F.length>4?`<details><summary>all factors (${F.length})</summary><ul>${F.slice(4).map(row).join('')}</ul></details>`:''}</div>`}
const LMREG={};
function logLM(el,id){let x=null,day='';for(const[d,L]of Object.entries(LMREG)){const f=L.find(y=>lmId(y,d)===id);if(f){x=f;day=d}}if(!x)return;
 const card=[...el.querySelectorAll('[data-lm]')].find(c=>c.dataset.lm===id),row=el.querySelector('[data-lpanel]'),msg=row.querySelector('.lpm-logmsg');
 const pr=parseFloat(row.querySelector('[data-fp]').value),n=parseInt(row.querySelector('[data-fn]').value,10),ln=parseFloat(row.querySelector('[data-lml]').value)||+x.now_total;
 if(!(pr>0&&pr<100)){msg.textContent='Enter your fill price.';return}if(!(n>0)){msg.textContent='Enter how many contracts filled.';return}
 MODLOG.add('line-move',{total_cost:(row.querySelector('[data-ftc]')||{}).value||null,ref:id,date:day,game:x.game,game_id:x.gid||null,strategy:'Line Move',hypothesis:'Predicted move '+sg(+x.predicted_move,2)+' from '+fx(x.open_total),side:x.direction==='over'?'Over':'Under',line:ln,
  order:'fill',price:pr,contracts:n,fee:Math.round(LS.fee*100),open_total:+x.open_total,now_total:+x.now_total,predicted_move:+x.predicted_move,kelly:LS.kelly,bankroll:modBank()}).then(r=>{
  {const ll=card.querySelector('[data-loglist]');if(ll)ll.innerHTML=logged('line-move',id)}row.querySelector('[data-plist]').innerHTML=logged('line-move',id);row.querySelectorAll('[data-fp],[data-fn],[data-ftc]').forEach(i=>i.value='');
  msg.textContent=r.saved?'Saved to Logs/mod/line-move.json':'Saved in this browser. Connect your Logs folder (profile button) or use ↓ to download the file.'})}
// ---- Combined Net (combined-net-picks.json from node tools/combined-net-picks.js) ----
// One net over every hypothesis factor plus Strength of Teams context. lean = model total − line (+ = Over); a bet when |lean| ≥ threshold.
let CNV=null,CN_TRY=0;const CNREG={};
function combinedNet(){if(!CNV&&Date.now()-CN_TRY>120000&&typeof fetch==='function'){CN_TRY=Date.now();
 fetch('combined-net-picks.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.games)){CNV=j;if(RERENDER)RERENDER()}}).catch(()=>{})}return CNV}
const cnId=(x,day)=>'cn-'+day+'-'+String(x.gid||x.game).toLowerCase().replace(/[^a-z0-9]+/g,'-');
function cnSection(day){const J=combinedNet();if(!J)return'<p class="lpm-empty">No Combined Net file yet (run <code>node tools/combined-net-picks.js</code>).</p>';
 const th=+J.threshold||2,L=(J.games||[]).filter(x=>ptDay(x.kickoff)===day).sort((a,b)=>(b.bet-a.bet)||Math.abs(b.lean)-Math.abs(a.lean));
 if(!L.length)return'<p class="lpm-empty">No Combined Net games for this date.</p>';
 const bt=J.backtest&&J.backtest.lean2,side=x=>x.side?(x.side==='over'?'Over':'Under'):(+x.lean>=0?'Over':'Under');
 const card=x=>{const id=cnId(x,day),ln=+x.lean;
  return `<article class="lpm-card lpm-pre lpm-lm lpm-cn${x.bet?' is-bet':''}${SEL&&SEL.id===id?' is-sel':''}" data-cn="${esc(id)}"${x.bet?` data-sel="cn|${esc(id)}"`:''}>
   <div class="lpm-ph"><div><b class="lpm-game">${gm(x.game)}</b><small>${esc(new Date(x.kickoff).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'}))} PT · ${tipS('Combined Net')}${x.tiers?' · '+esc(x.tiers):''}</small></div><b class="lpm-side">${esc(side(x))} ${fx(x.total)}</b></div>
   <div class="lpm-stats lpm-lmstats"><span><small>Line</small><b>${GL.totTxt(x.total,1,LD(x.gid||x.game))}</b></span><span><small>Model total</small><b>${fx(x.model_total)}</b></span><span><small>Lean</small><b class="${ln>=0?'pos':'neg'}">${sg(ln,2)}</b></span><span><small>Home spread</small><b>${sg(+x.spread_home)}</b></span><span><small>Bet when</small><b>|lean| ≥ ${fx(th)}</b></span>${bt?`<span><small>Backtest</small><b>${(bt.win*100).toFixed(1)}% · n ${bt.n}</b></span>`:''}</div>
   <p class="lpm-why"><b>${esc(x.action||'')}</b></p></article>`};
 const bets=L.filter(x=>x.bet),rest=L.filter(x=>!x.bet);CNREG[day]=L;
 return `${bets.length?`<div class="lpm-grid">${bets.map(card).join('')}</div>`:`<p class="lpm-empty">No Combined Net bets for this date (no lean reaches ${fx(th)} pts).</p>`}
  ${rest.length?`<div class="lpm-dir lpm-lmrest"><table><thead><tr><th>Game</th><th>Line</th><th>Model total</th><th>Lean</th><th>Direction</th><th>Action</th></tr></thead><tbody>${rest.map(x=>`<tr><td><b>${gm(x.game)}</b></td><td>${GL.totTxt(x.total,1,LD(x.gid||x.game))}</td><td>${fx(x.model_total)}</td><td>${sg(+x.lean,2)}</td><td><b class="lpm-dirv ${+x.lean>=0?'ov':'un'}">${+x.lean>=0?'Over':'Under'}</b></td><td>${esc(x.action||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="lpm-why">Generated ${J.generated?esc(new Date(J.generated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'—'} · paper only${bt?` · backtest at |lean| ≥ 2: ${(bt.win*100).toFixed(1)}% wins, ROI ${(bt.roi*100).toFixed(1)}% over ${bt.n} games`:''} · rerun <code>node tools/combined-net-picks.js</code> for fresh lines.</p>`}
function logCN(el,id){let x=null,day='';for(const[d,L]of Object.entries(CNREG)){const f=L.find(y=>cnId(y,d)===id);if(f){x=f;day=d}}if(!x)return;
 const card=[...el.querySelectorAll('[data-cn]')].find(c=>c.dataset.cn===id),row=el.querySelector('[data-lpanel]'),msg=row.querySelector('.lpm-logmsg');
 const pr=parseFloat(row.querySelector('[data-fp]').value),n=parseInt(row.querySelector('[data-fn]').value,10),ln=parseFloat(row.querySelector('[data-lml]').value)||+x.total;
 if(!(pr>0&&pr<100)){msg.textContent='Enter your fill price.';return}if(!(n>0)){msg.textContent='Enter how many contracts filled.';return}
 MODLOG.add('combined-net',{total_cost:(row.querySelector('[data-ftc]')||{}).value||null,ref:id,date:day,game:x.game,game_id:x.gid||null,strategy:'Combined Net',hypothesis:'Model total '+fx(x.model_total)+', lean '+sg(+x.lean,2),side:(x.side||(+x.lean>=0?'over':'under'))==='over'?'Over':'Under',line:ln,
  order:'fill',price:pr,contracts:n,fee:Math.round(LS.fee*100),model_total:+x.model_total,lean:+x.lean,kelly:LS.kelly,bankroll:modBank()}).then(r=>{
  {const ll=card.querySelector('[data-loglist]');if(ll)ll.innerHTML=logged('combined-net',id)}row.querySelector('[data-plist]').innerHTML=logged('combined-net',id);row.querySelectorAll('[data-fp],[data-fn],[data-ftc]').forEach(i=>i.value='');
  msg.textContent=r.saved?'Saved to Logs/mod/combined-net.json':'Saved in this browser. Connect your Logs folder (profile button) or use ↓ to download the file.'})}
// pregame cards for one date: the listed Mod Recommended Bets with that date, matched to that day's scoreboard by team code
// ESPN and Muse's list spell some teams differently (WAS/WSH, GS/GSW, NY/NYK ...): compare on one code
const TEAM_ALIAS={WAS:'WSH',GSW:'GS',NYK:'NY',SAS:'SA',NOP:'NO',UTAH:'UTA',PHO:'PHX',BRK:'BKN',CHO:'CHA'};
const tc=c=>{c=String(c||'').trim().toUpperCase();return TEAM_ALIAS[c]||c};
const gkey=(a,h)=>tc(a)+'@'+tc(h);
// each game's Kalshi total strikes (Wesley 2026-12-18): every total here shows and bets at the game's own strikes,
// even + .5 until Kalshi lists the game. Fetched for the slate every 5 minutes (js/core/kalshi.js totalLadders).
const LADDERS=new Map();let LAD_AT=0,LAD_BUSY=false;
function loadLadders(games){if(typeof KX==='undefined'||!KX.totalLadders||LAD_BUSY||Date.now()-LAD_AT<5*60e3)return;const G=(games||[]).filter(g=>g&&g.h&&g.a);if(!G.length)return;LAD_BUSY=true;
 KX.totalLadders('nba',G).then(m=>{let n=0;for(const g of G){const L=m.get(String(g.id));if(L){n++;LADDERS.set(String(g.id),L);LADDERS.set(gkey(g.a.abbr,g.h.abbr),L)}}LAD_AT=Date.now();if(n&&RERENDER)RERENDER()})
  .catch(()=>{LAD_AT=Date.now()}).finally(()=>{LAD_BUSY=false})}
const LD=x=>x==null||x===''?undefined:typeof x==='object'?(x.h&&x.a?LADDERS.get(String(x.id))||LADDERS.get(gkey(x.a.abbr,x.h.abbr)):undefined):LADDERS.get(String(x))||(/@/.test(x)?LADDERS.get(gkey(...String(x).split(/\s*@\s*/))):undefined);
// every qualifying game gets one card, built from the scoreboard (Strength of Teams priced combos).
// A bet on Muse's list for the same game and side keeps its id (so its saved line, prices and fills stay) but reads like the rest;
// listed bets with no scoreboard match (e.g. other strategies) are added the same way.
function preCards(day,games){const L0=(typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[],Q=quotes(),N=lines(),BD=bids();
 const listed=L0.filter(b=>String(b.date)===day),byGame=new Map();
 for(const b of listed){const[aw,hm]=String(b.game).split('@');byGame.set(gkey(aw,hm),b)}
 const out=[],used=new Set();
 for(const x of(games||[]).map(sotGame).filter(x=>x&&x.priced)){const k=gkey(x.g.a.abbr,x.g.h.abbr),L=byGame.get(k);
  if(L&&String(L.bet).toLowerCase()===String(x.priced.side).toLowerCase()){used.add(L);out.push(Object.assign({},L,{game:x.g.a.abbr+' @ '+x.g.h.abbr}))}else out.push(autoBet(x,day))}
 for(const b of listed)if(!used.has(b)&&!out.some(o=>gkey(...String(o.game).split('@'))===gkey(...String(b.game).split('@'))&&String(o.bet).toLowerCase()===String(b.bet).toLowerCase()))out.push(b);
 return out.map(b=>{
  const[aw,hm]=String(b.game).split('@').map(tc);
  const g=(games||[]).find(g=>tc(g.a.abbr)===aw&&tc(g.h.abbr)===hm);
  const q=Q[b.id]??'',ln=N[b.id]??'',bd=BD[b.id]??'',v=preVerdict(b,ln,q,bd);
  const when=g?GL.status(g):b.date,ph=isFinite(+b.line)?GL.strikeOf(+b.line,b.bet,LD(g||b.game)):(g&&g.o&&isFinite(+g.o.tot)?GL.strikeOf(+g.o.tot,b.bet,LD(g||b.game)):'224.5');
  return `<tr class="lpm-prow${SEL&&SEL.id===b.id?' is-sel':''}" data-b="${esc(b.id)}" data-sel="pre|${esc(b.id)}"${g?` data-gid="${esc(g.id)}"`:''}>
   <td class="gm"><b class="lpm-game">${gm(b.game)}</b><small>${esc(when)} · ${tipS(b.strategy)} · ${esc(b.reason)}</small></td>
   <td><b class="lpm-side">${esc(b.bet)}${ln!==''?' '+esc(ln):''}</b></td>
   <td class="in"><input type="number" inputmode="decimal" step="0.5" min="100" max="350" data-l="${esc(b.id)}" value="${esc(ln)}" placeholder="${esc(ph)}" aria-label="Robinhood line"></td>
   <td class="in sm"><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-q="${esc(b.id)}" value="${esc(q)}" placeholder="49" aria-label="Ask (cents)"></td>
   <td class="in sm"><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-bb="${esc(b.id)}" value="${esc(bd)}" placeholder="46" aria-label="Bid (cents)"></td>
   <td><b class="lpm-v ${v.cls}" data-v="${esc(b.id)}">${esc(v.label)}</b></td>
   <td class="sz" data-size="${esc(b.id)}">${preSize(b,ln,q,bd)}</td>
   <td class="lpm-calc">${preTiles(b,ln,q,bd)}</td></tr>`})}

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
  :`Checks at end of Q1 (7+), halftime (5+), end of Q3 (4+).${isFinite(tot)?` Pregame total <b>${GL.totTxt(tot,1,LD(g))}</b>.`:' No pregame total yet.'}`;
 return `<article class="lpm-card lpm-slate${fin?' is-fin':''}${take?' is-take':''}">
  ${open?`<button type="button" class="lp-gh lpm-gh" data-s="nba" data-id="${esc(g.id)}" aria-label="Open ${team(g.a)} at ${team(g.h)} in the lab">${head}<span class="lp-open">Open in lab ›</span></button>`:`<div class="lp-gh lpm-gh">${head}</div>`}
  ${sn.map(s=>snapRow(s,S,g)).join('')}${why?`<p class="lpm-why">${why}</p>`:''}</article>`}

// ---------- the board (Wesley 2026-12-17): every game on one compact row, all the numbers to skim and bet from ----------
// Reset line after quarter k = points banked + the close's pace for the quarters left + the reset-curve shift
// (model/intra-game/models/reset-curve.json). D's live rule: a live line 4+ (Q1) / 3+ (half, Q3) off it; Under when
// the line is above, Over when below. Only after Q3 is staked (1/8 Kelly on the price + 2.5 pts); Q1 and half are tracked.
const RSHIFT={afterQ1:-.5,halftime:-.75,afterQ3:-1.38},RGAP={afterQ1:4,halftime:3,afterQ3:3},RLAB={afterQ1:'Q1',halftime:'Half',afterQ3:'Q3'};
const scoreStr=(a,h)=>isFinite(a)&&isFinite(h)?`${a}–${h} <small>(${a+h})</small>`:'—';
function boardRow(g,x,store,d,S){const st=g.st||'pre',live=x?((x.lo&&x.lo.live)||{}):{},q=x&&x.qp,mine=(d===today()&&store.g[g.id])||{};
 const close=g.o&&isFinite(+g.o.tot)&&+g.o.tot>0?+g.o.tot:mine.afterQ1?mine.afterQ1.closing:NaN,lt=+live.tot;
 const r=(x&&x.r)||{},as=isFinite(r.as)?r.as:+g.a.score,hs=isFinite(r.hs)?r.hs:+g.h.score,per=+r.period||+g.per||0;
 // banked points after each quarter: the live box score, else the score saved at that break
 const bank=ORDER.map((k,i)=>{if(q&&q.teams&&per>i+1||q&&q.teams&&per===i+1&&(r.half||r.endPer)){const n=i+1;return q.teams.a.ls.slice(0,n).reduce((t,v)=>t+(v||0),0)+q.teams.h.ls.slice(0,n).reduce((t,v)=>t+(v||0),0)}
  const s=mine[k];if(s&&s.score){const[a,h]=String(s.score).split('-').map(Number);if(isFinite(a)&&isFinite(h))return a+h}return NaN});
 const reset=ORDER.map((k,i)=>isFinite(bank[i])&&isFinite(close)?bank[i]+close*(3-i)/4+RSHIFT[k]:NaN);
 let call=null;
 const cells=ORDER.map((k,i)=>{if(!isFinite(reset[i]))return'<td class="n mute">—</td>';const s=mine[k],ln=s?+s.live:NaN,gap=ln-reset[i],hit=isFinite(gap)&&Math.abs(gap)>=RGAP[k];
  if(hit){const side=gap>0?'Under':'Over',price=s&&isFinite(s.price)?(side===s.side?s.price:NaN):NaN;call={k,side,ln,gap,price,staked:k==='afterQ3'}}
  return`<td class="n${hit?' hit':''}"><b>${fx(reset[i])}</b>${isFinite(ln)?`<small>line ${GL.totTxt(ln,1,LD(g))} · <i class="${hit?'g':''}">${sg(gap)}</i></small>`:''}</td>`}).join('');
 const lastI=[2,1,0].find(i=>isFinite(reset[i])),gapNow=isFinite(lt)&&lastI!=null?lt-reset[lastI]:NaN;
 const fair=(()=>{for(const k of[...ORDER].reverse())if(mine[k]&&isFinite(mine[k].fair))return mine[k].fair;return NaN})();
 // pregame calls: B (Strength of Teams, priced combos), A (Line Move), Combined Net
 const pre=[],gk=gkey(g.a.abbr,g.h.abbr),s=sotGame(g);
 if(s&&s.priced){const K=isFinite(s.line)?GL.strikeOf(s.line,s.priced.side,LD(g)):NaN,bb={line:s.line,bet:s.priced.side,truePct:+s.priced.truePct,takeMax:+s.priced.takeMax,breakevenMax:+s.priced.breakevenMax},A=atLine(bb,K),p=Math.min(A.truePct,atLine(Object.assign({},bb,{truePct:53.1}),K).truePct)/100,cap=Math.floor(A.takeMax),z=size(p,cap/100,S);pre.push(`<span class="lpb-c b" title="${esc(s.priced.label)}${isFinite(K)&&K!==s.line?` · DraftKings ${fx(s.line)}, moved to the ${fx(K)} strike (win chance and cap moved with it)`:''}">B ${esc(s.priced.side)}${isFinite(K)?' '+fx(K):''} <small>≤${cap}¢${z.n?` · ${z.n} ct`:''}</small></span>`)}
 const LM=lineMove(),lm=LM&&(LM.games||[]).find(y=>ptDay(y.kickoff)===d&&gkey(...String(y.game).split(/\s*@\s*/))===gk);
 if(lm&&lm.bet){const dir=lm.direction==='over'?'Over':'Under';pre.push(`<span class="lpb-c a" title="Predicted move ${sg(+lm.predicted_move,2)} from the opener">A ${dir} ${fx(GL.strikeOf(lm.now_total,dir,LD(g)))} <small>${sg(+lm.predicted_move,1)}</small></span>`)}
 const CN=combinedNet(),cn=CN&&(CN.games||[]).find(y=>ptDay(y.kickoff)===d&&gkey(...String(y.game).split(/\s*@\s*/))===gk);
 if(cn&&cn.bet)pre.push(`<span class="lpb-c cn" title="Combined Net: not an analyst (52.4%)">CN ${(cn.side||(+cn.lean>=0?'over':'under'))==='over'?'Over':'Under'} ${fx(GL.strikeOf(cn.total,cn.side||(+cn.lean>=0?'over':'under'),LD(g)))} <small>${sg(+cn.lean,1)}</small></span>`);
 let callH='<span class="mute">—</span>';
 if(call){const z=call.staked&&isFinite(call.price)?size(call.price+(isFinite(S.fee)?S.fee:.02)+.025,call.price,Object.assign({},S,{kelly:.125})):null;
  callH=`<span class="lpb-call${call.staked?' on':''}"><b>${call.side} ${fx(call.ln)}</b><small>D · ${RLAB[call.k]} · ${sg(call.gap)} · ${call.staked?(z&&z.n?`${z.n} ct at ${Math.round(call.price*100)}¢ = ${money(z.usd)}`:isFinite(call.price)?'no size at this price':'enter price'):'track $0'}</small></span>`}
 const stat=st==='pre'?(g.t?new Date(g.t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'})+' PT':esc(GL.status(g))):st==='post'?'Final':(r.half?'Half':esc(GL.status(g)));
 return`<tr class="${st}${call&&call.staked?' take':''}"><td class="gm"><b>${esc(g.a.abbr)}${cmk(g.a)} @ ${esc(g.h.abbr)}${cmk(g.h)}</b><small class="${st==='in'?'lv':''}">${stat}</small></td>
  <td class="n">${st==='pre'?'—':scoreStr(as,hs)}</td><td class="n">${GL.totTxt(close,1,LD(g))}</td><td class="n">${isFinite(lt)?`<b>${GL.totTxt(lt,1,LD(g))}</b>`:'—'}</td>${cells}
  <td class="n">${isFinite(gapNow)?`<b class="${Math.abs(gapNow)>=3?'g':''}">${sg(gapNow)}</b>`:'—'}</td><td class="n">${fx(fair)}</td>
  <td class="pre">${pre.join('')||'<span class="mute">—</span>'}</td><td>${callH}</td></tr>`}
function board(d,all,games,S,store){const list=dayGames(d,games);if(list===null)return'<p class="lpm-empty">Loading the NBA schedule…</p>';
 const X=new Map((d===today()?all:[]).filter(x=>x.sp==='nba').map(x=>[String(x.g.id),x]));
 const G=[...(list||[])];for(const[id,x]of X)if(!G.some(g=>String(g.id)===id))G.push(x.g);
 if(!G.length)return'<p class="lpm-empty">No NBA games on this date.</p>';
 const rank=g=>({in:0,pre:1,post:2})[g.st||'pre']??1;G.sort((a,b)=>rank(a)-rank(b)||String(a.t||'').localeCompare(String(b.t||'')));
 return`<div class="lpb"><table><thead><tr><th>Game</th><th>Score</th><th>Close</th><th>Live</th><th title="Reset line after Q1: banked + close's pace left">Q1 reset</th><th>Half reset</th><th>Q3 reset</th><th title="Live line minus the latest reset line">Gap now</th><th title="Quarter Pace fair total at the last break">Fair</th><th>Pregame (A · B · CN)</th><th>Live call (D)</th></tr></thead>
  <tbody>${G.map(g=>boardRow(g,X.get(String(g.id)),store,d,S)).join('')}</tbody></table>
  <p class="lpm-why">Reset = points banked + the close's pace for the quarters left. Under each reset: the live line at that break and its gap. D calls at 4+ after Q1, 3+ at half and after Q3; only after Q3 is staked (⅛ Kelly), the rest are tracked at $0. B shows the take cap, A the predicted move from the opener.</p></div>`}

function daySection(d,all,games,S,store){const list=dayGames(d,games),isT=d===today();
 const live=isT?all.filter(x=>x.sp==='nba').map(x=>qpGame(x,S,store)):[];
 const liveIds=new Set(live.map(o=>String(o.x.g.id)));
 live.sort((a,b)=>(b.snaps.some(s=>s.take)-a.snaps.some(s=>s.take))||(b.atBreak-a.atBreak)||(b.per-a.per));
 const rest=(list||[]).filter(g=>!liveIds.has(String(g.id))).sort((a,b)=>((a.st==='post')-(b.st==='post'))||String(a.t||'').localeCompare(String(b.t||'')));
 const pre=preCards(d,list||[]),n=live.length+rest.length;
 const qp=list===null&&!live.length?'<p class="lpm-empty">Loading the NBA schedule…</p>'
  :n?`<div class="lpm-grid">${live.map(o=>liveCard(o,S)).join('')}${rest.map(g=>slateCard(g,d,store,S)).join('')}</div>`:'<p class="lpm-empty">No NBA games on this date.</p>';
 return{takes:live.reduce((t,o)=>t+o.snaps.filter(s=>s.take).length,0),pre:pre.length,games:n,live:live.length,
  html:`<div class="lpm-day" data-day="${esc(d)}" id="lpm-${esc(d)}">
  <h3 class="lpm-dh"><span>${esc(dayName(d))}</span><small>${esc(longDay(d))}</small><i>${n} game${n===1?'':'s'}${live.length?` · ${live.length} live`:''}</i></h3>
  <h4 class="lpm-sec" id="lpm-${esc(d)}-board">Board <small>every game on one row · score, resets, gap, calls</small></h4>
  ${board(d,all,games,S,store)}
  <details class="lpm-more"${OPEN.has(d)?' open':''} data-more="${esc(d)}"><summary>Cards, line entry and logging</summary>
  <h4 class="lpm-sec" id="lpm-${esc(d)}-pre">Pregame · ${tipS('Strength of Teams')} &amp; ${tipS('Unidirectional Total')} <small>enter the Robinhood line and the current ask and bid</small></h4>
  ${!RANKS&&SOT()?`<p class="lpm-empty lpm-wait">${RANK_ERR?'NBA standings didn’t load, retrying':'Loading NBA standings'}… the Strength of Teams cards for every qualifying game appear as soon as they arrive.</p>`:''}
  ${pre.length?`<div class="lpb lpm-ptab"><table><thead><tr><th>Game</th><th>Bet</th><th>RH line</th><th>Ask ¢</th><th>Bid ¢</th><th>Action</th><th>Size</th><th>Numbers</th></tr></thead><tbody>${pre.join('')}</tbody></table></div>`:'<p class="lpm-empty">No Mod pregame bets for this date.</p>'}
  <h4 class="lpm-sec" id="lpm-${esc(d)}-lm">${tipS('Line Move')} <small>predicted move of the total from the opener before tipoff</small></h4>
  ${lmSection(d)}
  <h4 class="lpm-sec" id="lpm-${esc(d)}-cn">${tipS('Combined Net')} <small>one neural net over every hypothesis factor plus Strength of Teams; bet when the model total is 2+ pts off the line</small></h4>
  ${cnSection(d)}
  <h4 class="lpm-sec" id="lpm-${esc(d)}-dir">Direction · every game <small>Strength of Teams lean by tier combo, for the straddle and inside methods</small></h4>
  ${dirTable(d,list||[])||'<p class="lpm-empty">No NBA games on this date.</p>'}
  <h4 class="lpm-sec" id="lpm-${esc(d)}-qp">${tipS('Quarter Pace')} <small>every NBA game, checked at end of Q1 (7+ pts), halftime (5+) and end of Q3 (4+)</small></h4>
  ${qp}
  </details>
  </div>`}}
const OPEN=new Set(); // days whose "Cards" fold is open (kept across re-renders)

// ---- log-fill panel (bottom of the left menu) ----
// SEL = the card picked with its "Log fill" button: {k:'pre'|'lm'|'cn', id}
let SEL=null;
function selInfo(el){if(!SEL)return null;const{k,id}=SEL;
 if(k==='pre'){const b=allBets().find(b=>b.id===id);if(!b)return null;const card=el&&[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);
  const ln=card?card.querySelector('input[data-l]').value:(lines()[id]??''),q=card?card.querySelector('input[data-q]').value:(quotes()[id]??''),bd=card?card.querySelector('input[data-bb]').value:(bids()[id]??''),f=preFill(b,ln,q,bd);
  return{k,id,game:b.game,strat:b.strategy,side:b.bet,line:ln||(isFinite(+b.line)?GL.strikeOf(+b.line,b.bet,LD(b.game)):''),pr:isFinite(f.pr)?f.pr:'',n:f.n||'',slug:MODLOG.slugOf(b.strategy),btn:'data-prelog'}}
 const REG=k==='lm'?LMREG:CNREG,idf=k==='lm'?lmId:cnId;for(const[d,L]of Object.entries(REG)){const x=L.find(y=>idf(y,d)===id);if(!x)continue;
  return k==='lm'?{k,id,game:x.game,strat:'Line Move',side:x.direction==='over'?'Over':'Under',line:x.now_total,pr:'',n:'',slug:'line-move',btn:'data-lmlog'}
   :{k,id,game:x.game,strat:'Combined Net',side:(x.side||(+x.lean>=0?'over':'under'))==='over'?'Over':'Under',line:x.total,pr:'',n:'',slug:'combined-net',btn:'data-cnlog'}}
 return null}
function panelHtml(el){const P=selInfo(el);
 if(!P)return`<div class="lpm-lpanel" data-lpanel><span class="lpm-logt">Log a fill</span><p class="lpm-lpe">Click a pick (a row or a Line Move / Combined Net card) to log a fill here.</p></div>`;
 return`<div class="lpm-lpanel is-on" data-lpanel><span class="lpm-logt">Log a fill</span>
  <b class="lpm-lpg">${gm(P.game)} · ${esc(P.side)}</b><small class="lpm-lps">${esc(P.strat)}</small>
  <div class="lpm-lpf"><label><small>Line</small><input type="number" inputmode="decimal" step="0.5" data-lml value="${esc(P.line)}"></label>
  <label><small>Fill ¢</small><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-fp value="${esc(P.pr)}"></label>
  <label><small>Contracts</small><input type="number" inputmode="numeric" step="1" min="1" data-fn value="${esc(P.n)}"></label></div>
  <label class="lpm-lpc"><small>Total cost $ <i>optional · what Robinhood charged</i></small><input type="number" inputmode="decimal" step="0.01" min="0" data-ftc placeholder="price + 2¢ fee"></label>
  <div class="lpm-lpb"><button type="button" class="btn sm lpm-logbtn" ${P.btn}="${esc(P.id)}">Log fill</button><button type="button" class="lpm-x" data-pick="" aria-label="Close">×</button></div>
  <span class="lpm-logmsg" role="status"></span><div data-plist>${logged(P.slug,P.id)}</div></div>`}
function pick(el,v){SEL=v?{k:v.split('|')[0],id:v.slice(v.indexOf('|')+1)}:null;
 const old=el.querySelector('[data-lpanel]');if(old)old.outerHTML=panelHtml(el);
 el.querySelectorAll('.is-sel').forEach(c=>c.classList.remove('is-sel'));
 if(SEL){const c=[...el.querySelectorAll('[data-b],[data-lm],[data-cn]')].find(c=>(c.dataset.b||c.dataset.lm||c.dataset.cn)===SEL.id);if(c)c.classList.add('is-sel');
  const f=el.querySelector('[data-lpanel] [data-fp]');if(f)try{f.focus({preventScroll:true})}catch(e){}}}
let PULLED=false;
// one running P&L chart per Mod strategy (settled bets in the order they settled), like Profile's Running P&L
function pnlPts(L){const D=L.filter(e=>e.result&&isFinite(e.pnl)&&e.pnl!==null).sort((x,y)=>String(x.settled_at||x.logged_at).localeCompare(String(y.settled_at||y.logged_at)));
 let c=0;return[0,...D.map(e=>c=Math.round((c+e.pnl)*100)/100)]}
function pnlSvg(P){const W=300,H=84,px=4,py=8;if(P.length<2)return`<svg class="lpm-pc" viewBox="0 0 ${W} ${H}" role="img" aria-label="No settled bets yet"><line x1="${px}" x2="${W-px}" y1="${H/2}" y2="${H/2}" class="z"/><text x="${W/2}" y="${H/2-8}" text-anchor="middle">No settled bets yet</text></svg>`;
 const lo=Math.min(0,...P),hi=Math.max(0,...P),sp=hi-lo||1,X=i=>px+i*(W-2*px)/(P.length-1),Y=v=>py+(hi-v)*(H-2*py)/sp,
  d=P.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''),last=P[P.length-1],k=last>=0?'up':'dn';
 return`<svg class="lpm-pc ${k}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Running P&L ${last>=0?'+':'−'}${money(Math.abs(last))} over ${P.length-1} settled bets">
  <line x1="${px}" x2="${W-px}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="z"/><path d="${d}L${X(P.length-1).toFixed(1)} ${Y(0).toFixed(1)}L${px} ${Y(0).toFixed(1)}Z" class="a"/><path d="${d}" class="l"/>
  ${P.map((v,i)=>i?`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.6"><title>Bet ${i}: ${v>=0?'+':'−'}${money(Math.abs(v))}</title></circle>`:'').join('')}</svg>`}
function logStrip(){if(!hasLog())return'';
 return `<div class="lpm-logs" id="lpm-pnl"><span class="lpm-logt">Strategy logs · running P&amp;L</span><div class="lpm-pgrid">${Object.entries(MODLOG.STRATS).map(([slug,st])=>{const L=MODLOG.list(slug),m=MODLOG.summary(L),P=pnlPts(L),pr=P[P.length-1],roi=m.staked&&m.wins+m.losses?pr/L.filter(e=>e.result).reduce((t,e)=>t+e.cost,0):null;
  return `<div class="lpm-pcard"><div class="lpm-pch"><b>${tipS(st.name)}</b><span class="lpm-pv ${pr>0?'up':pr<0?'dn':''}">${pr>=0?'+':'−'}${money(Math.abs(pr))}</span><button type="button" class="lpm-dl" data-logdl="${esc(slug)}" title="Download ${esc(slug)}.json for Logs/mod/">↓</button></div>
   ${pnlSvg(P)}<i>${m.wins}–${m.losses}${m.pushes?'–'+m.pushes:''}${m.open?` · ${m.open} open`:''} · ${money(m.staked)} in${roi!==null?` · ROI ${roi>=0?'+':'−'}${Math.abs(roi*100).toFixed(1)}%`:''}</i></div>`}).join('')}</div></div>`}
function render(all,games,S){LS=S||LS;const store=snaps(),d=curDay();
 if(d===today())loadLadders(games&&games.nba);
 if(hasLog()){if(!PULLED){PULLED=true;MODLOG.pull().then(ok=>{if(ok&&RERENDER)RERENDER()}).catch(()=>{})}
  if(MODLOG.settleTotals([...(games.nba||[]),...Object.values(DAYS).flat()])&&RERENDER)setTimeout(RERENDER,0)}
 // one day only (Wesley 2026-12-18: no Tomorrow section; the date arrows reach other days)
 const A=daySection(d,all,games,S,store);saveSnaps(store);
 const takes=A.takes,pre=A.pre,t=today();
 return `<section class="lp-mod" aria-labelledby="lpmT">
  <div class="lpm-head"><span class="lpm-badge"><span class="lpm-bstar" aria-hidden="true">★</span>MOD</span><div class="lpm-ht"><h2 id="lpmT">Mod picks</h2></div>
   <div class="lpm-counts"><span><b>${takes}</b><small>live take${takes===1?'':'s'}</small></span><span><b>${pre}</b><small>pregame</small></span></div></div>
  <nav class="lpm-dates" aria-label="Mod picks date">
   <button type="button" class="lpm-dbtn" data-mod-day="-1" aria-label="Previous day">‹</button>
   <input type="date" class="lpm-dpick" data-mod-date value="${esc(d)}" aria-label="Pick a date">
   <span class="lpm-dlab">${esc(dayName(d))}</span>
   <button type="button" class="lpm-dbtn" data-mod-day="1" aria-label="Next day">›</button>
   <button type="button" class="btn sm lpm-today" data-mod-day="0"${d===t?' disabled':''}>Today</button>
  </nav>
  <div class="lpm-body">
  <nav class="lpm-nav" aria-label="Mod picks sections">${hasLog()?'<a href="#lpm-pnl" data-jump="lpm-pnl">Strategy P&amp;L</a>':''}${[d].map(x=>`<b>${esc(dayName(x))}</b>${[['board','Board'],['pre','Pregame'],['lm','Line Move'],['cn','Combined Net'],['dir','Direction'],['qp','Quarter Pace']].map(([k,t])=>`<a href="#lpm-${esc(x)}-${k}" data-jump="lpm-${esc(x)}-${k}"${BRIEF[t]?` data-tip="${esc(BRIEF[t])}"`:''}>${t}</a>`).join('')}`).join('')}${hasLog()?panelHtml(null):''}</nav>
  <div class="lpm-col">
  ${logStrip()}
  ${A.html}
  <p class="lpm-foot"><a href="test-model-mod-recommended.html">Mod Recommended Bets ›</a><a href="test-model-quarter-pace.html">Quarter Pace calculator ›</a><a href="strategies.html">Strategies ›</a></p>
  </div></div>
 </section>`}
// typing a line or price updates that card in place (no re-render, so the box keeps focus). rerender: Live Picks' render()
function tipOn(t){if(typeof document==='undefined')return;let d=document.getElementById('lpmTip');if(!d){d=document.createElement('div');d.id='lpmTip';d.className='lpm-tipbox';d.setAttribute('role','tooltip');document.body.appendChild(d)}
 d.textContent=t.dataset.tip;d.classList.add('on');const r=t.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight,vw=document.documentElement.clientWidth;
 let x=t.closest('.lpm-nav')?r.right+10:r.left,y=t.closest('.lpm-nav')?r.top-4:r.bottom+8;x=Math.max(8,Math.min(x,vw-w-8));if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);d.style.left=x+'px';d.style.top=y+'px'}
function tipOff(){const d=typeof document!=='undefined'&&document.getElementById('lpmTip');if(d)d.classList.remove('on')}
function bind(el,rerender){RERENDER=rerender||null;if(RANK_DIRTY&&RERENDER){RANK_DIRTY=false;setTimeout(RERENDER,0)}
 el.addEventListener('focusout',()=>setTimeout(()=>{if(SKIPPED&&RERENDER&&!typing(el)){SKIPPED=false;RERENDER()}},0));
 el.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(t)tipOn(t)});el.addEventListener('mouseout',e=>{const t=e.target.closest('[data-tip]');if(t&&!t.contains(e.relatedTarget))tipOff()});
 el.addEventListener('focusin',e=>{const t=e.target.closest('[data-tip]');if(t)tipOn(t)});el.addEventListener('focusout',tipOff);el.addEventListener('scroll',tipOff,{passive:true});
 el.addEventListener('click',e=>{if(e.target.closest('[data-back-suggested]')){const b=document.querySelector('#lpShow [data-v="picks"]');if(b)b.click();return}
  const j=e.target.closest('[data-jump]');if(j){e.preventDefault();const t=document.getElementById(j.dataset.jump),m=t&&t.closest('details.lpm-more');if(m&&!m.open){m.open=true;OPEN.add(m.dataset.more)}if(t)t.scrollIntoView({behavior:'smooth',block:'start'});return}
  const n=e.target.closest('[data-mod-day]');if(n){const k=+n.dataset.modDay;setDay(k===0?today():shift(curDay(),k));return}
  if(!hasLog())return;
  const dl=e.target.closest('[data-logdl]');if(dl){MODLOG.download(dl.dataset.logdl);return}
  const un=e.target.closest('[data-unlog]');if(un){const[slug,id]=un.dataset.unlog.split('|');if(confirmRemove())MODLOG.remove(slug,id).finally(()=>RERENDER&&RERENDER());return}
  const pk=e.target.closest('[data-pick]');if(pk){pick(el,pk.dataset.pick);return}
  const sc=e.target.closest('[data-sel]');if(sc&&!e.target.closest('input,button,a,select,textarea,[data-tip]')){pick(el,SEL&&SEL.id===sc.dataset.sel.slice(sc.dataset.sel.indexOf('|')+1)?'':sc.dataset.sel);return}
  const pl=e.target.closest('[data-prelog]');if(pl){logPre(el,pl.dataset.prelog);return}
  const lm=e.target.closest('[data-lmlog]');if(lm){logLM(el,lm.dataset.lmlog);return}
  const cn=e.target.closest('[data-cnlog]');if(cn){logCN(el,cn.dataset.cnlog);return}
  const ql=e.target.closest('[data-qplog]');if(ql){logQP(ql)}});
 el.addEventListener('toggle',e=>{const m=e.target;if(m&&m.matches&&m.matches('details.lpm-more')){if(m.open)OPEN.add(m.dataset.more);else OPEN.delete(m.dataset.more)}},true);
 el.addEventListener('change',e=>{const i=e.target.closest('input[data-mod-date]');if(i&&/^\d{4}-\d{2}-\d{2}$/.test(i.value))setDay(i.value)});
 el.addEventListener('input',e=>{const i=e.target.closest('input[data-q],input[data-l],input[data-bb]');if(!i)return;
 const id=i.dataset.q||i.dataset.l||i.dataset.bb;if(i.dataset.q)saveQuote(id,i.value);else if(i.dataset.bb)saveBid(id,i.value);else saveLine(id,i.value);
 const b=allBets().find(b=>b.id===id);if(!b)return;
 const card=[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);if(!card)return;
 const ln=card.querySelector('input[data-l]').value,q=card.querySelector('input[data-q]').value,bd=card.querySelector('input[data-bb]').value,v=preVerdict(b,ln,q,bd);
 card.querySelector('.lpm-calc').innerHTML=preTiles(b,ln,q,bd);const side=card.querySelector('.lpm-side');if(side)side.textContent=b.bet+(String(ln).trim()!==''?' '+ln:'');
 const pl=card.querySelector('[data-plan]');if(pl)pl.textContent=planTxt(b,ln,q,bd);
 const sz=card.querySelector('[data-size]');if(sz)sz.innerHTML=preSize(b,ln,q,bd);
 const o=card.querySelector('[data-v]');if(o){o.textContent=v.label;o.className='lpm-v '+v.cls}
 if(SEL&&SEL.k==='pre'&&SEL.id===id){const P=el.querySelector('[data-lpanel]');if(P){const f=preFill(b,ln,q,bd);P.querySelector('[data-lml]').value=ln;P.querySelector('[data-fp]').value=isFinite(f.pr)?f.pr:'';P.querySelector('[data-fn]').value=f.n||''}}})}
const confirmRemove=()=>{try{return window.confirm('Remove this fill from the strategy log?')}catch(e){return true}};
function logPre(el,id){const b=allBets().find(b=>b.id===id);
 const card=[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);if(!b||!card)return;
 const row=el.querySelector('[data-lpanel]'),pl=row.querySelector('[data-lml]'),q=card.querySelector('input[data-q]').value,bd=card.querySelector('input[data-bb]').value;
 const ln=pl&&pl.value.trim()?pl.value:card.querySelector('input[data-l]').value,msg=row.querySelector('.lpm-logmsg'),f=preFill(b,ln,q,bd);
 const pr=parseFloat(row.querySelector('[data-fp]').value)||f.pr,A=String(ln).trim()?atLine(b,ln):null;
 if(!A){msg.textContent='Enter the Robinhood line first.';return}if(!(pr>0&&pr<100)){msg.textContent='Enter your fill price.';return}
 const z=size(realP(b,ln),pr/100),n=parseInt(row.querySelector('[data-fn]').value,10)||z.n;if(!(n>0)){msg.textContent='Enter how many contracts filled.';return}
 const ask=parseFloat(qv(q)),slug=MODLOG.slugOf(b.strategy);
 MODLOG.add(slug,{total_cost:(row.querySelector('[data-ftc]')||{}).value||null,ref:b.id,date:b.date,game:b.game,game_id:card.dataset.gid||null,strategy:b.strategy,hypothesis:b.reason,side:b.bet,line:parseFloat(ln),
  order:isFinite(ask)&&pr>=ask?'take ask':'limit',price:pr,contracts:n,fee:Math.round(LS.fee*100),ask:isFinite(ask)?ask:null,bid:parseFloat(qv(bd))||null,
  true_pct:A.truePct,take_max:A.takeMax,breakeven_max:A.breakevenMax,edge_cents:Math.round((A.breakevenMax-pr)*10)/10,
  kelly:LS.kelly,bankroll:LS.bank,suggested_contracts:z.n||0}).then(r=>{
  {const ll=card.querySelector('[data-loglist]');if(ll)ll.innerHTML=logged(slug,b.id)}row.querySelector('[data-plist]').innerHTML=logged(slug,b.id);row.querySelectorAll('[data-fp],[data-fn],[data-ftc]').forEach(i=>i.value='');
  msg.textContent=r.saved?`Saved to Logs/mod/${slug}.json`:'Saved in this browser. Connect your Logs folder (profile button) or use ↓ to download the file.';
  if(RERENDER)setTimeout(RERENDER,1500)})}
function logQP(btn){const x=QPREG[btn.dataset.qplog];if(!x)return;const{s,g}=x,z=size(s.mp,s.price);if(!z.n)return;btn.disabled=true;
 MODLOG.add('quarter-pace',{ref:btn.dataset.qplog,date:today(),game:(g.a.abbr||GL.name(g.a,'nba'))+' @ '+(g.h.abbr||GL.name(g.h,'nba')),game_id:g.id,strategy:'Quarter Pace',hypothesis:STAGE[s.stage]+' check',
  stage:s.stage,side:s.side,line:s.live,order:'take ask',price:Math.round(s.price*1000)/10,contracts:z.n,fee:Math.round(LS.fee*100),model_pct:Math.round(s.mp*1000)/10,
  fair_total:s.fair,closing_total:s.closing,edge_pts:Math.round(s.edge*10)/10,kelly:LS.kelly,bankroll:modBank()}).finally(()=>RERENDER&&RERENDER())}
// re-rendering every 20 s would wipe a price being typed: skip while a price box has focus
let SKIPPED=false;
const typing=el=>SKIPPED=!!(el&&el.contains(document.activeElement)&&document.activeElement.matches('input[data-q],input[data-l],input[data-bb],input[data-mod-date],input[data-fp],input[data-fn],input[data-lml],input[data-ftc]'));
return{isMod,render,bind,judge,typing,atLine,preVerdict,setDay,curDay,size,tierMap,setRanks,sotGame,TH,pnlPts,gkey,lmFactors,_ranks:()=>RANKS,rankInfo:()=>RANK_INFO,parseStandings,tierMap}})();
if(typeof module!=='undefined')module.exports={MODP};
