// Sports Algo: Live Picks. Every game on right now, run through the lab's model with its DraftKings live lines,
// and the lines the model suggests (or every line, with its power score), by league. Updates every 20 seconds.
{
const $=id=>document.getElementById(id);
const esc=GL.esc;

// ---------- header menu and theme (shared settings with the lab, localStorage 'lll') ----------
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=patch=>{const s=Object.assign(readS(),patch);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};
let ST=Object.assign({fmt:'prob',mode:'book',theme:'dark'},readS());
const SUN='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
const MOON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
function pressed(){
 document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===ST.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===ST.mode));
 const L=ST.theme==='light',b=$('themeBtn');b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('hsum').textContent=`${{prob:'Prob %',am:'American',dec:'Decimal'}[ST.fmt]||'Prob %'} · ${ST.mode==='yn'?'Yes / No':'Sportsbook'}`;
 $('hsum').title='Change the odds format or market style'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){ST=writeS({fmt:b.dataset.f});pressed();render()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){ST=writeS({mode:b.dataset.m});pressed();compute();render()}});
$('themeBtn').addEventListener('click',()=>{ST=writeS({theme:ST.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---------- state ----------
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb','mma'];
const V=(()=>{let v={};try{v=JSON.parse(localStorage.getItem('sa-picks-view')||'{}')||{}}catch(e){}return Object.assign({lg:'all',show:'picks',min:0},v)})();
const saveV=()=>{try{localStorage.setItem('sa-picks-view',JSON.stringify({lg:V.lg,show:V.show,min:V.min}))}catch(e){}};
// D.games: sp -> scoreboard games today; D.g: 'sp:id' -> {sp,g,r (feed),lo (odds),out (model)}
const D={games:{},err:{},g:new Map(),last:0,busy:false,first:true};
// stale-feed guards (SCAN.guard): a suggestion counts once it holds up across two updates
const GUARDS=new Map();
const S=()=>SCAN.settings(readS());
const key=(sp,id)=>sp+':'+id;
const nameOf=(t,sp)=>GL.name(t,sp);

// ---------- loading ----------
async function pool(jobs,n,fn){let i=0;await Promise.all(Array.from({length:Math.min(n,jobs.length)},async()=>{while(i<jobs.length)await fn(jobs[i++])}))}
async function load(){if(D.busy)return;D.busy=true;const day=GL.today();
 await Promise.all(ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,day,undefined,!D.first);D.games[sp]=r.games;D.err[sp]=r.src!=='live'}catch(e){D.games[sp]=D.games[sp]||[];D.err[sp]=true}}));
 D.first=false;
 // finished games settle their paper picks
 {const open=new Set(PB.load().filter(b=>!b.res).map(b=>b.sp+':'+b.gid));let n=0;for(const sp of ORDER)for(const g of D.games[sp]||[])if(g.st==='post'&&open.has(key(sp,g.id))&&g.a.score!=null&&g.h.score!=null)n+=PB.settleGame(sp,g.id,g.a.score,g.h.score,g.mma&&g.mma.x);if(n)paperSave()}
 const live=[];for(const sp of ORDER)for(const g of D.games[sp]||[])if(g.st==='in')live.push([sp,g]);
 // games that ended or haven't started drop off
 const want=new Set(live.map(([sp,g])=>key(sp,g.id)));for(const k of[...D.g.keys()])if(!want.has(k))D.g.delete(k);
 render();
 await pool(live,6,async([sp,g])=>{const k=key(sp,g.id),x=D.g.get(k)||{sp,g};x.g=g;
  if(sp==='mma'){const f=await GL.mmaLive(g,!x.at||Date.now()-x.at>25e3).catch(()=>null);if(f){x.r=f.r;if(f.lo)x.lo=f.lo}x.at=Date.now();D.g.set(k,x);return}
  const [sum,od]=await Promise.all([
   fetch(GL.SUMMARY(sp)+encodeURIComponent(g.id),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),
   GL.odds(sp,g.id).catch(()=>null)]);
  if(sum){const r=LV.parse(sum,sp);if(r)x.r=r;if(sp==='nba'&&typeof QP!=='undefined')try{x.qp=QP.parse(sum,'nba')||x.qp}catch(e){}}
  if(od)x.lo=od;x.at=Date.now();D.g.set(k,x)});
 D.last=Date.now();D.busy=false;compute();render()}
