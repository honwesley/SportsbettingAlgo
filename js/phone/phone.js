// Sports Algo phone site (m/index.html), v9 step 1. Made for one hand: a bottom tab bar and big tap targets.
//  · Now tab: the same "Now" strip as the desktop home page (js/pages/now.js), stacked into one column.
//  · Games tab: one day's games in every league, live first, with the score, status and DraftKings lines.
//    Tap a game to open it in the lab. Today's list refreshes every 20 seconds while the tab is visible.
// Shares the desktop's data and settings: same ESPN loader (GL), same localStorage (theme, odds format, bets).
{
const $=id=>document.getElementById(id);
const esc=GL.esc;
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb','mma'];
// every section on the Games tab and in its dropdown, empty ones included (F1 comes from js/core/f1.js)
const ALL=[...ORDER,'f1'];
const LNAME=sp=>sp==='f1'?'F1':GL.NAME[sp]||sp.toUpperCase();
const NONE=sp=>sp==='mma'?'fights':sp==='f1'?'sessions':'games';
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=o=>{const s=Object.assign(readS(),o);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};

// ---------- tabs (hash: #now, #games) ----------
const VIEWS={now:['vNow','Now'],games:['vGames','Games']};
function show(){const h=location.hash.replace('#','')||'now',v=VIEWS[h]||VIEWS.now;
 for(const[id]of Object.values(VIEWS))$(id).hidden=id!==v[0];
 $('phTitle').textContent=v[1];
 for(const a of document.querySelectorAll('.ph-tabs a[data-v]')){const on=a.dataset.v===v[0];a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 if(v[0]==='vGames')G.load();
 scrollTo(0,0);if(typeof SEC!=='undefined'){SEC.unpin();SEC.open(false);SEC.build()}}
addEventListener('hashchange',show);

// ---------- theme and clock ----------
const SUN='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function theme(){const L=readS().theme==='light',b=$('phTheme');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label')}
$('phTheme').addEventListener('click',()=>{writeS({theme:readS().theme==='light'?'dark':'light'});theme()});
const tick=()=>{$('phClock').textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};

// ---------- Games tab ----------
const G={day:GL.today(),lg:'all',games:{},err:{},busy:false,loaded:'',t:0};
const nm=(t,sp)=>GL.name(t,sp);
const sgn=v=>{const x=GL.num(v);return isFinite(x)?(x>0?'+'+x:x<0?'−'+Math.abs(x):'PK'):''};
// spread and total only, one short line under the status ("BOS −2.5 · O/U 229.5")
function lines(g,sp){const o=g.o;if(!o)return '';const L=[];
 if(sp==='mma'){const a=GL.amTxt(o.mlA),h=GL.amTxt(o.mlH);if(a&&h)L.push(a,h)}else{
 const sp=GL.num(o.spH);if(isFinite(sp))L.push(sp===0?'PK':sp<0?`${esc(g.h.abbr||'Home')} ${sgn(sp)}`:`${esc(g.a.abbr||'Away')} ${sgn(-sp)}`);
 if(GL.num(o.tot)>0)L.push(`O/U ${esc(o.tot)}`);}
 return L.length?`<small class="pg-lines">${L.map(x=>`<span>${x}</span>`).join('<i aria-hidden="true"> · </i>')}</small>`:''}
// the team's logo: the one ESPN's scoreboard names, else ESPN's logo address (pros by abbreviation, college by team id).
// While it loads the spot stays empty; only if it can't load does a circle in the team's two colors show instead.
const COLLEGE=new Set(['cbb','cfb']);
function logo(t,sp){const face=sp==='mma',src=t.logo||(COLLEGE.has(sp)?(t.id?`https://a.espncdn.com/i/teamlogos/ncaa/500/${encodeURIComponent(t.id)}.png`:''):(t.abbr?`https://a.espncdn.com/i/teamlogos/${sp}/500/${encodeURIComponent(String(t.abbr).toLowerCase())}.png`:''));
 const c=GL.colors(t,sp)||[];
 return `<span class="pg-logo${face?' pg-face':''}${src?'':' no-img'}" style="--c1:${esc(c[0]||'var(--mute)')};--c2:${esc(c[1]||c[0]||'var(--mute)')}">${src?`<img src="${esc(src)}" alt="" width="40" height="40" loading="lazy" onerror="this.parentNode.classList.add('no-img');this.remove()">`:''}</span>`}
