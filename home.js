// Sports Algo home page: header menu (shares settings with the lab) and the all-league game loader.
{
const $=id=>document.getElementById(id);
const esc=GL.esc;
// ---- settings shared with the lab (localStorage 'lll') ----
const read=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const write=patch=>{const s=Object.assign(read(),patch);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};
let S=Object.assign({sport:'nba',fmt:'prob',mode:'book',theme:'dark'},read());
const SUN='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
const MOON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
function pressed(){
 document.querySelectorAll('#sports button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===S.sport));
 document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===S.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 const L=S.theme==='light',b=$('themeBtn');b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('hsum').textContent=`${GL.NAME[S.sport]||'NBA'} · ${{prob:'Prob %',am:'American',dec:'Decimal'}[S.fmt]||'Prob %'} · ${S.mode==='yn'?'Yes / No':'Sportsbook'}`;
 $('hsum').title='Change league, odds format or market style (used when you open the lab)'}
$('sports').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b){S=write({sport:b.dataset.s});pressed()}});
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){S=write({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){S=write({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{S=write({theme:S.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---- game loader: every league (or one) for a day ----
const ORDER=['nfl','nba','nhl','cfb','cbb'];
const D={lg:'all',date:GL.today(),res:{},run:0,ctl:null};
function counts(){let all=0,busy=false;for(const sp of ORDER){const r=D.res[sp],el=document.querySelector(`.sl-c[data-c="${sp}"]`);
  if(!r){busy=true;el.textContent='…';el.className='sl-c busy'}else if(r.err){el.textContent='—';el.className='sl-c off';el.title="Couldn't reach ESPN"}else{all+=r.games.length;el.textContent=r.games.length;el.className='sl-c'+(r.games.length?'':' zero');el.title=''}}
 const a=document.querySelector('.sl-c[data-c="all"]');a.textContent=busy&&!all?'…':all;a.className='sl-c'+(busy&&!all?' busy':'')}
function render(){counts();const q=$('ldFind').value.trim().toLowerCase(),out=[],sum=[];let total=0,shown=0,anyLive=false,anySaved=false,fails=0;
 const lgs=D.lg==='all'?ORDER:[D.lg];
 for(const sp of lgs){const r=D.res[sp];
  if(!r){out.push(`<section class="ld-grp"><h3><span class="lgt">${GL.NAME[sp]}</span><small>Loading…</small></h3><div class="pg-list ld-list">${'<div class="pg-sk"></div>'.repeat(D.lg==='all'?3:6)}</div></section>`);continue}
  if(r.err){fails++;if(D.lg!=='all')out.push(`<div class="pg-empty">${esc(GL.offline())}</div>`);continue}
  if(r.src==='live')anyLive=true;else anySaved=true;
  const list=r.games.filter(g=>GL.matches(g,q));total+=r.games.length;shown+=list.length;
  if(!r.games.length){if(D.lg!=='all')out.push(`<div class="pg-empty">No ${GL.NAME[sp]} games on this day.</div>`);continue}
  if(!list.length)continue;
  const wl=r.games.filter(g=>g.o).length;
  out.push(`<section class="ld-grp"><h3><span class="lgt">${GL.NAME[sp]}</span><small>${r.games.length} game${r.games.length>1?'s':''}${wl<r.games.length?`, ${wl} with lines`:''}</small></h3><div class="pg-list ld-list">${list.map(g=>GL.card(g,sp,{action:'Open in lab'})).join('')}</div></section>`)}
 const done=lgs.every(sp=>D.res[sp]);
 if(done&&D.lg==='all'){if(fails===lgs.length)out.push(`<div class="pg-empty">${esc(GL.offline())}</div>`);else if(!total)out.push('<div class="pg-empty">No games in any league on this day.</div>');}
 if(done&&total&&q&&!shown)out.push('<div class="pg-empty">No team matches that search.</div>');
 if(total)sum.push(`${total} game${total>1?'s':''}${q?` · ${shown} shown`:''}`);
 if(done&&fails&&fails<lgs.length)sum.push(`Couldn't reach: ${lgs.filter(sp=>D.res[sp]&&D.res[sp].err).map(sp=>GL.NAME[sp]).join(', ')}`);
 if(anyLive)sum.push('Live from ESPN · lines from DraftKings');if(anySaved)sum.push(GL.srcText('saved'));
 $('ldSum').textContent=sum.join(' · ');$('ldOut').innerHTML=out.join('')}
async function fetchAll(){$('ldDate').value=D.date;$('ldDay').textContent=GL.dayLabel(D.date);
 [...$('ldLeagues').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===D.lg));
 if(D.ctl)D.ctl.abort();const ctl=new AbortController();D.ctl=ctl;D.res={};render();
 const lgs=ORDER;
 await Promise.all(lgs.map(async sp=>{try{const r=await GL.fetchDay(sp,D.date,ctl.signal);if(D.ctl!==ctl)return;D.res[sp]=r}catch(e){if(ctl.signal.aborted)return;D.res[sp]={err:true,games:[]}}if(D.ctl===ctl)render()}))}
$('ldLeagues').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;D.lg=b.dataset.s;[...$('ldLeagues').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===D.lg));render();if(innerWidth<760)$('ldOut').scrollIntoView({behavior:'smooth',block:'start'})});
$('ldPrev').addEventListener('click',()=>{D.date=GL.shiftDay(D.date,-1);fetchAll()});
$('ldNext').addEventListener('click',()=>{D.date=GL.shiftDay(D.date,1);fetchAll()});
$('ldToday').addEventListener('click',()=>{D.date=GL.today();fetchAll()});
$('ldDate').addEventListener('change',()=>{if($('ldDate').value){D.date=$('ldDate').value;fetchAll()}});
$('ldFind').addEventListener('input',render);
$('ldOut').addEventListener('click',e=>{const b=e.target.closest('.gm');if(!b)return;const r=D.res[b.dataset.s],g=r&&r.games.find(x=>x.id===b.dataset.id);if(!g)return;
 b.classList.add('on');b.querySelector('.gm-top span:last-child').textContent='Opening…';write({sport:b.dataset.s});GL.sendToLab(b.dataset.s,g)});
fetchAll();
}