const MODACCT=()=>{try{return typeof Premium!=='undefined'&&Premium.realTier()==='mod'}catch(e){return false}};
function compute(){const s=S();for(const x of D.g.values()){x.out=null;const live=x.lo&&x.lo.live;
 const r=x.r||{state:'in',hs:x.g.h.score,as:x.g.a.score,period:x.g.per,clock:x.g.clock,half:x.g.half};
 if(r.final||r.state==='post'){x.done=true;continue}
 if(!live)continue;
 const N={h:nameOf(x.g.h,x.sp),a:nameOf(x.g.a,x.sp)};
 try{x.out=SCAN.guard(GUARDS,key(x.sp,x.g.id),x.sp,SCAN.run(x.sp,r,x.g.o||(x.lo&&x.lo.pre)||{},live,s,N),x.at||Date.now())}catch(e){x.out=null;x.why='The model couldn\'t price this game.'}
 // paper picks: every suggested line, once, at this price. Not on a Mod account: its paper log takes only the Mod
 // models' calls (Quarter Pace and the pregame Mod signals, tools/mod-paper.js through the recorder)
 if(x.out&&x.out.picks.length&&!MODACCT()&&PB.record(x.sp,x.g,x.out,{...r,hs:x.out.I.hs,as:x.out.I.as},N,s.mode))paperSave()}}

// ---------- drawing ----------
const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pts=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<100?2:0,maximumFractionDigits:Math.abs(v)<100?2:0});
const pr=p=>{if(!(p>0&&p<1))return '—';const f=ST.fmt;return f==='am'?toAm(p):f==='dec'?(1/p).toFixed(2):pct(p)};
const pill=x=>x>=8?'pw-s':x>=6?'pw-l':x>4?'pw-f':'pw-a';
function lineRow(x,s){const over=x.over;return `<div class="lp-ln${x.pick?' is-pick':''}${over?' over':''}" role="row">
 <span class="lp-pw" role="cell"><b class="pw ${pill(x.power)}" title="Power score (0-10): mostly the model's chance this bet hits (50% = 0, 70% = 5, 90% = 10), plus edge as a bonus. A bet priced worse than the model's chance is capped at 5.">${isFinite(x.power)?x.power.toFixed(1):'—'}</b></span>
 <span class="lp-bet" role="cell"><b>${esc(x.label)}</b>${x.push>.01?`<small>push ${pct(x.push)}</small>`:''}${over?`<em class="overcap" title="Priced over your ${Math.round(s.maxP*100)}% limit, so never suggested">Over ${Math.round(s.maxP*100)}%</em>`:''}</span>
 <span role="cell"><small>Price</small>${esc(pr(x.listed))}${s.fee>0?`<i title="With your ${Math.round(s.fee*100)}¢ fee">${esc(pr(x.cost))}</i>`:''}</span>
 <span role="cell"><small>Model</small>${esc(pct(x.mp))}</span>
 <span role="cell" class="${x.edge>=s.thresh?'pos':x.edge<0?'neg':''}"><small>Edge</small>${pts(x.edge)}</span>
 <span role="cell" class="${x.ev>0?'pos':x.ev<0?'neg':''}"><small>EV / $100</small>${isFinite(x.ev)?money(x.ev*100):'—'}</span>
 <span role="cell"><small>Stake</small>${x.pick&&x.stake>0?money(x.stake):'—'}</span></div>`}
