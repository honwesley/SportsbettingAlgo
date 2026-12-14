// Sports Algo phone site (m/index.html), v9 step 1. Made for one hand: a bottom tab bar and big tap targets.
//  · Now tab: the same "Now" strip as the desktop home page (js/pages/now.js), stacked into one column.
//  · Games tab: one day's games in every league, live first, with the score, status and DraftKings lines.
//    Tap a game to open it in the lab. Today's list refreshes every 20 seconds while the tab is visible.
// Shares the desktop's data and settings: same ESPN loader (GL), same localStorage (theme, odds format, bets).
{
const $=id=>document.getElementById(id);
const esc=GL.esc;
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb'];
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=o=>{const s=Object.assign(readS(),o);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};

// ---------- tabs (hash: #now, #games) ----------
const VIEWS={now:['vNow','Now'],games:['vGames','Games']};
function show(){const h=location.hash.replace('#','')||'now',v=VIEWS[h]||VIEWS.now;
 for(const[id]of Object.values(VIEWS))$(id).hidden=id!==v[0];
 $('phTitle').textContent=v[1];
 for(const a of document.querySelectorAll('.ph-tabs a[data-v]')){const on=a.dataset.v===v[0];a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 if(v[0]==='vGames')G.load();
 scrollTo(0,0)}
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
const chip=(t,sp)=>{const c=GL.colors(t,sp)||[];return `<i class="chip"><i style="background:${esc(c[0]||'var(--mute)')}"></i><i style="background:${esc(c[1]||c[0]||'var(--mute)')}"></i></i>`};
const sgn=v=>{const x=GL.num(v);return isFinite(x)?(x>0?'+'+x:x<0?'−'+Math.abs(x):'PK'):''};
function lines(g){const o=g.o;if(!o)return '';const L=[];
 const sp=GL.num(o.spH);if(isFinite(sp))L.push(sp===0?'PK':`${esc(g.h.abbr||'Home')} ${sgn(o.spH)}`);
 if(GL.num(o.tot)>0)L.push(`O/U ${esc(o.tot)}`);
 const a=GL.amTxt(o.mlA),h=GL.amTxt(o.mlH);if(a&&h)L.push(`${esc(g.a.abbr||'Away')} ${a} · ${esc(g.h.abbr||'Home')} ${h}`);
 return L.length?`<span class="pg-lines">${L.join('<i aria-hidden="true">·</i>')}</span>`:''}
function side(t,sp,g,other){const s=t.score,o=other.score,show=g.st!=='pre'&&s!=null,lead=show&&o!=null&&(g.st==='post'?t.win:s>o);
 return `<span class="pg-tm${lead?' lead':''}">${chip(t,sp)}<b>${t.rank?`<small>${t.rank}</small> `:''}${esc(nm(t,sp))}</b><em>${esc(t.rec||'')}</em><strong>${show?esc(s):''}</strong></span>`}
function row(sp,g){const ph=GL.phase?GL.phase(g,sp):'',st=g.st==='in'?(g.half?'Halftime':GL.status(g)):g.st==='post'?(GL.status(g)||'Final'):GL.tm(g.t);
 const fol=GL.isFollowed(sp,g.id);
 return `<li><button type="button" class="pg-g is-${esc(g.st)}${ph?' ph-'+esc(ph):''}" data-k="${esc(sp+':'+g.id)}" aria-label="${esc(nm(g.a,sp))} at ${esc(nm(g.h,sp))}, ${esc(st)}. Open in the lab">
  <span class="pg-st"><em class="nw-lg">${esc(GL.NAME[sp]||sp)}</em><span>${g.st==='in'?'<i class="pg-dot" aria-hidden="true"></i>':''}${esc(st)}</span>${fol?'<span class="nw-fol" title="You follow this game">★</span>':''}</span>
  ${side(g.a,sp,g,g.h)}${side(g.h,sp,g,g.a)}
  ${g.st!=='post'?lines(g):''}
 </button></li>`}
function lgBar(){const n=sp=>(G.games[sp]||[]).length,live=ORDER.reduce((s,sp)=>s+(G.games[sp]||[]).filter(g=>g.st==='in').length,0);
 const L=[['all','All',ORDER.reduce((s,sp)=>s+n(sp),0)],['live','Live',live],...ORDER.map(sp=>[sp,GL.NAME[sp],n(sp)])];
 $('gLgs').innerHTML=L.filter(([k,,c])=>k==='all'||k==='live'||c).map(([k,t,c])=>`<button type="button" data-lg="${k}" aria-pressed="${G.lg===k}"${k==='live'?' class="is-live"':''}>${esc(t)}<small>${c}</small></button>`).join('');
 const b=$('tLive');b.hidden=!live||G.day!==GL.today();b.textContent=live}
function render(){const d=G.day,t=GL.today();
 $('gDay').innerHTML=`<b>${esc(d===t?'Today':d===GL.shiftDay(t,1)?'Tomorrow':d===GL.shiftDay(t,-1)?'Yesterday':(()=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x,12).toLocaleDateString([],{weekday:'long'})})())}</b><small>${esc((()=>{const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x,12).toLocaleDateString([],{month:'short',day:'numeric'})})())}</small>`;
 lgBar();
 if(G.loaded!==d){$('gOut').innerHTML='<p class="nw-empty pg-msg">Loading games…</p>';return}
 const sps=G.lg==='all'||G.lg==='live'?ORDER:[G.lg];
 const groups=sps.map(sp=>[sp,(G.games[sp]||[]).filter(g=>G.lg!=='live'||g.st==='in')]).filter(([,L])=>L.length);
 if(!groups.length){$('gOut').innerHTML=`<p class="nw-empty pg-msg">${ORDER.every(sp=>G.err[sp])?esc(GL.offline()):G.lg==='live'?'No games are live right now.':'No games on this day.'}</p>`;return}
 $('gOut').innerHTML=groups.map(([sp,L])=>`<section class="pg-grp" aria-label="${esc(GL.NAME[sp])}"><h2>${esc(GL.NAME[sp])}<small>${L.length} game${L.length>1?'s':''}</small></h2><ul>${L.map(g=>row(sp,g)).join('')}</ul></section>`).join('')}
G.load=async function(fresh){if(G.busy){G.again=true;return}G.busy=true;G.again=false;const d=G.day;
 try{await Promise.all(ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,d,undefined,fresh);if(G.day===d){G.games[sp]=r.games||[];G.err[sp]=r.src!=='live'}}catch(e){if(G.day===d){G.games[sp]=[];G.err[sp]=true}}}));
  if(G.day===d){G.loaded=d;G.t=Date.now()}}
 finally{G.busy=false}render();if(G.again||G.loaded!==G.day)G.load()};