// short name, no city: "Celtics"; college teams go by the school ("Duke"); fighters by short name ("J. Jones")
const short=(t,sp)=>sp==='mma'?(t.short||t.loc||t.abbr):COLLEGE.has(sp)?(t.loc||t.name||t.abbr):(t.name||t.loc||t.abbr);
function team(t,sp,fol,g){return `<span class="pg-tm${sp==='mma'&&g&&g.st==='post'&&!t.win&&(g.a.win||g.h.win)?' pg-lost':''}">${logo(t,sp)}<b>${t.rank?`<small>${t.rank}</small>`:''}${esc(short(t,sp))}</b>${fol?'<i class="pg-fol" title="You follow this game">★</i>':''}</span>`}
// MMA has no score: the winner's side stays bright and the loser's fades (pg-lost)
function pts(t,o,g,sp){if(sp==='mma'||g.st==='pre'||t.score==null)return '<strong class="pg-sc"></strong>';const up=g.st==='post'?t.win:o.score==null||t.score>=o.score;return `<strong class="pg-sc${up?' up':''}">${esc(t.score)}</strong>`}
function row(sp,g){const ph=GL.phase?GL.phase(g,sp):'',st=g.st==='in'?(g.half?'Halftime':GL.status(g)):g.st==='post'?(GL.status(g)||'Final'):GL.tm(g.t);
 const fol=GL.isFollowed(sp,g.id);
 return `<li><button type="button" class="pg-g is-${esc(g.st)}${ph?' ph-'+esc(ph):''}" data-k="${esc(sp+':'+g.id)}" aria-label="${esc(short(g.a,sp))} at ${esc(short(g.h,sp))}, ${esc(st)}. Open in the lab">
  ${team(g.a,sp,false,g)}${pts(g.a,g.h,g,sp)}
  <span class="pg-st"><b>${esc(st)}</b>${lines(g,sp)}</span>
  ${pts(g.h,g.a,g,sp)}${team(g.h,sp,fol,g)}
 </button></li>`}
// an F1 session: the weekend and session on the left, the time or status on the right, the top three once it's run
function f1row(e,x){const st=x.st==='in'?(x.detail||'Live'):x.st==='post'?'Final':GL.tm(x.t),top=x.st!=='pre'?x.res.slice(0,3).map((r,i)=>`${i+1}. ${esc(r.short||r.name)}`).join('  '):'';
 return `<li><a class="pg-f1 is-${esc(x.st)}" href="${esc(e.link)}" target="_blank" rel="noopener"><span class="pg-f1m"><b>${esc(x.name)}</b><small>${esc(e.name)}</small>${top?`<small class="pg-f1t">${top}</small>`:''}</span><span class="pg-f1s">${x.st==='in'?'<i class="pg-dot" aria-hidden="true"></i>':''}${esc(st)}</span></a></li>`}
function lgBar(){const live=ORDER.reduce((s,sp)=>s+(G.games[sp]||[]).filter(g=>g.st==='in').length,0);
 const b=$('tLive');b.hidden=!live||G.day!==GL.today();b.textContent=live;SEC.build()}