function gameCard(x,s){const{sp,g}=x,r=x.r||{},o=x.out,ph=GL.phase(g,sp),a=nameOf(g.a,sp),h=nameOf(g.h,sp);
 const mm=sp==='mma',as=mm?'':isFinite(r.as)?r.as:g.a.score,hs=mm?'':isFinite(r.hs)?r.hs:g.h.score;
 const st=r.half?'Halftime':r.detail?GL.status({sd:r.detail}):GL.status(g);
 let body='',L=[];
 if(!x.lo&&!x.at)body='<p class="lp-why">Loading the live lines…</p>';
 else if(!o)body=`<p class="lp-why">${esc(x.why||(x.lo&&!x.lo.live?'No DraftKings live lines for this game right now.':mm?'Kalshi doesn\u2019t list this fight, so there are no live prices.':'Live lines unavailable right now.'))}</p>`;
 else{L=V.show==='all'?[...o.lines].sort((p,q)=>(q.power||0)-(p.power||0)):o.picks;L=L.filter(z=>!(V.min>0)||z.power>=V.min);
  body=L.length?`<div class="lp-lns" role="table" aria-label="${esc(a)} at ${esc(h)} lines">${L.map(z=>lineRow(z,s)).join('')}</div>`:
   `<p class="lp-why">${V.show==='all'?`No line with a power of ${V.min} or more.`:o.capped.length?`${esc(o.capped[0].label)} has ${pts(o.capped[0].edge)} pts of edge but costs ${pct(o.capped[0].listed)}, over your ${Math.round(s.maxP*100)}% limit.`:o.held&&o.held.length?`Holding: ${esc(SCAN.heldText(o.held))}.`:`Pass: no line is both positive EV and either 70%+ likely to hit or ${(s.thresh*100).toFixed(1)} pts better than the model${V.min>0?`, with a power of ${V.min}+`:''}.${o.near?` Closest: ${esc(o.near.label)} at ${pts(o.near.edge)} pts.`:''}`}</p>`}
 const best=o&&o.picks[0];
 return `<article class="lp-g ph-${ph}${best?' has':''}" data-k="${esc(key(sp,g.id))}">
  <button type="button" class="lp-gh" data-s="${sp}" data-id="${esc(g.id)}" aria-label="Open ${esc(a)} at ${esc(h)} in the lab">
   <span class="lp-sc"><span class="lp-t"><i class="chip"><i style="background:${esc(GL.colors(g.a,sp)[0])}"></i><i style="background:${esc(GL.colors(g.a,sp)[1])}"></i></i>${g.a.rank?`<b class="cg-rk">${g.a.rank}</b>`:''}${esc(a)}${typeof COMP!=='undefined'?COMP.c(sp,g.a):''}<b>${as??''}</b></span><span class="lp-t"><i class="chip"><i style="background:${esc(GL.colors(g.h,sp)[0])}"></i><i style="background:${esc(GL.colors(g.h,sp)[1])}"></i></i>${g.h.rank?`<b class="cg-rk">${g.h.rank}</b>`:''}${esc(h)}${typeof COMP!=='undefined'?COMP.c(sp,g.h):''}<b>${hs??''}</b></span></span>
   <span class="lp-st st-${ph}"><i class="ldot" aria-hidden="true"></i>${esc(st)}</span>
   ${GL.evTag(g,sp)}${GL.isFollowed(sp,g.id)?'<em class="lp-fol" title="You follow this game">★</em>':''}
   <span class="lp-open">Open in lab ›</span></button>
  ${body}</article>`}