function go(d){G.day=d;G.games={};G.err={};G.loaded='';render();G.load()}
$('gPrev').addEventListener('click',()=>go(GL.shiftDay(G.day,-1)));
$('gNext').addEventListener('click',()=>go(GL.shiftDay(G.day,1)));
$('gDay').addEventListener('click',()=>{if(G.day!==GL.today())go(GL.today())});
$('gLgs').addEventListener('click',e=>{const b=e.target.closest('button[data-lg]');if(!b)return;G.lg=b.dataset.lg;render()});
$('gOut').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const[sp,id]=b.dataset.k.split(':');
 const g=(G.games[sp]||[]).find(x=>String(x.id)===id);if(g)GL.sendToLab(sp,g,'../lab.html')});
// swipe left and right on the day bar to change the day
{let x0=null;const bar=document.querySelector('.pg-day');bar.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
 bar.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)go(GL.shiftDay(G.day,dx<0?1:-1))})}

const live=()=>!document.hidden&&G.day===GL.today()&&!$('vGames').hidden;
setInterval(()=>{tick();if(live()&&Date.now()-G.t>=20e3)G.load(true)},5e3);
document.addEventListener('visibilitychange',()=>{if(live())G.load(true)});

theme();tick();show();
// the live count on the Games tab even before it's opened
if($('vGames').hidden)G.load();
}
