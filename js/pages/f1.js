// Sports Algo: the Formula 1 page (f1.html). With no driver: the season — the championship after any round (drivers
// or constructors, a table and a points-over-the-season chart) and the full calendar. With ?d=<code, id or name>:
// that driver's season race by race. ?y=<year> picks the season. Data from F1S (js/core/f1season.js).
{
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- header menu and theme (same settings as the other pages, localStorage 'lll') ----------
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
 $('hsum').textContent=`${{prob:'Prob %',am:'American',dec:'Decimal'}[ST.fmt]||'Prob %'} · ${ST.mode==='yn'?'Yes / No':'Sportsbook'}`;$('hsum').title='Change the odds format or market style'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){ST=writeS({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){ST=writeS({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{ST=writeS({theme:ST.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---------- which season, which driver ----------
const P=new URLSearchParams(location.search),NOW=new Date(),CUR=NOW.getFullYear()-(NOW.getMonth()<2?1:0);
const YEAR=Math.min(CUR,Math.max(1950,+P.get('y')||CUR)),DQ=P.get('d')||'';
const V={S:null,at:-1,kind:'d',hi:null};
$('f1Years').innerHTML=[0,1,2,3,4].map(k=>CUR-k).map(y=>`<a href="f1.html?y=${y}${DQ?'&d='+encodeURIComponent(DQ):''}" aria-pressed="${y===YEAR}">${y}</a>`).join('');

// team colors from ESPN's standings for that year, where the names match
const tk=n=>String(n||'').toLowerCase().replace(/f1 team|racing|team|scuderia|formula 1|[^a-z]/g,'');
async function espnColors(S){if(typeof F1==='undefined')return;try{const s=await F1.standings(S.year===CUR?undefined:S.year);if(s.year&&+s.year!==S.year)return;
 S.teams.forEach(t=>{const k=tk(t.name),m=k&&s.teams.find(x=>{const q=tk(x.name);return q&&(q===k||q.includes(k)||k.includes(q))});if(m&&m.color)t.color='#'+String(m.color).replace('#','')})}catch(e){}}

// ---------- the season view ----------
function seasonHTML(S){const n=S.done.length,k=n-1,lead=k>=0&&S.drivers.get(S.stand[k].d[0]),lt=k>=0&&S.teams.get(S.stand[k].t[0]);
 const hero=`<section class="tm-hero f1p-hero" style="--tc:${esc(lead?(S.teams.get(lead.team)||{}).color:'#e10600')}"><div class="tm-id"><img class="f1p-logo" src="https://a.espncdn.com/i/teamlogos/leagues/500/f1.png" alt="" width="64" height="64" onerror="this.remove()"><div><p class="tm-lg"><b>F1</b> · Formula 1 World Championship</p><h1 class="tm-name">${S.year} season</h1>
  <p class="tm-stand">${S.over?'Final':`After ${n} of ${S.rounds.length} rounds`}${lead?` · ${S.over?'Champion':'Leader'} ${esc(lead.name)} (${S.cum.d[lead.id][k]} pts)`:''}${lt?` · Constructors ${S.over?'champion':'leader'} ${esc(lt.name)}`:''}${S.next?` · Next: ${esc(S.next.name)}, ${esc(F1S.ptDate(S.next.t))}`:''}</p></div></div></section>`;
 return `${hero}<section class="f1p-sec" id="champ" data-tier="silver" data-tier-label="F1 championship standings"><div class="f1p-sh"><h2>Championship</h2>
  <div class="seg sm" id="f1Kind" aria-label="Which championship"><button type="button" data-k="d" aria-pressed="${V.kind==='d'}">Drivers</button><button type="button" data-k="t" aria-pressed="${V.kind==='t'}">Constructors</button></div>
  ${n?`<div class="f1p-rs"><button type="button" class="btn" id="f1Prev" aria-label="Previous round">‹</button><label><span id="f1AtL"></span><input type="range" id="f1At" min="0" max="${k}" value="${V.at}" aria-label="Standings after round"></label><button type="button" class="btn" id="f1Next" aria-label="Next round">›</button></div>`:''}</div>
  <div class="f1p-cg"><div id="f1Chart"></div><div id="f1Table" class="f1p-tw"></div></div></section>
  <section class="f1p-sec" id="cal" data-tier="silver" data-tier-label="F1 season results & calendar"><div class="f1p-sh"><h2>Calendar</h2><p class="cap">${S.rounds.length} rounds · podium, pole and fastest lap for each race run; weekend times in Pacific for the rest. A driver's name opens their season.</p></div>${F1S.calendarHTML(S)}</section>`}
function champ(){const S=V.S,k=V.at,n=S.done.length;if(!n){$('f1Chart').innerHTML='<p class="cap">No races run yet this season.</p>';return}
 const R=S.done[k];$('f1AtL').innerHTML=`After round ${R.r}: <b>${esc(R.name)}</b>`;$('f1Prev').disabled=k<=0;$('f1Next').disabled=k>=n-1;
 // the chart shows the top 10 (drivers) or every team, as they stand after the picked round
 const ids=V.kind==='d'?S.stand[k].d.slice(0,10):S.stand[k].t;
 $('f1Chart').innerHTML=F1S.chart(S,ids,V.kind,k,V.hi)+`<p class="cap">${V.kind==='d'?'The top 10 after this round; a team\'s second driver is dashed.':'Every constructor.'} Rest the pointer on the chart, or on a row, to pick out a line.</p>`;
 $('f1Table').innerHTML=F1S.tableHTML(S,k,V.kind)}

// ---------- the chart's hover: a line down the round, and each line's points then ----------
const tip=$('f1Tip');
document.addEventListener('mousemove',e=>{const svg=e.target.closest&&e.target.closest('svg.f1p-ch');if(!svg){if(!tip.hidden){tip.hidden=true;document.querySelectorAll('.f1p-cx').forEach(l=>l.setAttribute('visibility','hidden'))}return}
 const S=V.S,n=+svg.dataset.n,L=+svg.dataset.l,W=+svg.dataset.w,box=svg.getBoundingClientRect(),sx=box.width/svg.viewBox.baseVal.width;
 const i=Math.max(0,Math.min(n-1,Math.round(((e.clientX-box.left)/sx-L)/(n<2?1:W/(n-1))))),x=L+(n<2?0:i*W/(n-1));
 const cx=svg.querySelector('.f1p-cx');cx.setAttribute('x1',x);cx.setAttribute('x2',x);cx.setAttribute('visibility','visible');
 const kind=svg.closest('#f1Chart')?V.kind:'d',C=S.cum[kind],ids=[...svg.querySelectorAll('.f1p-ln')].map(g=>g.dataset.id).sort((a,b)=>C[b][i]-C[a][i]);
 const nm=id=>kind==='d'?S.drivers.get(id).name:S.teams.get(id).name,col=id=>kind==='d'?(S.teams.get(S.drivers.get(id).team)||{}).color:S.teams.get(id).color;
 const R=S.done[i];tip.innerHTML=`<b>R${R.r} · ${esc(R.name)}</b><ul>${ids.map(id=>`<li><i style="background:${esc(col(id))}"></i>${esc(nm(id))}<span>${C[id][i]}${(i?C[id][i]-C[id][i-1]:C[id][i])?` <small>+${i?C[id][i]-C[id][i-1]:C[id][i]}</small>`:''}</span></li>`).join('')}</ul>`;
 tip.hidden=false;const tw=tip.offsetWidth,th=tip.offsetHeight;let left=e.clientX+16,top=e.clientY+12;if(left+tw>innerWidth-8)left=e.clientX-tw-16;if(top+th>innerHeight-8)top=innerHeight-th-8;tip.style.left=left+'px';tip.style.top=top+'px'});
// pick out one line: rest on a table row or a line's name
const hilite=id=>{document.querySelectorAll('.f1p-ln,.f1p-el').forEach(g=>g.classList.toggle('dim',!!id&&g.dataset.id!==id))};
document.addEventListener('mouseover',e=>{const r=e.target.closest&&e.target.closest('#f1Table tr[data-id],.f1p-el');if(r)hilite(r.dataset.id)});
document.addEventListener('mouseout',e=>{const r=e.target.closest&&e.target.closest('#f1Table tr[data-id],.f1p-el');if(r&&!r.contains(e.relatedTarget))hilite(null)});

// ---------- drawing the page ----------
function crumbs(d){$('f1Crumb0').textContent=`Formula 1 · ${V.S?V.S.year:YEAR}`;$('f1Crumb0').href=`f1.html?y=${YEAR}`;$('f1CrumbSep').hidden=!d;$('f1Crumb').hidden=!d;if(d)$('f1Crumb').textContent=d.name}
function draw(){const S=V.S,d=DQ&&F1S.find(S,DQ);
 // the driver list, in championship order
 const k=S.done.length-1,ord=k>=0?S.stand[k].d:[...S.drivers.keys()];
 $('f1Drv').innerHTML=`<option value="">${d?'Season overview':'Choose a driver…'}</option>`+ord.map((id,i)=>{const x=S.drivers.get(id);return `<option value="${esc(id)}"${d&&d.id===id?' selected':''}>${k>=0?i+1+'. ':''}${esc(x.name)}</option>`}).join('');
 crumbs(d);
 if(DQ&&!d){$('f1Out').innerHTML=`<div class="pg-empty">No driver called “${esc(DQ)}” raced in ${S.year}. <a href="f1.html?y=${S.year}">See the ${S.year} season</a>.</div>`;return}
 if(d){document.title=`${d.name} · ${S.year} F1 · Sports Algo`;$('f1Out').innerHTML='<section data-tier="silver" data-tier-label="F1 driver season">'+F1S.driverHTML(S,d.id)+'</section>'+`<p class="f1p-back"><a href="f1.html?y=${S.year}">← The whole ${S.year} season</a></p>`;return}
 document.title=`${S.year} Formula 1 Season · Sports Algo`;$('f1Out').innerHTML=seasonHTML(S);champ();
 if(location.hash){const el=document.getElementById(location.hash.slice(1));if(el){el.classList.add('sd-flash');el.scrollIntoView({block:'center'})}}}
$('f1Drv').addEventListener('change',e=>{const v=e.target.value;location.href=`f1.html?y=${YEAR}${v?'&d='+encodeURIComponent(v):''}`});
$('f1Out').addEventListener('click',e=>{const b=e.target.closest('#f1Kind button[data-k]');if(b){V.kind=b.dataset.k;V.hi=null;document.querySelectorAll('#f1Kind button').forEach(x=>x.setAttribute('aria-pressed',x===b));champ();return}
 if(e.target.closest('#f1Prev')&&V.at>0){V.at--;$('f1At').value=V.at;champ()}else if(e.target.closest('#f1Next')&&V.at<V.S.done.length-1){V.at++;$('f1At').value=V.at;champ()}});
$('f1Out').addEventListener('input',e=>{if(e.target.id==='f1At'){V.at=+e.target.value;champ()}});

(async()=>{try{V.S=await F1S.load(YEAR)}catch(e){$('f1Out').innerHTML=`<div class="pg-empty">Couldn't reach the F1 results database (Jolpica). Try again in a minute.</div>`;return}
 V.at=V.S.done.length-1;draw();await espnColors(V.S);draw()})();
}