let lpAutoModDone=false,lpUserChoseView=false;
function render(){const s=S(),lgs=V.lg==='all'?ORDER:[V.lg];
 // Mod picks (mod tier only): entering Live Picks as Mod auto-opens Mod picks once per page load.
 // Clicking Suggested lines / Every line after that sticks until the next entry to Live Picks.
 const mod=typeof MODP!=='undefined'&&MODP.isMod(),mb=document.querySelector('#lpShow [data-v="mod"]');if(mb)mb.hidden=!mod;
 if(mod&&!lpAutoModDone&&!lpUserChoseView){V.show='mod';lpAutoModDone=true}
 if(V.show==='mod'&&!mod)V.show='picks';
 const card=$('lpOut').closest('.bk-card');if(card)card.classList.toggle('lp-is-mod',V.show==='mod');
 if(V.show==='mod'){document.querySelectorAll('#lpShow button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='mod'));
  if(!MODP.typing($('lpOut')))$('lpOut').innerHTML=MODP.render([...D.g.values()].filter(x=>!x.done),D.games,s);sum();return}
 document.querySelectorAll('#lpLg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===V.lg));
 document.querySelectorAll('#lpShow button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===V.show));
 document.querySelectorAll('#lpMin button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===V.min));
 const all=[...D.g.values()].filter(x=>!x.done),nP=all.reduce((n,x)=>n+(x.out?x.out.picks.length:0),0);
 // league buttons show how many suggested lines each has
 for(const sp of ORDER){const el=document.querySelector(`#lpLg [data-c="${sp}"]`);if(el){const n=all.filter(x=>x.sp===sp).reduce((t,x)=>t+(x.out?x.out.picks.length:0),0);el.textContent=n||'';el.hidden=!n}}
 const out=[];
 for(const sp of lgs){const G=all.filter(x=>x.sp===sp);if(!G.length)continue;
  const best=x=>x.out?(V.show==='all'?Math.max(0,...x.out.lines.map(z=>z.power||0)):(x.out.picks[0]?x.out.picks[0].power:-1)):-2;
  G.sort((p,q)=>best(q)-best(p)||String(p.g.t).localeCompare(String(q.g.t)));
  const np=G.reduce((t,x)=>t+(x.out?x.out.picks.length:0),0),priced=G.filter(x=>x.out).length;
  out.push(`<section class="lp-lg" aria-label="${GL.NAME[sp]}"><h2><span class="lgt">${GL.NAME[sp]}</span><small>${G.length} live game${G.length>1?'s':''} · ${np} suggested line${np===1?'':'s'}${priced<G.length?` · ${G.length-priced} without live lines`:''}</small></h2><div class="lp-grid">${G.map(x=>gameCard(x,s)).join('')}</div></section>`)}
 const loading=D.first||(!D.last&&D.busy);
 if(!out.length){const soon=[];for(const sp of lgs)for(const g of D.games[sp]||[])if(g.st==='pre')soon.push([sp,g]);soon.sort((a,b)=>String(a[1].t).localeCompare(String(b[1].t)));
  const offline=lgs.every(sp=>D.err[sp]);
  out.push(loading?'<div class="pg-empty">Loading today\'s games…</div>':offline?`<div class="pg-empty">${esc(GL.offline())}</div>`:`<div class="pg-empty">No ${V.lg==='all'?'':GL.NAME[V.lg]+' '}games are live right now.${soon.length?' Up next:':''}</div>${soon.length?`<div class="lp-soon">${soon.slice(0,8).map(([sp,g])=>`<button type="button" class="lp-gh" data-s="${sp}" data-id="${esc(g.id)}"><em class="lg">${GL.NAME[sp]}</em><span>${esc(nameOf(g.a,sp))} at ${esc(nameOf(g.h,sp))}</span><span class="lp-open">${esc(GL.tm(g.t))}</span></button>`).join('')}</div>`:''}`)}
 $('lpOut').innerHTML=out.join('');
 sum();paperUI();
 $('lpSet').innerHTML=`Suggested = positive EV and either <b>70%+</b> likely to hit or at least <b>${(s.thresh*100).toFixed(1)} pts</b> of edge, priced at <b>${Math.round(s.maxP*100)}%</b> or less, after your <b>${Math.round(s.fee*100)}¢</b> fee. Stakes: <b>${money(s.bank)}</b> bank × <b>${s.kelly}</b> Kelly. Momentum ${Math.round(s.mom*100)}%. Change these in the lab's <a href="lab.html">Model and Staking</a> tab.`}
function sum(){const all=[...D.g.values()].filter(x=>!x.done),nP=all.reduce((n,x)=>n+(x.out?x.out.picks.length:0),0),ago=D.last?Math.round((Date.now()-D.last)/1000):null;
 $('lpSum').textContent=[all.length?`${all.length} live game${all.length>1?'s':''}`:'',all.length?`${nP} suggested line${nP===1?'':'s'}`:'','Live lines from DraftKings via ESPN',ago!=null?(ago<5?'updated just now':`updated ${ago<60?ago+' s':Math.round(ago/60)+' min'} ago`):''].filter(Boolean).join(' · ')}
$('lpLg').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b){V.lg=b.dataset.s;saveV();render()}});
if(typeof MODP!=='undefined')MODP.bind($('lpOut'),render);
if(typeof COMP!=='undefined')COMP.watch(()=>render()); // comp marks appear once standings load
// the sticky league/toggle bar: league headings stick just under it
{const bar=$('lpBar');if(bar&&typeof ResizeObserver!=='undefined')new ResizeObserver(()=>document.documentElement.style.setProperty('--lpb',bar.offsetHeight+'px')).observe(bar)}
$('lpShow').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b){lpUserChoseView=true;V.show=b.dataset.v;saveV();render()}});
$('lpMin').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){V.min=+b.dataset.m;saveV();render()}});
$('lpOut').addEventListener('click',e=>{const b=e.target.closest('.lp-gh');if(!b)return;const g=(D.games[b.dataset.s]||[]).find(x=>String(x.id)===b.dataset.id);if(!g)return;
 const op=b.querySelector('.lp-open');if(op)op.textContent='Opening…';writeS({sport:b.dataset.s});GL.sendToLab(b.dataset.s,g)});
