// Sports Algo: Mod picks on Live Picks (mod tier only, Wesley 2026-12-16).
// A third view next to "Suggested lines" and "Every line" that shows only the Mod strategies' bets:
//   Live: Quarter Pace (js/core/quarter-pace.js) on every live NBA game, checked at the end of Q1, halftime and end of Q3.
//         A break snapshot is kept for the rest of the day so a signal stays on screen after play resumes.
//   Pregame: the listed Mod Recommended Bets (wesley-tests/mod-recommended-bets/model.js), today and later.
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
function snapRow(s,S){return `<div class="lpm-snap${s.take?' is-take':''}">
 <span class="lpm-st">${esc(STAGE[s.stage])}<small>${esc(s.score)}</small></span>
 <span class="lpm-bet"><b>${esc(s.side)} ${fx(s.live)}</b><small>fair ${fx(s.fair)} · close ${fx(s.closing)}</small></span>
 <span><small>Edge</small><b class="${Math.abs(s.edge)>=s.th?'pos':''}">${sg(s.edge)} pts</b><i>needs ${s.th}</i></span>
 <span><small>Model</small><b>${pc(s.mp)}</b></span>
 <span><small>Price</small><b>${pc(s.price)}</b>${S.fee>0&&isFinite(s.price)?`<i>${pc(s.cost)} w/ fee</i>`:''}</span>
 <span class="lpm-v ${s.cls}">${esc(s.v)}</span></div>`}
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
  ${o.snaps.map(s=>snapRow(s,S)).join('')}
  ${why?`<p class="lpm-why">${why}</p>`:''}
 </article>`}

// pregame: the listed Mod Recommended Bets, today and later, matched to the NBA scoreboard by team code.
// You type the total line you're actually being offered and the Robinhood price; the verdict needs both.
// If the bet carries the line its True % was worked out at (b.line in model.js), True % is moved to your line
// along a normal curve with the Strength of Teams total SD (18.09 pts, wesley-tests/strength-of-teams), and the
// take/breakeven caps move with it (same cents below True % as listed). Without b.line, True % stays as listed.
const LK='sa-mod-lines',SD_TOTAL=18.09;
function lines(){try{return JSON.parse(localStorage.getItem(LK)||'{}')||{}}catch(e){return{}}}
function saveLine(id,v){const q=lines();if(String(v).trim()==='')delete q[id];else q[id]=v;try{localStorage.setItem(LK,JSON.stringify(q))}catch(e){}}
const ncdf=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const ninv=p=>{let lo=-8,hi=8;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(ncdf(m)<p)lo=m;else hi=m}return(lo+hi)/2};
function atLine(b,line){const L=parseFloat(line),R=+b.line,p0=+b.truePct/100;
 if(!isFinite(L)||!isFinite(R)||!(p0>0&&p0<1))return{truePct:+b.truePct,takeMax:+b.takeMax,breakevenMax:+b.breakevenMax,moved:false};
 const under=/under/i.test(b.bet),z=ninv(p0)+(under?1:-1)*(L-R)/(b.sd||SD_TOTAL),t=ncdf(z)*100,r=v=>Math.round(v*10)/10;
 return{truePct:r(t),takeMax:r(t-(+b.truePct-+b.takeMax)),breakevenMax:r(t-(+b.truePct-+b.breakevenMax)),moved:L!==R}}
function preVerdict(b,line,q){if(String(line??'').trim()==='')return{label:'ENTER LINE',cls:'flat'};
 const A=atLine(b,line);return ModRecommendedBets.verdict(Object.assign({},b,A,{quoted:qv(q)}))}
function preTiles(b,line,q){const A=atLine(b,line),p=ModRecommendedBets.limitPlan(Object.assign({},b,A,{quoted:qv(q)}));
 const fmt=x=>x==null||!isFinite(x)?'—':(x>=0?'+':'−')+Math.abs(x).toFixed(1)+'¢';
 return `<span><small>True %${A.moved?' at your line':''}</small><b>${fx(A.truePct)}%</b></span>
    <span><small>Paper take ≤</small><b>${fx(A.takeMax)}¢</b></span>
    <span><small>Breakeven ≤</small><b>${fx(A.breakevenMax)}¢</b></span>
    <span><small>Limit bid</small><b>${p.bid}¢</b></span>
    <span><small>Edge bid / ask</small><b>${fmt(p.edgeBid)} / ${fmt(p.edgeAsk)}</b></span>`}
function preCards(games){const L=(typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[],d=today(),Q=quotes(),N=lines();
 return L.filter(b=>String(b.date)>=d).sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(b=>{
  const[aw,hm]=String(b.game).split('@').map(s=>s.trim().toUpperCase());
  const g=(games.nba||[]).find(g=>(g.a.abbr||'').toUpperCase()===aw&&(g.h.abbr||'').toUpperCase()===hm);
  const q=Q[b.id]??'',ln=N[b.id]??'',v=preVerdict(b,ln,q);
  const when=g?GL.status(g):b.date===d?'Today':b.date,ph=isFinite(+b.line)?b.line:(g&&g.o&&isFinite(+g.o.tot)?g.o.tot:'224.5');
  return `<article class="lpm-card lpm-pre" data-b="${esc(b.id)}">
   <div class="lpm-ph"><div><b class="lpm-game">${esc(b.game)}</b><small>${esc(when)} · ${esc(b.strategy)} · ${esc(b.reason)}</small></div><b class="lpm-side">${esc(b.bet)}${ln!==''?' '+esc(ln):''}</b></div>
   <div class="lpm-tiles">
    <span class="lpm-calc" style="display:contents">${preTiles(b,ln,q)}</span>
    <label><small>${esc(b.bet)} line</small><input type="number" inputmode="decimal" step="0.5" min="100" max="350" data-l="${esc(b.id)}" value="${esc(ln)}" placeholder="${esc(ph)}"></label>
    <label><small>Robinhood ask ¢</small><input type="number" inputmode="decimal" step="0.5" min="1" max="99" data-q="${esc(b.id)}" value="${esc(q)}" placeholder="49"></label>
    <span><small>Action</small><b class="lpm-v ${v.cls}" data-v="${esc(b.id)}">${esc(v.label)}</b></span>
   </div><p class="lpm-why" data-plan="${esc(b.id)}">${esc(ModRecommendedBets.limitPlan(Object.assign({},b,atLine(b,ln),{quoted:qv(q)})).instruction)} Edge = breakeven − price.</p></article>`})}

function render(all,games,S){const store=snaps();
 const L=all.filter(x=>x.sp==='nba').map(x=>qpGame(x,S,store));saveSnaps(store);
 L.sort((a,b)=>(b.snaps.some(s=>s.take)-a.snaps.some(s=>s.take))||(b.atBreak-a.atBreak)||(b.per-a.per));
 const takes=L.reduce((n,o)=>n+o.snaps.filter(s=>s.take).length,0),pre=preCards(games);
 return `<section class="lp-mod" aria-labelledby="lpmT">
  <div class="lpm-head"><span class="lpm-badge">MOD</span><div class="lpm-ht"><h2 id="lpmT"><span class="lpm-star" aria-hidden="true">★</span>Mod picks</h2><p>Only the Mod strategies' bets, kept apart from the power score. Paper only: max price ${Math.round(S.maxP*100)}%, your ${Math.round(S.fee*100)}¢ fee included, ¼ Kelly.</p><button type="button" class="btn sm lpm-back" data-back-suggested>← Back to Suggested Lines</button></div>
   <div class="lpm-counts"><span><b>${takes}</b><small>live take${takes===1?'':'s'}</small></span><span><b>${pre.length}</b><small>pregame</small></span></div></div>
  <h3 class="lpm-sec">Live · Quarter Pace <small>NBA, checked at end of Q1 (7+ pts), halftime (5+) and end of Q3 (4+)</small></h3>
  ${L.length?`<div class="lpm-grid">${L.map(o=>liveCard(o,S)).join('')}</div>`:'<p class="lpm-empty">No NBA games are live right now.</p>'}
  <h3 class="lpm-sec">Pregame · Strength of Teams &amp; Unidirectional Total <small>enter the total line you're offered and the Robinhood price for a verdict</small></h3>
  ${pre.length?`<div class="lpm-grid">${pre.join('')}</div>`:'<p class="lpm-empty">No listed Mod pregame bets for today or later.</p>'}
  <p class="lpm-foot"><a href="test-model-mod-recommended.html">Mod Recommended Bets ›</a><a href="test-model-quarter-pace.html">Quarter Pace calculator ›</a><a href="strategies.html">Strategies ›</a></p>
 </section>`}
// typing a line or price updates that card in place (no re-render, so the box keeps focus)
function bind(el){el.addEventListener('click',e=>{if(e.target.closest('[data-back-suggested]')){const b=document.querySelector('#lpShow [data-v="picks"]');if(b)b.click()}});
 el.addEventListener('input',e=>{const i=e.target.closest('input[data-q],input[data-l]');if(!i)return;
 const id=i.dataset.q||i.dataset.l;if(i.dataset.q)saveQuote(id,i.value);else saveLine(id,i.value);
 const b=((typeof ModRecommendedBets!=='undefined'&&ModRecommendedBets.LISTED_BETS)||[]).find(b=>b.id===id);if(!b)return;
 const card=[...el.querySelectorAll('[data-b]')].find(c=>c.dataset.b===id);if(!card)return;
 const ln=card.querySelector('input[data-l]').value,q=card.querySelector('input[data-q]').value,v=preVerdict(b,ln,q);
 card.querySelector('.lpm-calc').innerHTML=preTiles(b,ln,q);const side=card.querySelector('.lpm-side');if(side)side.textContent=b.bet+(String(ln).trim()!==''?' '+ln:'');
 const pl=card.querySelector('[data-plan]');if(pl)pl.textContent=ModRecommendedBets.limitPlan(Object.assign({},b,atLine(b,ln),{quoted:qv(q)})).instruction+' Edge = breakeven − price.';
 const o=card.querySelector('[data-v]');if(o){o.textContent=v.label;o.className='lpm-v '+v.cls}})}
// re-rendering every 20 s would wipe a price being typed: skip while a price box has focus
const typing=el=>!!(el&&el.contains(document.activeElement)&&document.activeElement.matches('input[data-q],input[data-l]'));
return{isMod,render,bind,judge,typing,atLine,preVerdict,TH}})();
if(typeof module!=='undefined')module.exports={MODP};