function render(){const d=G.day,t=GL.today();
 $('gDay').innerHTML=`<b>${esc(d===t?'Today':d===GL.shiftDay(t,1)?'Tomorrow':d===GL.shiftDay(t,-1)?'Yesterday':(()=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x,12).toLocaleDateString([],{weekday:'long'})})())}</b><small>${esc((()=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x,12).toLocaleDateString([],{month:'short',day:'numeric'})})())}</small>`;
 lgBar();
 if(G.loaded!==d){$('gOut').innerHTML='<p class="nw-empty pg-msg">Loading games…</p>';return}
 const today=d===t,lv=G.lg==='live';
 const secs=ALL.map(sp=>{if(sp==='f1'){const ev=((G.f1&&G.f1.events)||[]).map(e=>({e,L:e.today.filter(x=>!lv||x.st==='in')})).filter(z=>z.L.length);return{sp,n:ev.reduce((s,z)=>s+z.L.length,0),ev}}
  const L=(G.games[sp]||[]).filter(g=>!lv||g.st==='in');return{sp,n:L.length,L}});
 const full=secs.filter(x=>x.n),empty=secs.filter(x=>!x.n),off=ORDER.every(sp=>G.err[sp]);
 const word=sp=>NONE(sp),cnt=x=>`${x.n} ${x.n>1?word(x.sp):word(x.sp).replace(/s$/,'')}`;
 const msg=x=>off&&x.sp!=='f1'?'Couldn\'t reach ESPN.':`No ${lv?'live ':''}${word(x.sp)} ${today?'today':'this day'}`;
 $('gOut').innerHTML=[...full,...empty].map(x=>`<section class="pg-grp${x.n?'':' is-empty'}" id="g-${x.sp}" data-sec="${esc(LNAME(x.sp))}" data-n="${x.n}" data-none="${esc(msg(x))}" aria-label="${esc(LNAME(x.sp))}"><h2>${esc(LNAME(x.sp))}${x.n?`<small>${cnt(x)}</small>`:''}</h2>${x.n?`<ul>${x.sp==='f1'?x.ev.map(z=>z.L.map(s=>f1row(z.e,s)).join('')).join(''):x.L.map(g=>row(x.sp,g)).join('')}</ul>`:`<p class="pg-none">${esc(msg(x))}</p>`}</section>`).join('');SEC.build()}
G.load=async function(fresh){if(G.busy){G.again=true;return}G.busy=true;G.again=false;const d=G.day;
 try{await Promise.all([...ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,d,undefined,fresh);if(G.day===d){G.games[sp]=r.games||[];G.err[sp]=r.src!=='live'}}catch(e){if(G.day===d){G.games[sp]=[];G.err[sp]=true}}}),
  typeof F1==='undefined'?null:F1.day(d,undefined,fresh).then(r=>{if(G.day===d)G.f1=r}).catch(()=>{if(G.day===d)G.f1={err:true,events:[],n:0}})]);
  if(G.day===d){G.loaded=d;G.t=Date.now()}}
 finally{G.busy=false}render();if(G.again||G.loaded!==G.day)G.load()};
function go(d){G.day=d;G.games={};G.err={};G.f1=null;G.loaded='';render();G.load()}
$('gPrev').addEventListener('click',()=>go(GL.shiftDay(G.day,-1)));
$('gNext').addEventListener('click',()=>go(GL.shiftDay(G.day,1)));
$('gDay').addEventListener('click',()=>{if(G.day!==GL.today())go(GL.today())});
$('gOut').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const[sp,id]=b.dataset.k.split(':');
 const g=(G.games[sp]||[]).find(x=>String(x.id)===id);if(g)GL.sendToLab(sp,g,'../lab.html')});
// swipe left and right on the day bar to change the day
{let x0=null;const bar=document.querySelector('.pg-day');bar.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
 bar.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)go(GL.shiftDay(G.day,dx<0?1:-1))})}

const live=()=>!document.hidden&&G.day===GL.today()&&!$('vGames').hidden;
setInterval(()=>{tick();if(live()&&Date.now()-G.t>=20e3)G.load(true)},5e3);
document.addEventListener('visibilitychange',()=>{if(live())G.load(true)});

