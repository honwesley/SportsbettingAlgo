// Sports Algo: the Model page. The frozen v6.2 model's paper picks (NFL totals, college football spreads), logged at the
// first line the recorder saw, with the running record, ROI and closing line value (CLV) per pick and per market.
// The site can't read Logs/ or PregameOdds/ (gitignored, on Wesley's Mac), so the daily paper pass writes a summary,
// model/reports/paper-v62.json (tools/paper-v62.js --summary), and this page reads the committed copy.
{
const $=id=>document.getElementById(id);
const esc=GL.esc,fin=n=>typeof n==='number'&&isFinite(n);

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
 $('hsum').title='Change the odds format or market style (used when you open the lab)'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){ST=writeS({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){ST=writeS({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{ST=writeS({theme:ST.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---------- formatting ----------
const MK={'nfl-totals':{name:'NFL totals',sp:'nfl',market:'total'},'cfb-spreads':{name:'College spreads',sp:'cfb',market:'spread'}};
const keyOf=p=>p.sp==='nfl'&&p.market==='total'?'nfl-totals':p.sp==='cfb'&&p.market==='spread'?'cfb-spreads':'';
const num=(v,d=1)=>fin(v)?(+v.toFixed(d)).toString().replace('-','−'):'—';
const signed=(v,d=1)=>fin(v)?(v>0?'+':v<0?'−':'')+Math.abs(+v.toFixed(d)):'—';
const cls=v=>fin(v)&&v>0?'pos':fin(v)&&v<0?'neg':'';
const pct=v=>fin(v)?(v*100).toFixed(1)+'%':'—';
const when=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})};
const day=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
// the pick in words: the line is always the home spread or the total, so an away spread flips its sign
const pickText=(p,line)=>p.market==='total'?`${p.side==='ov'?'Over':'Under'} ${num(line)}`:p.side==='spH'?`${p.home||'Home'} ${signed(line)}`:`${p.away||'Away'} ${signed(-line)}`;
const pickLine=(p,line)=>!fin(line)?'—':p.market==='total'?num(line):p.side==='spH'?signed(line):signed(-line);
const status=(p,now)=>p.result?p.result:Date.parse(p.kickoff)<=now?'live':'open';

// a tiny line chart of every line the recorder saw before kickoff (in the pick's own terms, so up = toward the pick)
function spark(p){const h=(p.history||[]).filter(r=>fin(r[1]));if(h.length<2)return'';
 const toward=v=>p.market==='total'?(p.side==='ov'?-v:v):(p.side==='spH'?v:-v); // higher = better for us
 const ys=h.map(r=>-toward(r[1])),lo=Math.min(...ys),hi=Math.max(...ys),W=64,H=18,sx=i=>2+i*(W-4)/(h.length-1),sy=v=>hi===lo?H/2:2+(hi-v)*(H-4)/(hi-lo);
 const d=ys.map((v,i)=>`${i?'L':'M'}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join(' ');
 return `<svg class="md-sp ${cls(p.clv)}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${d}"/><circle cx="${sx(h.length-1).toFixed(1)}" cy="${sy(ys[ys.length-1]).toFixed(1)}" r="2"/></svg>`}

// ---------- state ----------
const V={mk:'all',st:'all'};try{Object.assign(V,JSON.parse(localStorage.getItem('sa-model-view')||'{}'))}catch(e){}
let DATA=null;
const seg=(id,attr,val)=>document.querySelectorAll(`#${id} button`).forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===val));
$('mdMk').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){V.mk=b.dataset.k;save();draw()}});
$('mdSt').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b){V.st=b.dataset.s;save();draw()}});
function save(){try{localStorage.setItem('sa-model-view',JSON.stringify(V))}catch(e){}}

function kpis(markets){
 return markets.filter(m=>V.mk==='all'||m.id===V.mk).map(m=>{const c=m.clv||{},done=m.wins+m.losses+m.pushes;
  const verdict=!c.n?'No settled picks yet':m.verdict==='confirmed'?'Beating the close (confirmed)':m.verdict==='consistent but not proven'?'Ahead of the close, not proven':'Not beating the close';
  return `<div class="pf-k md-k"><small>${esc((MK[m.id]||{}).name||m.id)}</small>
   <strong class="${cls(c.mean)}">${fin(c.mean)?signed(c.mean,2)+' pts':'—'}</strong>
   <span>Mean CLV${c.n?` over ${c.n} settled · 97.5% ${signed(c.lo,2)} to ${signed(c.hi,2)}`:''}</span>
   <span class="md-v ${m.verdict==='confirmed'?'pos':''}">${esc(verdict)}</span>
   <dl class="md-dl"><div><dt>Record</dt><dd>${done?`${m.wins}–${m.losses}${m.pushes?'–'+m.pushes:''}`:'—'}</dd></div><div><dt>ROI at −110</dt><dd class="${cls(m.roi)}">${fin(m.roi)?signed(m.roi*100,1)+'%':'—'}</dd></div><div><dt>Logged</dt><dd>${m.logged}</dd></div><div><dt>Open picks, moved</dt><dd class="${cls(m.open_move)}">${fin(m.open_move)?signed(m.open_move,2):'—'}</dd></div></dl></div>`}).join('')}

function row(p,now){const s=status(p,now),res={win:'W',loss:'L',push:'P'}[s];
 const fs=p.final&&fin(p.final.away)&&fin(p.final.home)?`${p.final.away}–${p.final.home}`:'';
 const out=res?`<span class="md-r ${s==='win'?'pos':s==='loss'?'neg':''}">${res}</span> <small>${esc(fs)}</small>`:s==='live'?'<span class="md-r">In play</span>':`<small>${esc(when(p.kickoff))}</small>`;
 return `<tr data-sp="${esc(p.sp)}" data-gid="${esc(p.gid)}">
  <td class="nw"><small>${esc(day(p.logged_at))}</small></td>
  <th scope="row"><button type="button" class="md-g" title="Open this game in the lab">${esc(p.away||'?')} @ ${esc(p.home||'?')}</button><small>${esc((MK[keyOf(p)]||{}).name||'')}</small></th>
  <td class="nw"><b>${esc(pickText(p,p.line))}</b>${fin(p.model_p)?`<small>model ${pct(p.model_p)}</small>`:''}</td>
  <td>${pickLine(p,p.line)}</td>
  <td>${pickLine(p,p.latest)}<small>${p.started||Date.parse(p.kickoff)<=now?'close':'now'}</small></td>
  <td class="md-mv">${spark(p)}</td>
  <td class="${cls(p.clv)}"><b>${signed(p.clv,1)}</b></td>
  <td class="nw pl">${out}</td></tr>`}

function draw(){seg('mdMk','k',V.mk);seg('mdSt','s',V.st);if(!DATA)return;const now=Date.now();
 const picks=DATA.picks.filter(p=>(V.mk==='all'||keyOf(p)===V.mk)&&(V.st==='all'||(V.st==='done'?!!p.result:!p.result)))
 // upcoming picks first, soonest kickoff on top; then settled ones, newest first
 const ko=p=>Date.parse(p.kickoff||p.logged_at)||0;picks.sort((a,b)=>!a.result!==!b.result?(a.result?1:-1):a.result?ko(b)-ko(a):ko(a)-ko(b));
 $('mdKpis').innerHTML=kpis(DATA.markets);
 const all=DATA.picks.length,open=DATA.picks.filter(p=>!p.result).length;
 $('mdSum').textContent=`${all} paper pick${all===1?'':'s'} logged, ${open} not settled yet · updated ${when(DATA.updated_at)} (Pacific)`;
 $('mdOut').innerHTML=picks.length?`<table class="pf-t md-t"><thead><tr><th scope="col">Logged</th><th scope="col">Game</th><th scope="col">Pick</th><th scope="col" class="num">Logged at</th><th scope="col" class="num">Line</th><th scope="col" class="num">Movement</th><th scope="col" class="num" title="Points the line moved toward the pick by kickoff">CLV</th><th scope="col" class="num">Result</th></tr></thead><tbody>${picks.map(p=>row(p,now)).join('')}</tbody></table>`
  :`<div class="pf-empty"><h2>No picks here yet</h2><p>The paper pass logs a pick when the frozen model likes an NFL total or a college spread at the line the recorder has seen. It runs every morning at 9 AM while the recorder is on.</p></div>`}

$('mdOut').addEventListener('click',e=>{const b=e.target.closest('.md-g');if(!b)return;const tr=b.closest('tr'),p=DATA&&DATA.picks.find(x=>x.sp===tr.dataset.sp&&x.gid===tr.dataset.gid);
 if(p&&GL.openBet)GL.openBet({sp:p.sp,gid:p.gid,gt:p.kickoff,away:p.away,home:p.home})});

draw();
fetch('model/reports/paper-v62.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
 if(!d||d.format!=='sports-algo-paper'||!Array.isArray(d.picks))throw new Error('format');DATA=d;draw()})
 .catch(()=>{$('mdSum').textContent='The paper summary isn\'t published yet. Run node tools/paper-v62.js --summary, then commit model/reports/paper-v62.json.';})
}
