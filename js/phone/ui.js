// Sports Algo phone site: the parts every phone page shares (m/index.html, m/game.html).
// Settings and theme (same localStorage as the desktop), the header's theme switch and clock, and the
// scoreboard pieces: logo or fighter photo, short name, score, spread and total. Loads after loader.js.
const PH=(()=>{
const $=id=>document.getElementById(id);
const esc=GL.esc;
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=o=>{const s=Object.assign(readS(),o);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};
// ---------- theme and clock ----------
const SUN='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function theme(){const L=readS().theme==='light',b=$('phTheme');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label')}
if($('phTheme'))$('phTheme').addEventListener('click',()=>{writeS({theme:readS().theme==='light'?'dark':'light'});theme()});
const tick=()=>{$('phClock').textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};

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
const status=g=>g.st==='in'?(g.half?'Halftime':GL.status(g)):g.st==='post'?(GL.status(g)||'Final'):GL.tm(g.t);
// the phone game page for a game (m/game.html); day = the Pacific day it's listed under
const gameUrl=(sp,g,day)=>`game.html?sp=${encodeURIComponent(sp)}&id=${encodeURIComponent(g.id)}&d=${encodeURIComponent(day||(typeof ptKey==='function'?ptKey(g.t):GL.today()))}`;
// the phone team page (m/team.html); only the five team leagues have one
const teamUrl=(sp,id)=>GL.STF&&GL.STF[sp]&&id?`team.html?sp=${encodeURIComponent(sp)}&id=${encodeURIComponent(id)}`:'';
// gray placeholder rows that shimmer while the data loads (heads = section titles; rows per section)
const skel=(heads=['',''],n=3)=>`<div class="ph-skel" aria-busy="true" aria-label="Loading">${heads.map(h=>`<section class="pg-grp"><h2>${h?esc(h):'<i class="sk sk-h"></i>'}</h2><ul>${Array.from({length:n},()=>'<li><span class="pg-g sk-row"><i class="sk sk-c"></i><i class="sk sk-t"></i><i class="sk sk-m"></i><i class="sk sk-t"></i><i class="sk sk-c"></i></span></li>').join('')}</ul></section>`).join('')}</div>`;
// the header's height, so sticky bars sit right under it
{const top=document.querySelector('.ph-top');if(top){const f=()=>document.documentElement.style.setProperty('--toph',top.getBoundingClientRect().height+'px');if('ResizeObserver'in window)new ResizeObserver(f).observe(top);f()}}
theme();tick();setInterval(tick,5e3);
return{$,esc,readS,writeS,theme,tick,sgn,lines,logo,short,team,pts,status,gameUrl,teamUrl,skel,COLLEGE,nm}})();
