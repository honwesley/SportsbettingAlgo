// Sports Algo: the League Standings section (home page and team page). Every team by conference with its record,
// a search across all five team leagues, and every team name opens its schedule page (team.html).
// A menu on the left picks the season (this one and the two before, named the way each league names them).
// SDW.mount(sectionElement, {sp, season, hl: team id to highlight, mine: (row, sp) => bool, lazy: true}) → {load, setLeague, setSeason}
const SDW=(()=>{
const esc=GL.esc;
const LG=[['nfl','NFL'],['nba','NBA'],['nhl','NHL'],['mlb','MLB'],['cfb','CFB'],['cbb','CBB']];
const head=sp=>sp==='mlb'?['W-L','GB']:sp==='nhl'?['W-L-OT','PTS']:sp==='nba'||sp==='nfl'?['W-L','Conf']:['W-L','Streak'];
const nrm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ICON='<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m13 13 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let IDX=null;
const index=()=>IDX||(IDX=GL.allTeams().then(a=>a.map(t=>Object.assign(t,{k:[nrm(t.disp),nrm(t.loc),nrm(t.name),nrm(t.abbr)]}))));
// best matches first: the abbreviation exactly, then names that start with the search, then a word that does, then anywhere
function find(all,q){q=nrm(q);if(!q)return[];const ord=sp=>LG.findIndex(x=>x[0]===sp);
 return all.map(t=>{const[d,l,n,a]=t.k;let s=a===q?0:d.startsWith(q)||l.startsWith(q)?1:(' '+d+' ').includes(' '+q)||n.startsWith(q)?2:d.includes(q)||a.startsWith(q)?3:9;return[s,t]})
  .filter(x=>x[0]<9).sort((x,y)=>x[0]-y[0]||ord(x[1].sp)-ord(y[1].sp)||x[1].disp.localeCompare(y[1].disp)).slice(0,12).map(x=>x[1])}

function mount(root,o={}){
 const S={sp:o.sp&&LG.some(x=>x[0]===o.sp)?o.sp:'nfl',run:0,hl:o.hl?String(o.hl):null,sel:-1,res:[],back:0};
 // the season as how many back from this one (0, 1 or 2), so switching leagues keeps "last season"
 if(o.season){const b=GL.seasonNow(S.sp)-(+o.season);if(b>0&&b<=2)S.back=b}
 const yr=()=>GL.seasonNow(S.sp)-S.back,sea=()=>S.back?yr():undefined;
 root.innerHTML=`<div class="sd-h"><h2>League Standings</h2>
  <div class="sd-find">${ICON}<input type="search" placeholder="Find any team: NFL, NBA, NHL, MLB, CFB, CBB" autocomplete="off" spellcheck="false" aria-label="Find a team in any league" aria-expanded="false" role="combobox" aria-autocomplete="list"><div class="sd-res" role="listbox" hidden></div></div>
  <nav class="sd-lg" aria-label="Standings league">${LG.map(([k,n])=>`<button type="button" data-s="${k}" aria-pressed="${k===S.sp}">${n}</button>`).join('')}</nav></div>
  <div class="sd-body"><nav class="sd-side" aria-label="Season"></nav><div class="sd-main"><p class="cap sd-msg" aria-live="polite"></p><div class="sd-grid"></div></div></div>`;
 const q=s=>root.querySelector(s),msg=q('.sd-msg'),out=q('.sd-grid'),inp=q('.sd-find input'),box=q('.sd-res'),nav=q('.sd-lg'),side=q('.sd-side');
 const sideHTML=()=>{const now=GL.seasonNow(S.sp),nm=GL.NAME[S.sp]||S.sp.toUpperCase();side.innerHTML=`<p class="sd-st">${esc(nm)} seasons</p>`+[0,1,2].map(b=>`<button type="button" data-b="${b}" aria-pressed="${b===S.back}"><b>${esc(GL.seasonLabel(S.sp,now-b))}</b><span>${b?'Final standings':'This season'}</span></button>`).join('')};

 async function load(){sideHTML();const sp=S.sp,run=++S.run,season=sea(),label=GL.seasonLabel(sp,yr());msg.textContent='Loading standings…';out.innerHTML='<div class="sd-skel"></div><div class="sd-skel"></div>';
  let confs,ap=new Map();try{[confs,ap]=await Promise.all([GL.standingsFull(sp,season),GL.apRanks(sp,season).catch(()=>new Map())])}catch(e){if(run===S.run){msg.textContent="Couldn't reach ESPN for standings. Try again in a minute.";out.innerHTML=''}return}
  if(run!==S.run)return;
  if(!confs.length){msg.textContent='No standings yet for this league.';out.innerHTML='';return}
  const col=sp==='cbb'||sp==='cfb',teams=confs.reduce((n,c)=>n+c.rows.length,0),h=head(sp);
  const nComp=col?confs.reduce((n,c)=>n+c.rows.filter(r=>ap.has(r.id)).length,0):confs.reduce((n,c)=>n+c.rows.filter(r=>r.comp).length,0);
  msg.innerHTML=`<b class="sd-sl">${esc(label)}${season?' final':''}</b> ${teams} teams in ${confs.length} conference${confs.length>1?'s':''}. Records from ESPN. Click a team for its ${esc(label)} schedule. <em class="c2c">C</em> Comp: ${col?`ranked in the${season?' final':''} AP Top 25${ap.size?'':' (rankings unavailable right now)'}`:`top 4 by record in its conference, plus ties with 4th`} (${nComp}).${o.mine?' ★ your teams.':''}`;
  const mine=r=>!!(o.mine&&o.mine({abbr:r.abbr,loc:r.loc,name:r.name},sp));
  // the highlighted team's conference first, so it's on screen
  const list=S.hl?[...confs].sort((a,b)=>(b.rows.some(r=>r.id===S.hl)?1:0)-(a.rows.some(r=>r.id===S.hl)?1:0)):confs;
  out.innerHTML=list.map((c,ci)=>`<div class="sd-c" style="--i:${Math.min(ci,8)}"><h3>${esc(c.name)}</h3><table><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">${h[0]}</th><th scope="col">${h[1]}</th></tr></thead><tbody>${c.rows.map((r,i)=>{const rk=col?ap.get(r.id):null,cmp=col?!!rk:!!r.comp,hex=GL.teamHex({loc:r.loc,name:r.name,abbr:r.abbr},sp,null),me=S.hl&&r.id===S.hl;
   return `<tr class="${mine(r)?'me ':''}${cmp?'cmp ':''}${me?'hl':''}"${me?' aria-current="true"':''}><td>${i+1}</td><td><span class="sd-tn"><i class="sd-sw" style="background:${esc(hex||'var(--line)')}"></i>${mine(r)?'<b class="gm-star">★</b>':''}${rk?`<b class="cg-rk">${rk}</b>`:''}${r.id?`<a class="sd-nm" href="${esc(GL.teamUrl(sp,r.id,season))}" title="${esc(r.disp)}: ${esc(label)} schedule">${esc(col?r.loc||r.disp:r.disp)}</a>`:`<span class="sd-nm">${esc(col?r.loc||r.disp:r.disp)}</span>`}${cmp?`<em class="c2c" title="${col?`Comp: AP #${rk}`:`Comp: top 4 by record in the ${esc(c.name)}${i>=4?' (tied with 4th)':''}`}">C</em>`:''}</span></td><td>${esc(r.rec)}</td><td>${esc(sp==='mlb'?(r.gb==='-'||r.gb===''||r.gb==='0'?'—':r.gb):sp==='nhl'?(isFinite(r.pts)?String(r.pts):''):sp==='nba'||sp==='nfl'?r.conf:r.strk)}</td></tr>`}).join('')}</tbody></table></div>`).join('')}
 function setLeague(sp){S.sp=sp;[...nav.children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===sp));load()}
 function setSeason(year){const b=GL.seasonNow(S.sp)-(+year||GL.seasonNow(S.sp));S.back=b>0&&b<=2?b:0;load()}
 nav.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b)setLeague(b.dataset.s)});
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
return{mount,find,LG}})();
if(typeof module!=='undefined')module.exports={SDW};
