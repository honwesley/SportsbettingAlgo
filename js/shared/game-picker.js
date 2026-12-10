// Sports Algo: the Load game button in the header. Hover (or tap) for a small game picker with a search bar,
// day arrows, league buttons and My Teams / Comp. Used by the lab (loads the game) and the profile (opens it in the lab).
const GP=(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MARKUP="<div class=\"hgame\" id=\"hgame\">\n      <button type=\"button\" class=\"hg-btn\" id=\"hgBtn\" aria-expanded=\"false\" aria-controls=\"hgPop\" aria-haspopup=\"dialog\"><svg viewBox=\"0 0 20 20\" width=\"16\" height=\"16\" aria-hidden=\"true\"><rect x=\"2.5\" y=\"3.5\" width=\"15\" height=\"13\" rx=\"2.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><path d=\"M2.5 7.5h15M6.5 2v3M13.5 2v3\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span>Load game</span></button>\n      <div class=\"hg-pop\" id=\"hgPop\" role=\"dialog\" aria-label=\"Load a game\" hidden>\n        <div class=\"hg-top\"><label class=\"vh\" for=\"hgFind\">Search teams</label><input type=\"search\" id=\"hgFind\" placeholder=\"Search teams\" autocomplete=\"off\">\n          <div class=\"hg-day\"><button type=\"button\" id=\"hgPrev\" aria-label=\"Previous day\">\u2039</button><span id=\"hgDay\"></span><button type=\"button\" id=\"hgNext\" aria-label=\"Next day\">\u203a</button></div></div>\n        <div class=\"hg-lg\" id=\"hgLg\" role=\"group\" aria-label=\"League\"><button type=\"button\" data-s=\"all\" aria-pressed=\"true\">All</button><button type=\"button\" data-s=\"nfl\">NFL</button><button type=\"button\" data-s=\"nba\">NBA</button><button type=\"button\" data-s=\"nhl\">NHL</button><button type=\"button\" data-s=\"cfb\">CFB</button><button type=\"button\" data-s=\"cbb\">CBB</button></div>\n        <div class=\"hg-lg hg-x\" role=\"group\" aria-label=\"Your views\"><button type=\"button\" data-s=\"mine\"><span class=\"star\">\u2605</span>My Teams</button><button type=\"button\" data-s=\"comp\"><svg class=\"cup\" viewBox=\"0 0 20 20\" width=\"12\" height=\"12\" aria-hidden=\"true\"><path d=\"M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg>Comp</button></div>\n        <div class=\"hg-list\" id=\"hgList\" aria-live=\"polite\"></div>\n      </div>\n    </div>";
// put the button in the header if the page doesn't have it yet, then wire it up
function init(O){if(!$('hgame')){const nav=document.querySelector('.hnav');if(!nav)return;nav.insertAdjacentHTML('afterbegin',MARKUP)}
const HG={sp:'all',date:GL.today(),res:{},open:false,t:null,run:0,st:{}};const ORD=['nfl','nba','nhl','cfb','cbb'];
 // My Teams (saved on the home page) and Comp: ranked college teams and the top 4 in each pro conference
 const grp=sp=>sp==='cbb'||sp==='cfb'?'college':sp,nrm=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9]+/g,' ').trim();
 const myList=()=>{try{const v=JSON.parse(localStorage.getItem('sa-myteams')||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};let MYT=myList();
 const isMyTeam=(t,sp)=>MYT.some(m=>m.g===grp(sp)&&((m.abbr&&t.abbr&&m.abbr===t.abbr)||(nrm(m.loc)===nrm(t.loc)&&(grp(sp)==='college'||nrm(m.name)===nrm(t.name)))));
 const seedOf=(t,sp)=>{const m=HG.st[sp],x=m&&t.abbr?m.get(t.abbr):null;return x&&x.seed<=4?x:null};
 const isComp=(t,sp)=>grp(sp)==='college'?!!t.rank:!!seedOf(t,sp);
 const keep=(g,sp)=>HG.sp==='mine'?isMyTeam(g.a,sp)||isMyTeam(g.h,sp):HG.sp==='comp'?isComp(g.a,sp)||isComp(g.h,sp):HG.sp==='all'||HG.sp===sp;
 const loadSt=()=>Promise.all(['nba','nfl','nhl'].map(async sp=>{if(HG.st[sp])return;try{HG.st[sp]=await GL.standings(sp)}catch(e){}})).then(()=>{if(HG.open)hgRender()});
 const box=$('hgame'),pop=$('hgPop'),btn=$('hgBtn');
 const show=o=>{if(o===HG.open)return;HG.open=o;pop.hidden=!o;btn.setAttribute('aria-expanded',o);if(o){MYT=myList();loadSt();hgFetch();requestAnimationFrame(()=>{if(!matchMedia('(hover:none)').matches)$('hgFind').focus({preventScroll:true})})}};
 const later=(o,ms)=>{clearTimeout(HG.t);HG.t=setTimeout(()=>show(o),ms)};
 box.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches)later(true,120)});
 box.addEventListener('mouseleave',()=>{if(matchMedia('(hover:hover)').matches&&document.activeElement!==$('hgFind'))later(false,300)});
 btn.addEventListener('click',e=>{e.stopPropagation();clearTimeout(HG.t);show(!HG.open)});
 document.addEventListener('click',e=>{if(HG.open&&!box.contains(e.target))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&HG.open){show(false);btn.focus()}});
 const phCls=(g,sp)=>GL.phase(g,sp);
 function hgRender(){const q=$('hgFind').value.trim().toLowerCase(),L=$('hgList');$('hgDay').textContent=GL.dayLabel(HG.date).replace(/,.*$/,'')==='Today'?'Today':new Date(HG.date+'T20:00Z').toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});
  pop.querySelectorAll('.hg-lg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===HG.sp));
  const lgs=ORD.includes(HG.sp)?[HG.sp]:ORD;let rows=[],busy=false,err=0;
  for(const sp of lgs){const r=HG.res[sp];if(!r){busy=true;continue}if(r.err){err++;continue}for(const g of r.games)if(keep(g,sp)&&GL.matches(g,q))rows.push([sp,g])}
  const rk={in:0,pre:1,post:2};rows.sort((a,b)=>(rk[a[1].st]??1)-(rk[b[1].st]??1)||String(a[1].t).localeCompare(String(b[1].t)));
  const nm=(t,sp)=>esc(GL.PROS.includes(sp)?(t.name||t.loc):(t.loc||t.name));
  const row=([sp,g])=>{const ph=phCls(g,sp),sc=(g.st!=='pre')&&g.a.score!=null,cur=!!(O.current&&O.current()===g.id);
   const when=g.st==='in'?`<span class="hg-st st-${ph}"><i></i>${esc(GL.status(g))}</span>`:g.st==='post'?`<span class="hg-st st-final">Final</span>`:`<span class="hg-st">${esc(new Date(g.t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}</span>`;
   const tm=t=>{const c=isComp(t,sp),s=seedOf(t,sp);return `<span class="${c?'is-comp':''}">${isMyTeam(t,sp)?'<i class="star" title="One of your teams">★</i>':''}${c?'<i class="cup" title="Comp: ranked or top 4 in its conference"><svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></i>':''}${t.rank?`<b>${t.rank}</b>`:''}${nm(t,sp)}${t.rec?`<span class="hg-rec">${esc(t.rec)}</span>`:''}${s?`<small>${esc(s.conf)} #${s.seed}</small>`:''}${sc?`<em>${t.score}</em>`:''}</span>`};
   return `<button type="button" class="hg-row ph-${ph}${cur?' on':''}" data-s="${sp}" data-id="${esc(g.id)}"><span class="hg-lgt">${GL.NAME[sp]}</span><span class="hg-tm">${tm(g.a)}${tm(g.h)}</span>${when}</button>`};
  L.innerHTML=rows.length?rows.slice(0,80).map(row).join('')+(rows.length>80?`<p class="hg-more">${rows.length-80} more. Search to narrow it down.</p>`:''):`<p class="hg-none">${busy?'Loading games…':err===lgs.length?esc(GL.offline()):q?'No team matches that search.':HG.sp==='mine'?(MYT.length?'None of your teams play on this day.':'No teams yet. Add them under My Teams on the home page.'):HG.sp==='comp'?'No ranked or top-4 teams play on this day.':'No games on this day.'}</p>`;
  if(busy&&rows.length)L.insertAdjacentHTML('beforeend','<p class="hg-none">Loading more…</p>')}
 async function hgFetch(){const run=++HG.run;hgRender();await Promise.all(ORD.map(async sp=>{if(HG.res[sp])return;try{HG.res[sp]=await GL.fetchDay(sp,HG.date)}catch(e){HG.res[sp]={err:true,games:[]}}if(run===HG.run)hgRender()}))}
 const day=n=>{HG.date=GL.shiftDay(HG.date,n);HG.res={};hgFetch()};
 $('hgPrev').addEventListener('click',()=>day(-1));$('hgNext').addEventListener('click',()=>day(1));
 $('hgFind').addEventListener('input',hgRender);
 $('hgFind').addEventListener('keydown',e=>{if(e.key==='Enter'){const r=$('hgList').querySelector('.hg-row');if(r){e.preventDefault();r.click()}}});
 pop.querySelector('.hg-x').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b){HG.sp=HG.sp===b.dataset.s?'all':b.dataset.s;hgRender();$('hgFind').focus()}});
 $('hgLg').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b){HG.sp=b.dataset.s;hgRender();$('hgFind').focus()}});
 $('hgList').addEventListener('click',e=>{const b=e.target.closest('.hg-row');if(!b)return;const r=HG.res[b.dataset.s],g=r&&r.games.find(x=>x.id===b.dataset.id);if(!g)return;
  show(false);$('hgFind').value='';O.onPick(g,b.dataset.s,HG.date)});
}
return{init}})();
