// Sports Algo: the League Standings section (home page and team page). Every team by conference with its record,
// a search across all five team leagues, and every team name opens its schedule page (team.html).
// A menu on the left picks the season (this one and the two before, named the way each league names them).
// SDW.mount(sectionElement, {sp, season, hl: team id to highlight, mine: (row, sp) => bool, lazy: true}) → {load, setLeague, setSeason}
const SDW=(()=>{
const esc=GL.esc;
const LG=[['nfl','NFL'],['nba','NBA'],['nhl','NHL'],['mlb','MLB'],['cfb','CFB'],['cbb','CBB'],['f1','F1']];
// F1 runs by calendar year (the season ends in December); its standings come from js/core/f1.js
const SNOW=sp=>{if(sp!=='f1')return GL.seasonNow(sp);const d=new Date();return d.getMonth()>=1?d.getFullYear():d.getFullYear()-1},SLAB=(sp,y)=>sp==='f1'?String(y):GL.seasonLabel(sp,y);
const head=sp=>sp==='mlb'?['W-L','GB']:sp==='nhl'?['W-L-OT','PTS']:sp==='nba'||sp==='nfl'?['W-L','Conf']:['W-L','Streak'];
const nrm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ICON='<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m13 13 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let IDX=null;
const index=()=>IDX||(IDX=GL.allTeams().then(a=>a.map(t=>Object.assign(t,{k:[nrm(t.disp),nrm(t.loc),nrm(t.name),nrm(t.abbr)]}))));
// best matches first: the abbreviation exactly, then names that start with the search, then a word that does, then anywhere
function find(all,q){q=nrm(q);if(!q)return[];const ord=sp=>LG.findIndex(x=>x[0]===sp);
 return all.map(t=>{const[d,l,n,a]=t.k;let s=a===q?0:d.startsWith(q)||l.startsWith(q)?1:(' '+d+' ').includes(' '+q)||n.startsWith(q)?2:d.includes(q)||a.startsWith(q)?3:9;return[s,t]})
  .filter(x=>x[0]<9).sort((x,y)=>x[0]-y[0]||ord(x[1].sp)-ord(y[1].sp)||x[1].disp.localeCompare(y[1].disp)).slice(0,12).map(x=>x[1])}

// NBA "whole league": both conferences in one table, by record (win %, then more wins, then fewer losses).
// Each row keeps its conference and its place there (for the hover card); gb = games behind the league leader.
const wl=r=>{const m=String(r.rec||'').match(/(\d+)\s*[-–]\s*(\d+)/);return m?[+m[1],+m[2]]:[0,0]};
function wholeLeague(confs){const all=[];(confs||[]).forEach(c=>(c.rows||[]).forEach((r,i)=>{const[w,l]=wl(r);all.push({r,c,i,w,l,p:w+l?w/(w+l):0})}));
 all.sort((a,b)=>b.p-a.p||b.w-a.w||a.l-b.l||String(a.r.disp).localeCompare(String(b.r.disp)));const t=all[0];
 all.forEach(x=>{x.gb=t?((t.w-x.w)+(x.l-t.l))/2:0});return all}
const WK='sa-sd-nba-whole',wGet=()=>{try{return localStorage.getItem(WK)==='1'}catch(e){return false}},wSet=v=>{try{localStorage.setItem(WK,v?'1':'0')}catch(e){}};
// ---- the hover card: a team row grows to show its logo, full name, record and splits ----
const CL={x:'Clinched playoffs',y:'Clinched division',z:'Clinched top seed',w:'Clinched wild card',e:'Eliminated','*':'Clinched top seed'};
// numbers come back from the cache as null where ESPN had none (JSON turns NaN into null), and isFinite(null) is true
const ok=n=>typeof n==='number'&&isFinite(n),pg=(n,d)=>ok(n)?(d?n.toFixed(1):String(n)):'';
function card(r,sp,c,i,rk,hex,season){const col=sp==='cbb'||sp==='cfb',sc=sp==='nhl'?['GF','GA']:sp==='mlb'?['RS','RA']:['PF','PA'];
 const per=ok(r.apf)&&ok(r.apa)?`${pg(r.apf,1)} – ${pg(r.apa,1)}`:'',tot=ok(r.pf)&&ok(r.pa)?`${r.pf} – ${r.pa}`:'';
 const st=[['Home',r.home],['Away',r.road],['Last 10',r.l10],['Streak',r.strk],['Conf',sp==='mlb'?'':r.conf],[sp==='mlb'?'Division':'Div',r.div],
  [`${sc[0]} – ${sc[1]}${per?' / game':''}`,per||tot],['Diff',r.diff&&r.diff!=='0'?r.diff:''],
  [sp==='mlb'?'Games back':'',sp==='mlb'&&r.gb&&r.gb!=='-'?r.gb:''],[sp==='nhl'?'Points':'',sp==='nhl'&&ok(r.pts)?r.pts:'']].filter(x=>x[0]&&x[1]!==''&&x[1]!=null);
 const cl=CL[String(r.clinch||'').trim().toLowerCase()]||'',ord=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
 const sub=[`${ord(i+1)} in ${/^(Eastern|Western)$/.test(c.name)?'the '+c.name+' Conference':c.name}`,rk?`AP #${rk}`:'',cl].filter(Boolean).map(esc).join(' · ');
 return `<tr class="sd-xr" aria-hidden="true" data-id="${esc(r.id)}" style="--tc:${esc(hex||'var(--mark)')}"><td colspan="4"><div class="sd-xw"><div><div class="sd-x">
  ${r.logo?`<img class="sd-xl" src="${esc(r.logo)}" alt="" width="46" height="46" loading="lazy" onerror="this.remove()">`:`<i class="sd-xl sd-xl0"></i>`}
  <div class="sd-xm"><p class="sd-xs">${sub}</p>
  ${st.length?`<dl class="sd-xd">${st.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}
  ${season||!r.id?'':`<p class="sd-xg" data-sp="${esc(sp)}"></p>`}</div></div></div></div></td></tr>`}
// a card that can't be drawn must never stop the standings from showing
const safeCard=(...a)=>{try{return card(...a)}catch(e){console.warn('standings card',e);return ''}};
// last and next game, fetched once the pointer rests on a team (current season only)
const SG=new Map(),ptFmt=(t,o)=>new Date(t).toLocaleString('en-US',Object.assign({timeZone:'America/Los_Angeles'},o));
function gameLine(sp,id,el){if(!el||el.dataset.done)return;el.dataset.done='1';
 const k=sp+':'+id,p=SG.get(k)||GL.teamSchedule(sp,id);SG.set(k,p);
 p.then(v=>{const g=(v&&v.games)||[],now=Date.now(),last=[...g].reverse().find(x=>x.done),nx=g.find(x=>!x.done&&!x.canc&&Date.parse(x.t)>now-4*36e5);
  const vs=x=>`${x.neutral?'vs':x.home?'vs':'@'} ${esc(x.opp.abbr||x.opp.disp||'TBD')}`;
  const a=last?`<span><em>Last</em> <b class="${last.res==='W'?'sd-w':last.res==='L'?'sd-l':''}">${last.res}</b> ${last.us}-${last.them}${last.ot?' (OT)':''} ${vs(last)}</span>`:'';
  const b=nx?`<span><em>${nx.st==='in'?'Live':'Next'}</em> ${vs(nx)} · ${esc(ptFmt(nx.t,{weekday:'short',month:'short',day:'numeric'}))}${nx.tbd||nx.st==='in'?'':' '+esc(ptFmt(nx.t,{hour:'numeric',minute:'2-digit'}))+' PT'}</span>`:'';
  el.innerHTML=a+b||'<span>No games left this season.</span>'}).catch(()=>{el.textContent=''})}

function mount(root,o={}){
 const S={sp:o.sp&&LG.some(x=>x[0]===o.sp)?o.sp:'nfl',view:'st',whole:wGet(),run:0,hl:o.hl?String(o.hl):null,sel:-1,res:[],back:0};
 // the season as how many back from this one (0, 1 or 2), so switching leagues keeps "last season"
 if(o.season){const b=SNOW(S.sp)-(+o.season);if(b>0&&b<=2)S.back=b}
 const yr=()=>SNOW(S.sp)-S.back,sea=()=>S.back?yr():undefined;
 root.innerHTML=`<div class="sd-h"><h2>League Standings</h2>
  <div class="sd-find">${ICON}<input type="search" placeholder="Find any team: NFL, NBA, NHL, MLB, CFB, CBB" autocomplete="off" spellcheck="false" aria-label="Find a team in any league" aria-expanded="false" role="combobox" aria-autocomplete="list"><div class="sd-res" role="listbox" hidden></div></div>
  <nav class="sd-lg" aria-label="Standings league">${LG.map(([k,n])=>`<button type="button" data-s="${k}" aria-pressed="${k===S.sp}">${n}</button>`).join('')}</nav></div>
  <div class="sd-body"><nav class="sd-side" aria-label="Season"></nav><div class="sd-main"><div class="sd-bar"><div class="pf-seg sd-vw" role="group" aria-label="View" hidden></div><div class="pf-seg sd-lay" role="group" aria-label="Group NBA standings" hidden></div></div><p class="cap sd-msg" aria-live="polite"></p><div class="sd-grid"></div></div></div>`;
 const q=s=>root.querySelector(s),vw=q('.sd-vw'),lay=q('.sd-lay'),msg=q('.sd-msg'),out=q('.sd-grid'),inp=q('.sd-find input'),box=q('.sd-res'),nav=q('.sd-lg'),side=q('.sd-side');
 const sideHTML=()=>{const now=SNOW(S.sp),nm=S.sp==='f1'?'F1':GL.NAME[S.sp]||S.sp.toUpperCase();side.innerHTML=`<p class="sd-st">${esc(nm)} seasons</p>`+[0,1,2].map(b=>`<button type="button" data-b="${b}" aria-pressed="${b===S.back}"><b>${esc(SLAB(S.sp,now-b))}</b><span>${b?'Final standings':'This season'}</span></button>`).join('')+'<div class="sd-jump" hidden></div>'};
 // the views a league has: standings, college rankings, the playoff bracket
 const VIEWS=sp=>[['st','Standings'],...(sp==='cbb'||sp==='cfb')&&typeof RK!=='undefined'?[['rk','Rankings']]:[],...typeof PO!=='undefined'&&PO.SUPPORTED.includes(sp)?[['po','Playoff bracket']]:[]];
 const vwHTML=()=>{const V=VIEWS(S.sp);if(!V.some(v=>v[0]===S.view))S.view='st';vw.hidden=V.length<2;vw.innerHTML=V.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${k===S.view}">${t}</button>`).join('');
  // NBA standings: by conference, or the whole league in one table by record
  lay.hidden=!(S.sp==='nba'&&S.view==='st');lay.innerHTML=[[0,'By conference'],[1,'Whole league']].map(([k,t])=>`<button type="button" data-w="${k}" aria-pressed="${!!k===S.whole}"${k?' title="All 30 teams in one table, ranked by record"':''}>${t}</button>`).join('')};
 // college: a list of the conferences under the seasons, to jump straight to one
 const jumpHTML=confs=>{const j=side.querySelector('.sd-jump');if(!j)return;const on=(S.sp==='cbb'||S.sp==='cfb')&&confs&&confs.length>1;j.hidden=!on;
  j.innerHTML=on?`<p class="sd-st">Jump to a conference</p>${confs.map((c,i)=>`<button type="button" data-ci="${i}">${esc(c.name.replace(/ Conference$/,''))}</button>`).join('')}`:''};

 async function load(){sideHTML();const sp=S.sp,run=++S.run,season=sea(),label=SLAB(sp,yr());msg.textContent='Loading standings…';out.innerHTML='<div class="sd-skel"></div><div class="sd-skel"></div>';
  out.onclick=null;vwHTML();jumpHTML(null);
  if(sp==='f1'){loadF1(run,season,label);return}
  if(S.view==='po'){loadPO(run,season,label);return}
  if(S.view==='rk'){loadRK(run,season,label);return}
  let confs,ap=new Map();try{[confs,ap]=await Promise.all([GL.standingsFull(sp,season),GL.apRanks(sp,season).catch(()=>new Map())])}catch(e){if(run===S.run){msg.textContent="Couldn't reach ESPN for standings. Try again in a minute.";out.innerHTML=''}return}
  if(run!==S.run)return;
  if(!confs.length){msg.textContent='No standings yet for this league.';out.innerHTML='';return}
  const col=sp==='cbb'||sp==='cfb',teams=confs.reduce((n,c)=>n+c.rows.length,0),h=head(sp);
  const nComp=col?confs.reduce((n,c)=>n+c.rows.filter(r=>ap.has(r.id)).length,0):confs.reduce((n,c)=>n+c.rows.filter(r=>r.comp).length,0);
  msg.innerHTML=`<b class="sd-sl">${esc(label)}${season?' final':''}</b> ${teams} teams in ${confs.length} conference${confs.length>1?'s':''}. Records from ESPN. Click a team for its ${esc(label)} schedule. <em class="c2c">C</em> Comp: ${col?`ranked in the${season?' final':''} AP Top 25${ap.size?'':' (rankings unavailable right now)'}`:`top 4 by record in its conference, plus ties with 4th`} (${nComp}).${o.mine?' ★ your teams.':''}`;
  const mine=r=>!!(o.mine&&o.mine({abbr:r.abbr,loc:r.loc,name:r.name},sp));
  // the highlighted team's conference first, so it's on screen
  const list=S.hl?[...confs].sort((a,b)=>(b.rows.some(r=>r.id===S.hl)?1:0)-(a.rows.some(r=>r.id===S.hl)?1:0)):confs;jumpHTML(list);
  const W=sp==='nba'&&S.whole?wholeLeague(confs):null;
  if(W){jumpHTML(null);msg.innerHTML=msg.innerHTML.replace(/ in \d+ conferences?/,', both conferences in one table by record (win %). GB = games behind the league leader');
   out.innerHTML=`<div class="sd-c sd-whole" style="--i:0"><h3>NBA · Whole league</h3><table><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">W-L</th><th scope="col">GB</th></tr></thead><tbody>${W.map((x,k)=>row(x.r,x.c,x.i,k,x.gb)).join('')}</tbody></table></div>`;return}
  out.innerHTML=list.map((c,ci)=>`<div class="sd-c" data-ci="${ci}" style="--i:${Math.min(ci,8)}"><h3>${esc(c.name)}</h3><table><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">${h[0]}</th><th scope="col">${h[1]}</th></tr></thead><tbody>${c.rows.map((r,i)=>row(r,c,i,i)).join('')}</tbody></table></div>`).join('')
  // one team row and its hover card; i = place in its conference, n = place in this table, gb set only in the whole-league table
  function row(r,c,i,n,gb){const whole=gb!=null,rk=col?ap.get(r.id):null,cmp=col?!!rk:!!r.comp,hex=GL.teamHex({loc:r.loc,name:r.name,abbr:r.abbr},sp,null),me=S.hl&&r.id===S.hl;
   return `<tr class="sd-row ${mine(r)?'me ':''}${cmp?'cmp ':''}${me?'hl':''}" style="--tc:${esc(hex||'var(--mark)')}" data-id="${esc(r.id)}"${me?' aria-current="true"':''}><td>${n+1}</td><td><span class="sd-tn"><i class="sd-sw" style="background:${esc(hex||'var(--line)')}"></i>${mine(r)?'<b class="gm-star">★</b>':''}${rk?`<b class="cg-rk">${rk}</b>`:''}${r.id?`<a class="sd-nm" href="${esc(GL.teamUrl(sp,r.id,season))}" title="${esc(r.disp)}: ${esc(label)} schedule">${esc(col?r.loc||r.disp:r.disp)}</a>`:`<span class="sd-nm">${esc(col?r.loc||r.disp:r.disp)}</span>`}${cmp?`<em class="c2c" title="${col?`Comp: AP #${rk}`:`Comp: top 4 by record in the ${esc(c.name)}${i>=4?' (tied with 4th)':''}`}">C</em>`:''}${whole?`<em class="sd-cf" title="${esc(c.name)} Conference">${esc(String(c.name).charAt(0))}</em>`:''}</span></td><td>${esc(r.rec)}</td><td>${esc(whole?(gb?String(gb):'—'):sp==='mlb'?(r.gb==='-'||r.gb===''||r.gb==='0'?'—':r.gb):sp==='nhl'?(isFinite(r.pts)?String(r.pts):''):sp==='nba'||sp==='nfl'?r.conf:r.strk)}</td></tr>`+safeCard(r,sp,c,i,rk,hex,season)}}
 // F1: drivers and constructors with their hover cards (js/core/f1.js)
 async function loadF1(run,season,label){if(typeof F1==='undefined'){msg.textContent='F1 standings aren\'t on this page.';out.innerHTML='';return}
  let s;try{s=await F1.standings(season)}catch(e){if(run===S.run){msg.textContent="Couldn't reach ESPN for F1 standings. Try again in a minute.";out.innerHTML=''}return}
  if(run!==S.run)return;if(!s||!s.drivers||!s.drivers.length){msg.textContent='No F1 standings for this season.';out.innerHTML='';return}
  msg.innerHTML=`<b class="sd-sl">${esc(label)}${F1.final(s)?' final':''}</b> ${s.drivers.length} drivers and ${s.teams.length} constructors${F1.final(s)?'':`, after ${s.done} of ${s.total} races`}. Points from ESPN${s.ext?'; teams, wins and podiums from Jolpica, photos from OpenF1':''}. Rest the pointer on a driver or team for their card. <a href="f1.html${s.year?'?y='+esc(s.year):''}">Calendar, championship by round and each driver's season ›</a>`;
  out.innerHTML=`<div class="sd-f1">${F1.standingsHTML(s,{bare:true})}</div>`}
 // the playoff bracket for the season (js/core/playoffs.js)
 async function loadPO(run,season,label){msg.textContent='Loading the playoff bracket…';
  let b;try{b=await PO.load(S.sp,yr(),{path:GL.STF[S.sp],final:!!season})}catch(e){if(run===S.run){msg.textContent="Couldn't reach ESPN for the playoff games. Try again in a minute.";out.innerHTML=''}return}
  if(run!==S.run)return;const sp=S.sp,n=b.rounds.reduce((k,c)=>k+c.ms.length,0);
  msg.innerHTML=`<b class="sd-sl">${esc(label)} playoffs</b> ${n?`${b.rounds.length} rounds, ${n} ${sp==='nfl'||sp==='cfb'||sp==='cbb'?'games':'series'}${b.champ?`. Champion: ${esc(sp==='cbb'||sp==='cfb'?b.champ.loc||b.champ.name:b.champ.name)}`:''}. Games from ESPN. Rest the pointer on a matchup for each game's score; click a team for its ${esc(label)} schedule.`:''}`;
  out.innerHTML=`<div class="sd-po">${PO.html(b,sp,{teamUrl:id=>GL.teamUrl(sp,id,season),empty:season?'ESPN has no playoff games for this season.':'No playoff games yet this season.'})}</div>`}
 // college rankings for the season (js/core/rankings.js): one poll at a time
 async function loadRK(run,season,label){msg.textContent='Loading the rankings…';
  let P;try{P=await RK.load(GL.STF[S.sp],season)}catch(e){if(run===S.run){msg.textContent="Couldn't reach ESPN for the rankings. Try again in a minute.";out.innerHTML=''}return}
  if(run!==S.run)return;const sp=S.sp;if(!P.some(p=>p.type===S.poll))S.poll=P[0]&&P[0].type;
  const draw=()=>{const p=P.find(x=>x.type===S.poll);
   msg.innerHTML=p?`<b class="sd-sl">${esc(label)}${season?' final':''}</b> ${esc(p.name)}${p.when?`, ${esc(p.when)}`:''}. From ESPN. Click a team for its ${esc(label)} schedule.`:'No rankings from ESPN for this season.';
   out.innerHTML=`<div class="sd-rk">${P.length>1?`<div class="pf-seg sd-polls" role="group" aria-label="Poll">${P.map(x=>`<button type="button" data-p="${esc(x.type)}" aria-pressed="${x.type===S.poll}">${esc(x.short)}</button>`).join('')}</div>`:''}${RK.html(p,{teamUrl:id=>GL.teamUrl(sp,id,season)})}</div>`};
  draw();out.onclick=e=>{const b=e.target.closest('.sd-polls button[data-p]');if(b){S.poll=b.dataset.p;draw()}}}
 lay.addEventListener('click',e=>{const b=e.target.closest('button[data-w]');if(!b||!!+b.dataset.w===S.whole)return;S.whole=!!+b.dataset.w;wSet(S.whole);load()});
 vw.addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b&&b.dataset.v!==S.view){S.view=b.dataset.v;out.onclick=null;load()}});
 side.addEventListener('click',e=>{const b=e.target.closest('.sd-jump button[data-ci]');if(!b)return;const c=out.querySelector(`.sd-c[data-ci="${b.dataset.ci}"]`);if(!c)return;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;c.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});c.classList.remove('sd-flash');void c.offsetWidth;c.classList.add('sd-flash')});
 function setLeague(sp){S.sp=sp;[...nav.children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===sp));load()}
 function setSeason(year){const b=SNOW(S.sp)-(+year||SNOW(S.sp));S.back=b>0&&b<=2?b:0;load()}
 nav.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b)setLeague(b.dataset.s)});
 let ht=0;const rest=e=>{const tr=e.target.closest&&e.target.closest('tr.sd-row,tr.sd-xr');clearTimeout(ht);if(!tr||!tr.dataset.id)return;
  ht=setTimeout(()=>{const x=tr.classList.contains('sd-xr')?tr:tr.nextElementSibling,el=x&&x.querySelector('.sd-xg');if(el)gameLine(el.dataset.sp,tr.dataset.id,el)},180)};
 out.addEventListener('mouseover',rest);out.addEventListener('focusin',rest);
 side.addEventListener('click',e=>{const b=e.target.closest('button[data-b]');if(b&&+b.dataset.b!==S.back){S.back=+b.dataset.b;load()}});

 // ---- the search: every team in every league ----
 const open=v=>{box.hidden=!v;inp.setAttribute('aria-expanded',!!v);root.classList.toggle('sd-searching',!!v)};
 const paint=()=>{box.innerHTML=S.res.length?S.res.map((t,i)=>{const hex=GL.teamHex({loc:t.loc,name:t.name,abbr:t.abbr},t.sp,null);
   return `<a role="option" class="sd-r${i===S.sel?' on':''}" aria-selected="${i===S.sel}" href="${esc(GL.teamUrl(t.sp,t.id))}" style="--tc:${esc(hex||'var(--line)')}"><b class="sd-rl">${esc(GL.NAME[t.sp]||t.sp.toUpperCase())}</b><i class="sd-sw"></i><span class="sd-rn">${esc(t.disp)}</span><span class="sd-rm">${esc(t.conf)}${t.rec?` · ${esc(t.rec)}`:''}</span></a>`}).join('')
  :`<p class="sd-none">${inp.value.trim()?'No team matches that.':'Type a team, city or abbreviation.'}</p>`};
 let tm=0;
 async function search(){const v=inp.value;if(!v.trim()){S.res=[];S.sel=-1;open(false);return}
  open(true);if(!IDX)box.innerHTML='<p class="sd-none">Loading every league…</p>';
  const all=await index();if(inp.value!==v)return;S.res=find(all,v);S.sel=S.res.length?0:-1;paint()}
 inp.addEventListener('focus',()=>{index();if(inp.value.trim())search()});
 inp.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(search,80)});
 inp.addEventListener('keydown',e=>{if(box.hidden&&e.key!=='Enter')return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=S.res.length;if(!n)return;S.sel=(S.sel+(e.key==='ArrowDown'?1:-1)+n)%n;paint();const a=box.querySelector('.on');a&&a.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'){e.preventDefault();const t=S.res[Math.max(0,S.sel)];if(t)location.href=GL.teamUrl(t.sp,t.id)}
  else if(e.key==='Escape'){open(false);inp.blur()}});
 document.addEventListener('click',e=>{if(!root.querySelector('.sd-find').contains(e.target))open(false)});

 if(o.lazy&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();load()}},{rootMargin:'400px'});io.observe(root)}else load();
 sideHTML();return{load,setLeague,setSeason}}
return{mount,find,LG,card,wholeLeague}})();
if(typeof module!=='undefined')module.exports={SDW};