// settings changed in the lab (another tab): re-price
addEventListener('storage',e=>{if(e.key==='lll'){ST=Object.assign(ST,readS());pressed();compute();render()}});
// ---------- paper picks panel ----------
let psT=null;const paperSave=()=>{clearTimeout(psT);psT=setTimeout(()=>PB.autosave().then(paperUI),1500)};
function paperUI(){const el=$('lpPaper');if(!el)return;const L=PB.shown(PB.load()),T=PB.day(PB.today(),L),done=L.filter(b=>b.res&&b.res!=='void'),w=done.filter(b=>b.res==='win').length,l=done.filter(b=>b.res==='loss').length,
  pnl=done.reduce((t,b)=>t+(+b.pnl||0),0),days=new Set(L.map(b=>BT.dayOf(b))).size,F=PB.F;
 const sg=v=>(v>0?'+':v<0?'−':'')+'$'+Math.abs(v).toFixed(2);
 const file=!PB.canFile?`<span class="pf-dot"></span>${esc(BT.FRAMED?'This preview can\'t save files.':BT.browserName+' can\'t save into a file by itself.')} <b>Download</b> saves a copy of <b>${PB.FILE}</b>.`
  :F.st==='ok'?`<span class="pf-dot on"></span>Saved to <b>${esc(F.h&&F.h.name||PB.FILE)}</b>${F.at?' at '+new Date(F.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):''}. New picks and results save into it by themselves.`
  :F.st==='ask'?`<span class="pf-dot"></span>Recorded in this browser. Press <b>Save to file</b> to put them in <b>${esc(F.h&&F.h.name||PB.FILE)}</b> (the browser asks once each visit).`
  :F.st==='err'?`<span class="pf-dot bad"></span>Couldn't save: ${esc(F.err)}. Try <b>Save to file</b> again.`
  :`<span class="pf-dot"></span>Recorded in this browser. Press <b>Save to file</b> once and pick <b>Logs</b> in your SportbettingAlgo folder; after that it saves by itself.`;
 el.innerHTML=`<div class="lp-pp-h"><b>Paper picks</b><span>Every suggested line is recorded the first time it shows up, at that price: ¼ Kelly from a <b>$${PB.BANK}</b> bankroll that starts over each day.</span></div>
  <div class="lp-pp-s"><span><small>Today</small><b>${T.n}</b> pick${T.n===1?'':'s'} · ${T.w}-${T.l}${T.p?'-'+T.p:''}${T.open?` · ${T.open} open`:''}</span><span><small>Today P&amp;L</small><b class="${T.pnl>0?'pos':T.pnl<0?'neg':''}">${sg(T.pnl)}</b></span><span><small>Bankroll today</small>${(D=>`$${PB.BANK} → <b>${D.end}</b> <b class="${D.cls}">${D.pct}</b>`)(PB.dayLine(T,true))}${T.risk>0?` · $${T.risk.toFixed(2)} riding`:''}</span><span><small>All time</small><b>${L.length}</b> · ${w}-${l} · <b class="${pnl>0?'pos':pnl<0?'neg':''}">${sg(pnl)}</b>${days?` · <b class="${pnl>0?'pos':pnl<0?'neg':''}">${(pnl>0?'+':pnl<0?'−':'')+Math.abs(pnl/(PB.BANK*days)*100).toFixed(1)}%</b> a day on $${PB.BANK}`:''}${days>1?` over ${days} days`:''}</span></div>
  <div class="lp-pp-f"><p>${file}</p><div>${PB.canFile&&F.st!=='ok'?'<button type="button" class="btn sm" id="ppSave">Save to file</button>':''}<button type="button" class="btn sm" id="ppDl">Download</button><a class="btn sm" href="profile.html?paper">Paper stats ›</a></div></div>`}
$('lpPaper').addEventListener('click',async e=>{if(e.target.closest('#ppSave')){await PB.saveNow();paperUI()}else if(e.target.closest('#ppDl'))PB.download()});
addEventListener('sa-paper',()=>paperUI());
addEventListener('storage',e=>{if(e.key===PB.KEY)paperUI()});
paperUI();PB.autosave().then(paperUI);PB.sweep().then(n=>{if(n){paperSave();paperUI()}});
setInterval(()=>PB.sweep().then(n=>{if(n)paperSave()}),10*60e3);
load();
// keeps going in a background tab (the browser slows it to about once a minute), so picks are recorded while you do other things
setInterval(()=>{if(!document.hidden||Date.now()-D.last>55e3)load()},20000);
setInterval(()=>{if(!document.hidden&&D.last)sum()},5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-D.last>15000)load()});
}