// ---------- the sticky section dropdown: every section of the open tab; tap one to glide to it ----------
// The label follows the section you're scrolled to. On Games it also switches between all games and live only.
const SEC=(()=>{const btn=$('secBtn'),menu=$('secMenu'),scrim=$('secScrim'),lab=$('secLab'),bar=$('phSec');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const view=()=>$('vGames').hidden?'now':'games';
 function list(){if(view()==='now')return[...document.querySelectorAll('#now .nw-p')].map(el=>{const h=el.querySelector('h2');return{el,t:h?h.textContent:'',n:(el.querySelector('.nw-h small')||{}).textContent||''}});
  return[...document.querySelectorAll('#gOut .pg-grp')].map(el=>({el,t:el.dataset.sec,n:+el.dataset.n?el.dataset.n:el.dataset.none,none:!+el.dataset.n}))}
 const off=()=>bar.getBoundingClientRect().bottom+8;
 let pin=null; // the section you just jumped to, held until you scroll by hand (the last ones can't reach the top)
 ['touchstart','wheel','keydown'].forEach(ev=>addEventListener(ev,e=>{if(!menu.contains(e.target)&&e.target!==btn)pin=null},{passive:true}));
 function current(){const L=list();if(pin&&L.some(x=>x.el===pin.el))return L.find(x=>x.el===pin.el);pin=null;let c=L[0];for(const x of L)if(x.el.getBoundingClientRect().top<=off()+4)c=x;return c}
 function label(){const c=current(),t=c?c.t:'Sections';if(lab.textContent===t)return;lab.textContent=t;if(!calm){lab.style.animation='none';void lab.offsetWidth;lab.style.animation=''}}
 function build(){const L=list(),c=current();let h='';
  if(view()==='games'){const live=ORDER.reduce((s,sp)=>s+(G.games[sp]||[]).filter(g=>g.st==='in').length,0);
   h+=`<div class="ph-sec-seg" role="group" aria-label="Show">${[['all','All games'],['live',`<i class="pg-dot" aria-hidden="true"></i>Live only <small>${live}</small>`]].map(([k,t])=>`<button type="button" role="menuitemradio" data-lg="${k}" aria-checked="${G.lg===k}">${t}</button>`).join('')}</div>`}
  h+=L.length?L.map((x,i)=>`<button type="button" role="menuitem" class="ph-sec-it${c===x?' on':''}${x.none?' is-none':''}" data-i="${i}" style="--i:${i}"><b>${esc(x.t)}</b><small>${esc(String(x.n))}</small></button>`).join(''):'<p class="ph-sec-none">Nothing to jump to yet.</p>';
  menu.innerHTML=h;label()}
 function open(o){if(o===!menu.hidden&&!menu.classList.contains('out'))return;
  if(o){build();menu.hidden=false;scrim.hidden=false;requestAnimationFrame(()=>{menu.classList.add('in');scrim.classList.add('in')});btn.setAttribute('aria-expanded','true');bar.classList.add('open');const f=menu.querySelector('.on,[data-i]');if(f)f.focus({preventScroll:true})}
  else{menu.classList.remove('in');scrim.classList.remove('in');btn.setAttribute('aria-expanded','false');bar.classList.remove('open');
   const done=()=>{if(!menu.classList.contains('in')){menu.hidden=true;scrim.hidden=true}};calm?done():setTimeout(done,380)}}
 btn.addEventListener('click',()=>open(menu.hidden||!menu.classList.contains('in')));
 scrim.addEventListener('click',()=>open(false));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);btn.focus()}});
 menu.addEventListener('click',e=>{const s=e.target.closest('button[data-lg]');if(s){pin=null;G.lg=s.dataset.lg;scrollTo(0,0);render();build();return}
  const b=e.target.closest('button[data-i]');if(!b)return;const x=list()[+b.dataset.i];open(false);
  if(x){pin=x;const y=x.el.getBoundingClientRect().top+scrollY-off()+4;scrollTo({top:Math.max(0,y),behavior:calm?'auto':'smooth'});}});
 let raf=0;addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;label()})},{passive:true});
 // the Now strip redraws itself every 20 seconds: keep the menu's sections current
 new MutationObserver(()=>{if(view()==='now'){label();if(!menu.hidden)build()}}).observe($('now'),{childList:true});
 return{build,open,unpin:()=>{pin=null}}})();
// the header's height, so the section bar sticks right under it
{const top=document.querySelector('.ph-top'),f=()=>document.documentElement.style.setProperty('--toph',top.getBoundingClientRect().height+'px');if('ResizeObserver'in window)new ResizeObserver(f).observe(top);f()}

theme();tick();show();
// the live count on the Games tab even before it's opened
if($('vGames').hidden)G.load();
}
