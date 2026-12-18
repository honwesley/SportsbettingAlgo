// Sports Algo: a team's page (team.html?sp=nba&id=2). The record, streak and splits; every game of the season as a
// row: played games with the score, games still to come with DraftKings' moneyline, spread and total once they're
// posted. A row opens that game in the lab, an opponent's name opens its own schedule, and the league's standings
// (with a search across every league) sit at the bottom.
{
const $=id=>document.getElementById(id),esc=GL.esc;

// ---------- header menu and theme (shared settings with the other pages, localStorage 'lll') ----------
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

// ---------- which team ----------
const P=new URLSearchParams(location.search),SP=String(P.get('sp')||'').toLowerCase(),ID=String(P.get('id')||'');
const OK=!!(GL.STF[SP]&&ID),COL=SP==='cbb'||SP==='cfb',NAME=GL.NAME[SP]||SP.toUpperCase();
const TZ='America/Los_Angeles',F=o=>new Intl.DateTimeFormat('en-US',Object.assign({timeZone:TZ},o));
const fDow=F({weekday:'short'}),fMD=F({month:'short',day:'numeric'}),fMon=F({month:'long',year:'numeric'}),fTime=F({hour:'numeric',minute:'2-digit'}),fFull=F({weekday:'long',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const LINE_DAYS=8; // lines are fetched for games in the next 8 days (books post them a few days out)
const V={d:null,f:'all',w:'',lines:new Map(),confOf:new Map(),opening:null,season:+P.get('season')||0,cur:0};
// seasons: this one and the two before. ESPN names a basketball/hockey season by the year it ends (2027 = 2026-27)
const seaLabel=y=>GL.seasonLabel(SP,y);
const past=()=>!!(V.d&&V.d.year&&V.d.cur&&V.d.year<V.d.cur);
const tUrl=id=>GL.teamUrl(SP,id,V.season||undefined);

// ---------- the season's numbers ----------
// NBA: conference games aren't worth tagging (every team plays its conference all season)
const NOCONF=SP==='nba'||SP==='mlb';
const isConf=g=>!NOCONF&&(g.conf===true||(g.conf!==false&&!!V.confOf.get(ID)&&V.confOf.get(ID)===V.confOf.get(g.opp.id)));
const otl=g=>SP==='nhl'&&g.res==='L'&&g.ot;
function rec(list){let w=0,l=0,t=0,o=0;for(const g of list){if(g.res==='W')w++;else if(g.res==='T')t++;else if(otl(g))o++;else if(g.res==='L')l++}
 return SP==='nhl'?`${w}-${l}-${o}`:`${w}-${l}${t?'-'+t:''}`}
function stats(G){const done=G.filter(g=>g.done),now=Date.now();
 let sk='',n=0;for(let i=done.length-1;i>=0;i--){const r=done[i].res==='T'?'T':done[i].res==='W'?'W':'L';if(!sk)sk=r;if(r!==sk)break;n++}
 const avg=k=>done.length?done.reduce((s,g)=>s+g[k],0)/done.length:NaN;
 return{done,streak:sk?sk+n:'',sk,n,
  home:rec(done.filter(g=>g.home&&!g.neutral)),away:rec(done.filter(g=>!g.home&&!g.neutral)),neu:done.some(g=>g.neutral)?rec(done.filter(g=>g.neutral)):'',
  conf:V.confOf.get(ID)&&!NOCONF?rec(done.filter(isConf)):'',l10:rec(done.slice(-10)),pf:avg('us'),pa:avg('them'),
  next:G.find(g=>!g.done&&!g.canc&&(g.st==='in'||Date.parse(g.t)>now-5*36e5)),left:G.filter(g=>!g.done&&!g.canc).length}}

// ---------- pieces ----------
const oppName=o=>COL?(o.loc||o.disp||o.nick):(o.disp||`${o.loc} ${o.name}`.trim());
const hexOf=t=>GL.teamHex({loc:t.loc,name:t.name,abbr:t.abbr},SP,null)||'var(--line)';
const logo=(src,t,cls)=>`<span class="${cls}" style="--sw:${esc(hexOf(t))}">${src?`<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span>`;
const sgn=v=>v>0?'+'+v:v<0?'−'+Math.abs(v):'0';
// DraftKings' lines for a game, from this team's side
function lineChips(g,x){const o=x&&x.o;if(!o)return'';const me=String(x.h.id)===ID?'h':String(x.a.id)===ID?'a':null;if(!me)return'';
 const T=me==='h'?x.h:x.a,O=me==='h'?x.a:x.h,ab=t=>esc(t.abbr||GL.name(t,SP)),c=[];
 const mm=GL.amTxt(me==='h'?o.mlH:o.mlA),mo=GL.amTxt(me==='h'?o.mlA:o.mlH);
 if(mm||mo)c.push(`<span class="tm-ln"><i>ML</i><b>${ab(T)} ${esc(mm||'—')}</b><small>${ab(O)} ${esc(mo||'—')}</small></span>`);
 const sh=GL.num(o.spH);if(isFinite(sh)){const mine=me==='h'?sh:-sh,pr=GL.amTxt(me==='h'?o.spHo:o.spAo);c.push(`<span class="tm-ln"><i>Spread</i><b>${ab(T)} ${mine===0?'PK':esc(sgn(mine))}</b>${pr?`<small>${esc(pr)}</small>`:''}</span>`)}
 const tt=GL.num(o.tot),nb=SP==='nba',one=!nb||GL.strikeOf(tt).length===1;if(isFinite(tt))c.push(`<span class="tm-ln"><i>Total</i><b>${esc(nb?GL.totTxt(tt):String(tt))}</b>${one&&GL.amTxt(o.ov)?`<small>o ${esc(GL.amTxt(o.ov))} / u ${esc(GL.amTxt(o.un))}</small>`:''}</span>`);
 return c.join('')}

function heroHTML(d){const t=d.team,s=stats(d.games),conf=V.confOf.get(ID)||'',P0=past(),reg=s.done.filter(g=>!g.post),pst=s.done.filter(g=>g.post),col=t.c?'#'+String(t.c).replace(/^#/,''):hexOf(t);
 document.querySelector('.tm').style.setProperty('--tc',col);
 const nx=s.next,nxO=nx?nx.opp:null,mine=isMy();
 const tile=(k,v,sub='',cls='')=>v?`<div class="tm-tile ${cls}"><span class="tm-k">${k}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`:'';
 const mg=isFinite(s.pf)?s.pf-s.pa:NaN;
 return `<div class="tm-id">${logo(t.logo,t,'tm-logo')}
   <div class="tm-who"><p class="tm-lg"><b>${esc(NAME)}</b>${d.label||t.season?` · ${esc(d.label||t.season)} season`:''}</p><h1 class="tm-name">${esc(t.disp||`${t.loc} ${t.name}`)}</h1><p class="tm-stand">${P0?`Final${conf?` · ${esc(conf)}`:''}`:esc(t.stand||conf)}</p>
    ${V.cur?`<div class="seg sm tm-sea" role="group" aria-label="Season">${[V.cur,V.cur-1,V.cur-2].map(y=>`<button type="button" data-season="${y}" aria-pressed="${(V.season||V.cur)===y}">${esc(seaLabel(y))}</button>`).join('')}</div>`:''}</div>
   <button type="button" class="tm-my" id="tmMy" aria-pressed="${mine}" title="${mine?'Remove from My Teams':'Add to My Teams (the home page can show just your teams)'}">${mine?'★':'☆'} My team</button></div>
  <div class="tm-rec">
   <div class="tm-big"><span class="tm-k">${P0?'Final record':'Record'}</span><b>${esc(P0?rec(reg):t.rec||rec(reg))}</b></div>
   ${s.streak?`<div class="tm-big tm-stk ${s.sk==='W'?'up':s.sk==='L'?'dn':''}"><span class="tm-k">${P0?'Finished on':'Streak'}</span><b>${esc(s.streak)}</b></div>`:''}
   <div class="tm-tiles">
    ${pst.length?tile('Postseason',rec(pst),`${pst.length} game${pst.length>1?'s':''}`):''}${tile('Home',s.home)}${tile('Away',s.away)}${tile('Neutral',s.neu)}${conf&&!NOCONF?tile(COL?'Conference':esc(conf),s.conf||'0-0',COL?esc(conf):'vs. conference'):''}
    ${tile('Last 10',s.done.length?s.l10:'')}${isFinite(s.pf)?tile(SP==='mlb'?'Runs / game':SP==='nhl'?'Goals / game':'Points / game',s.pf.toFixed(1),`${s.pa.toFixed(1)} allowed`):''}
    ${isFinite(mg)?tile('Margin',(mg>0?'+':mg<0?'−':'')+Math.abs(mg).toFixed(1),'per game',mg>0?'up':mg<0?'dn':''):''}
    ${nx?`<a class="tm-tile tm-next" href="#g${esc(nx.id)}"><span class="tm-k">${nx.st==='in'?'Live now':'Next game'}</span><b>${nx.home||nx.neutral?'vs':'@'} ${esc(nxO.abbr||oppName(nxO))}</b><small>${nx.st==='in'?'In progress':nx.tbd?fMD.format(new Date(nx.t))+' · time TBD':esc(fFull.format(new Date(nx.t)))}</small></a>`:s.done.length?tile('Season',P0?'Over':'Done',`${s.done.length} games played`):''}
   </div></div>`}

function rowHTML(g,i,nx){const x=V.lines.get(g.id),live=g.st==='in'||(x&&x.st==='in'),d=new Date(g.t);
 const us=live&&x?(String(x.h.id)===ID?x.h.score:x.a.score):g.us,them=live&&x?(String(x.h.id)===ID?x.a.score:x.h.score):g.them;
 const conf=isConf(g),o=g.opp,tags=[];
 if(conf)tags.push(`<em class="tg cf" title="Conference game${V.confOf.get(ID)?': '+esc(V.confOf.get(ID)):''}">Conf</em>`);
 if(g.neutral)tags.push('<em class="tg" title="Neutral site">Neutral</em>');
 if(g.note)tags.push(`<em class="tg ev">${esc(g.note)}</em>`);else if(g.post)tags.push('<em class="tg ev">Postseason</em>');
 if(g.venue)tags.push(`<span class="tm-ven">${esc(g.venue)}</span>`);
 let right;
 if(g.canc)right=`<div class="tm-res cx"><span>${esc(g.det||'Postponed')}</span></div>`;
 else if(g.done)right=`<div class="tm-res"><b class="r ${otl(g)?'O':g.res}">${otl(g)?'OTL':g.res}</b><span class="sc"><b>${us}</b>–${them}${scoreTot(us,them)}</span>${g.ot&&!otl(g)?'<small>OT</small>':''}</div>`;
 else if(live)right=`<div class="tm-res lv"><b class="r lv"><i class="lv-dot"></i>Live</b><span class="sc">${us!=null?`<b>${us}</b>–${them}${scoreTot(us,them)}`:''}</span><small>${esc((x&&x.sd)||g.det||'')}</small></div>`;
 else{const far=Date.parse(g.t)-Date.now()>LINE_DAYS*864e5,ch=lineChips(g,x);
  right=`<div class="tm-up"><span class="tm-when">${g.tbd?'Time TBD':esc(fTime.format(d))}</span><div class="tm-lines">${ch||`<span class="tm-nol">${far?'Lines open closer to game day':V.linesBusy?'Checking lines…':'No line posted yet'}</span>`}</div></div>`}
 const cls=['tm-g',g.done?'pl':'up',live?'live':'',g.done?'r'+(otl(g)?'O':g.res):'',nx&&nx.id===g.id?'nx':'',conf?'cf':''].filter(Boolean).join(' ');
 return `<li class="${cls}" id="g${esc(g.id)}" data-id="${esc(g.id)}" tabindex="0" role="link" aria-label="${esc(`${fFull.format(d)}, ${g.home||g.neutral?'vs':'at'} ${oppName(o)}. Open in the lab`)}" style="--i:${Math.min(i,14)}">
  <div class="tm-date"><span>${esc(fDow.format(d))}</span><b>${esc(fMD.format(d))}</b></div>
  <span class="tm-ha" title="${g.neutral?'Neutral site':g.home?'Home':'Away'}">${g.home||g.neutral?'vs':'@'}</span>
  <div class="tm-opp">${logo(o.logo,o,'tm-ol')}<div class="tm-ot"><span class="tm-on-w">${o.rank?`<b class="cg-rk">${o.rank}</b>`:''}${o.id?`<a class="tm-on" href="${esc(tUrl(o.id))}" title="${esc(oppName(o))}: their schedule">${esc(oppName(o))}</a>`:`<span class="tm-on">${esc(oppName(o)||'TBD')}</span>`}</span>${tags.length?`<div class="tm-tags">${tags.join('')}</div>`:''}</div></div>
  ${right}
  <span class="tm-go" aria-hidden="true">${V.opening===g.id?'Opening…':'Open in lab'}<svg viewBox="0 0 20 20" width="14" height="14"><path d="M7 4.5 12.5 10 7 15.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
 </li>`}

function listHTML(){const d=V.d,s=stats(d.games),nx=s.next;let G=d.games;
 if(V.f==='played')G=G.filter(g=>g.done||g.canc&&Date.parse(g.t)<Date.now());else if(V.f==='up')G=G.filter(g=>!g.done&&!(g.canc&&Date.parse(g.t)<Date.now()));
 if(V.w==='conf')G=G.filter(isConf);else if(V.w==='home')G=G.filter(g=>g.home&&!g.neutral);else if(V.w==='away')G=G.filter(g=>!g.home&&!g.neutral);
 if(!G.length)return `<li class="tm-empty">${d.games.length?'No games match these filters.':'No games on the schedule yet.'}</li>`;
 let out='',mon='',nowDone=false;
 G.forEach((g,i)=>{const m=fMon.format(new Date(g.t));
  if(!nowDone&&!past()&&V.f==='all'&&!g.done&&!g.canc&&G.some(x=>x.done)){nowDone=true;out+=`<li class="tm-now" aria-hidden="true"><span>Today · ${esc(fMD.format(new Date()))}</span></li>`}
  if(m!==mon){mon=m;out+=`<li class="tm-mon"><span>${esc(m)}</span></li>`}
  out+=rowHTML(g,i,nx)});return out}

function capText(){const d=V.d,s=stats(d.games),n=d.games.length;
 if(past())return `${d.label} season: ${n} game${n===1?'':'s'}, ${s.done.length} played. Times Pacific. Click a game to open it in the lab; click an opponent for their ${d.label} schedule.`;
 return `${n} game${n===1?'':'s'} · ${s.done.length} played, ${s.left} to come. Times Pacific. Lines from DraftKings, shown for the next ${LINE_DAYS} days once they're posted. Click a game to open it in the lab; click an opponent for their schedule.`}

function paint(){const d=V.d;if(!d)return;$('tmHero').classList.remove('is-loading');$('tmHero').innerHTML=heroHTML(d);
 $('tmList').innerHTML=listHTML();$('tmCap').textContent=capText();
 $('tmCrumb').textContent=(d.team.disp||'Team schedule')+(past()?` · ${d.label}`:'');document.title=`${d.team.disp||'Team'} ${past()?d.label+' ':''}schedule · Sports Algo`}
const paintList=()=>{if(V.d){$('tmList').innerHTML=listHTML();$('tmHero').innerHTML=heroHTML(V.d)}};

// ---------- data ----------
async function confMap(){try{const confs=await GL.standingsFull(SP);for(const c of confs)for(const r of c.rows)if(r.id)V.confOf.set(String(r.id),c.name)}catch(e){}}
// the day's scoreboard has the lines (and the live score); one fetch per day with a game in the next LINE_DAYS days
async function loadLines(fresh){const now=Date.now(),days=new Set();
 for(const g of V.d.games)if(!g.done&&!g.canc){const t=Date.parse(g.t);if(g.st==='in'||(t>now-6*36e5&&t-now<LINE_DAYS*864e5))days.add(ptKey(g.t))}
 if(!days.size)return;V.linesBusy=true;
 await Promise.all([...days].map(async day=>{try{const r=await GL.fetchDay(SP,day,undefined,fresh);for(const x of r.games||[])if(String(x.h.id)===ID||String(x.a.id)===ID)V.lines.set(String(x.id),x)}catch(e){}}));
 V.linesBusy=false}
async function load(fresh){
 if(!OK){noTeam();return}
 const want=V.season;
 try{const[d]=await Promise.all([GL.teamSchedule(SP,ID,fresh,want||undefined),V.confOf.size?null:confMap()]);if(want!==V.season)return;V.d=d;if(d.cur)V.cur=d.cur;if(V.season&&V.season===V.cur)V.season=0}
 catch(e){if(!V.d){$('tmHero').classList.remove('is-loading');$('tmHero').innerHTML=`<div class="tm-err"><h1 class="tm-name">Couldn't load this schedule</h1><p class="cap">ESPN didn't answer. Check your connection and try again.</p><button type="button" class="btn" id="tmRetry">Try again</button></div>`;$('tmRetry').onclick=()=>load(true)}return}
 document.querySelector('.tm-sched').classList.remove('is-busy');paint();if(!past()){await loadLines(fresh);paintList()}}
function noTeam(){$('tmHero').classList.remove('is-loading');$('tmHero').innerHTML=`<div class="tm-err"><h1 class="tm-name">${SP==='mma'?'Fighters don\'t have team schedules':'Pick a team'}</h1><p class="cap">Search any NFL, NBA, NHL, college football or college basketball team in League Standings below, or click a team there.</p></div>`;
 document.querySelector('.tm-sched').hidden=true;$('tmTabs').hidden=true;setTimeout(()=>{const i=document.querySelector('#standings .sd-find input');i&&i.focus()},300)}

// ---------- My Teams (the same list the home page uses) ----------
const MK='sa-myteams',grp=sp=>sp==='cbb'||sp==='cfb'?'college':sp;
const nrm=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9]+/g,' ').trim();
const myList=()=>{try{const v=JSON.parse(localStorage.getItem(MK)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
const same=(m,t)=>m.g===grp(SP)&&((m.abbr&&t.abbr&&m.abbr===t.abbr)||(nrm(m.loc)===nrm(t.loc)&&(grp(SP)==='college'||nrm(m.name)===nrm(t.name))));
const isMy=()=>!!(V.d&&myList().some(m=>same(m,V.d.team)));
function toggleMy(){if(!V.d)return;const t=V.d.team,L=myList(),i=L.findIndex(m=>same(m,t));
 if(i>=0)L.splice(i,1);else L.push({g:grp(SP),loc:t.loc,name:t.name,abbr:t.abbr,lg:grp(SP)==='college'?'College':NAME});
 try{localStorage.setItem(MK,JSON.stringify(L))}catch(e){}window.dispatchEvent(new Event('sa-myteams'));$('tmHero').innerHTML=heroHTML(V.d)}

// ---------- clicks ----------
async function openGame(id){const g=V.d&&V.d.games.find(x=>x.id===id);if(!g||V.opening)return;V.opening=id;
 const el=document.getElementById('g'+id);if(el){el.classList.add('opening');const s=el.querySelector('.tm-go');if(s)s.firstChild.textContent='Opening…'}
 const t=V.d.team,me=t.disp||t.loc,op=oppName(g.opp);
 const ok=await GL.openBet({sp:SP,gid:g.id,gt:g.t,away:g.home?op:me,home:g.home?me:op}).catch(()=>false);
 if(!ok){V.opening=null;if(el)el.classList.remove('opening')}}
$('tmList').addEventListener('click',e=>{if(e.target.closest('a'))return;const li=e.target.closest('li[data-id]');if(li)openGame(li.dataset.id)});
$('tmList').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.closest('a'))return;const li=e.target.closest('li[data-id]');if(li){e.preventDefault();openGame(li.dataset.id)}});
function setSeason(y){V.season=y===V.cur?0:y;V.lines.clear();V.opening=null;
 const u=new URL(location.href);if(V.season)u.searchParams.set('season',V.season);else u.searchParams.delete('season');history.replaceState(null,'',u.href);
 document.querySelectorAll('.tm-sea button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.season===y));if(typeof SDV!=='undefined')SDV.setSeason(y);document.querySelector('.tm-sched').classList.add('is-busy');load(false)}
$('tmHero').addEventListener('click',e=>{if(e.target.closest('#tmMy'))toggleMy();const sb=e.target.closest('button[data-season]');if(sb){setSeason(+sb.dataset.season);return}const a=e.target.closest('.tm-next');if(a){e.preventDefault();const r=document.getElementById(a.getAttribute('href').slice(1));if(r){r.scrollIntoView({behavior:'smooth',block:'center'});r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash')}}});
const seg=(box,key,attr,multi)=>$(box).addEventListener('click',e=>{const b=e.target.closest(`button[data-${attr}]`);if(!b)return;const v=b.dataset[attr];
 V[key]=multi&&V[key]===v?'':v;[...$(box).children].forEach(x=>x.setAttribute('aria-pressed',x.dataset[attr]===V[key]));paintList()});
seg('tmF','f','f',false);seg('tmW','w','w',true);
if(NOCONF){const b=document.querySelector('#tmW [data-w=conf]');if(b)b.remove()}
$('tmJump').addEventListener('click',()=>$('standings').scrollIntoView({behavior:'smooth',block:'start'}));

// ---------- hover a game: its card from the Load a Game page pops up beside it (click it to open the lab) ----------
const CP={t:null,hide:null,id:'',run:0};
const cpEl=(()=>{const d=document.createElement('div');d.className='cal-pop tm-pop';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Game');document.body.appendChild(d);return d})();
const cpPlace=li=>{const R=li.getBoundingClientRect(),W=Math.min(360,innerWidth-16);cpEl.style.width=W+'px';const H=cpEl.offsetHeight;
 const o=li.querySelector('.tm-opp'),ox=o?o.getBoundingClientRect().left:R.left+120;let x=Math.max(8,Math.min(innerWidth-W-8,ox-12));
 let y=R.bottom+6;if(y+H>innerHeight-8)y=R.top-H-6;if(y<8)y=Math.max(8,innerHeight-H-8);cpEl.style.left=x+'px';cpEl.style.top=y+'px'};
async function cpShow(li){const id=li.dataset.id,g=V.d&&V.d.games.find(x=>x.id===id);if(!g)return;const run=++CP.run;CP.id=id;
 let x=V.lines.get(id);
 if(!x){cpEl.innerHTML='<div class="tm-pop-load">Loading the game card…</div>';cpEl.hidden=false;cpPlace(li);
  try{const r=await GL.fetchDay(SP,ptKey(g.t));x=(r.games||[]).find(z=>String(z.id)===id)}catch(e){}
  if(run!==CP.run)return;if(x&&!x.done)V.lines.set(id,x)}
 if(!x){cpEl.innerHTML='<div class="tm-pop-load">ESPN has no card for this game.</div>';cpEl.hidden=false;cpPlace(li);return}
 cpEl.innerHTML=GL.card(x,SP,{action:V.opening===id?'Opening…':'Open in lab',fmt:ST.fmt});cpEl.hidden=false;cpPlace(li)}
const cpHide=()=>{clearTimeout(CP.t);CP.run++;cpEl.hidden=true;CP.id=''};
$('tmList').addEventListener('mouseover',e=>{const li=e.target.closest('li[data-id]');if(!li||!matchMedia('(hover:hover)').matches)return;clearTimeout(CP.hide);if(CP.id===li.dataset.id&&!cpEl.hidden)return;clearTimeout(CP.t);CP.t=setTimeout(()=>cpShow(li),380)});
$('tmList').addEventListener('mouseout',e=>{const li=e.target.closest('li[data-id]');if(!li||li.contains(e.relatedTarget))return;clearTimeout(CP.t);if(!cpEl.contains(e.relatedTarget))CP.hide=setTimeout(cpHide,220)});
cpEl.addEventListener('mouseenter',()=>clearTimeout(CP.hide));
cpEl.addEventListener('mouseleave',()=>{CP.hide=setTimeout(cpHide,220)});
cpEl.addEventListener('click',e=>{const b=e.target.closest('.gm');if(!b||!CP.id)return;b.classList.add('on');const a=b.querySelector('.gm-act');if(a)a.textContent='Opening…';openGame(CP.id)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cpHide()});
addEventListener('scroll',()=>{if(!cpEl.hidden)cpHide()},{passive:true});

// ---------- Roster tab: every player by importance (depth chart first), filters by unit and position, and a depth chart view ----------
// Hover a player: their row grows to show the last 5 games; hover any stat in the row to chart that stat instead.
const RV={list:null,dc:[],busy:false,err:false,O:new Map(),q:[],run:0,io:null,view:'list',u:'',pos:'',hov:'',stat:new Map()};
const UN=ATH.UNITS[SP]||[];
function setTab(t){const r=t==='roster'&&ATH.ok(SP);document.querySelector('.tm-sched').hidden=r;$('tmRoster').hidden=!r;
 [...$('tmTabs').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===(r?'roster':'sched')));
 try{history.replaceState(null,'',location.pathname+location.search+(r?'#roster':''))}catch(e){}if(r)loadRoster()}
const rosInfo=p=>[p.jersey?'#'+p.jersey:'',p.pos,p.ht,p.wt,p.age?p.age+' yrs':''].filter(Boolean).map(esc).join(' · ');
const TIERS=[[0,'Starters'],[1,'Second string'],[2,'Third string'],[3,'Depth'],[90,'Off the depth chart'],[98,'Practice squad'],[99,'Injured reserve / out']];
const tierName=p=>!RV.dc.length&&p.tier===90?(p.lead>0?'Top contributors':'Rest of the roster'):(TIERS.filter(([t])=>p.tier>=t).pop()||[0,''])[1];
function rosRow(p){const o=RV.O.get(p.id),open=RV.hov===p.id;
 return `<li class="ros-p${open?' open':''}" data-pid="${esc(p.id)}" tabindex="0" title="${esc(p.name)} — hover or tap for season stats and last 5 games"><div class="ros-card">${ATH.avatarHTML(SP,p,'ros-hs','ros-ini')}
  <div class="ros-who"><b>${esc(p.name)}</b><small>${rosInfo(p)}</small><span class="ros-tags">${p.depthTxt?`<em class="ros-dep${p.tier===0?' st':''}">${esc(p.depthTxt)}</em>`:''}${p.inj?`<span class="ros-inj">${esc(p.inj)}</span>`:''}</span></div>${o&&o.photo?`<figure class="ros-ph"><img src="${esc(o.photo)}" alt="${esc(p.name)}" loading="lazy" onerror="this.parentNode.remove()"></figure>`:''}</div>
  <div class="ros-st">${o?rosStats(o):o===null?'<small class="cap">No stats this season.</small>':'<small class="cap">Loading stats…</small>'}</div>
  <div class="ros-hov"><div class="ros-hov-in">${open?rosChart(p.id):''}</div></div></li>`}
const rosStats=o=>(ATH.seasonHTML(o,12)+ATH.lastHTML(SP,o,10))||'<small class="cap">No stats this season.</small>';
// the filters: unit (offense/defense, guards/forwards...) then the positions in it
const rosShown=()=>(RV.list||[]).filter(p=>(!RV.u||p.unit===RV.u)&&(!RV.pos||p.pos===RV.pos));
function rosBar(){const L=RV.list||[];
 $('rosU').innerHTML=[['','All'],...UN].filter(([u])=>!u||L.some(p=>p.unit===u)).map(([u,l])=>`<button type="button" data-u="${u}" aria-pressed="${RV.u===u}">${esc(l)}</button>`).join('');
 const P=[...new Set(L.filter(p=>p.pos&&(!RV.u||p.unit===RV.u)).map(p=>p.pos))].sort((a,b)=>(ATH.POS[SP]||[]).indexOf(a)-(ATH.POS[SP]||[]).indexOf(b));
 if(RV.pos&&!P.includes(RV.pos))RV.pos='';
 $('rosP').innerHTML=P.length>1?[`<button type="button" data-p="" aria-pressed="${!RV.pos}">All positions</button>`,...P.map(x=>`<button type="button" data-p="${esc(x)}" aria-pressed="${RV.pos===x}">${esc(x)}</button>`)].join(''):'';
 [...$('rosV').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===RV.view))}
function rosPaint(){const L=RV.list||[];rosBar();
 if(!L.length){$('tmRos').innerHTML=`<p class="cap">${RV.busy?'Loading the roster…':RV.err?"Couldn't reach ESPN for the roster. Try again in a minute.":'ESPN has no roster for this team.'}</p>`;$('tmRosCap').textContent='';return}
 if(RV.view==='depth'){depthPaint();return}
 const S=rosShown();let h='',g=null;
 for(const p of S){const t=tierName(p);if(t!==g){if(g!==null)h+='</ol>';g=t;h+=`<h3 class="ros-g">${esc(t)}</h3><ol class="ros-list">`}h+=rosRow(p)}
 $('tmRos').innerHTML=S.length?h+'</ol>':'<p class="cap">No players match these filters.</p>';
 $('tmRosCap').textContent=`${S.length===L.length?L.length+' players':`${S.length} of ${L.length} players`}${past()?' · this season\'s roster':''}. ${RV.dc.length?'Starters first, by ESPN\'s depth chart, then the backups':'Ordered by this season\'s stats (ESPN has no depth chart for college teams)'}. Hover a player for the last 5 games, then hover any stat to chart it.`;
 RV.io&&RV.io.disconnect();RV.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){RV.io.unobserve(e.target);rosQueue(e.target.dataset.pid)}}),{rootMargin:'300px 0px'});
 $('tmRos').querySelectorAll('li.ros-p').forEach(li=>{if(!RV.O.has(li.dataset.pid))RV.io.observe(li)})}
// depth chart view: each formation (offense, defense, special teams...) as position rows, starter to fourth string
function depthPaint(){const L=RV.list||[],by=new Map(L.map(p=>[p.id,p])),built=!RV.dc.length,F=built?ATH.pseudoDepth(SP,L):RV.dc;
 const keep=s=>{const ps=s.players.map(x=>by.get(x.id)).filter(Boolean);return(!RV.u||ps.some(p=>p.unit===RV.u)||(!ps.length&&!RV.u))&&(!RV.pos||ps.some(p=>p.pos===RV.pos))};
 const cols=Math.min(4,Math.max(1,...F.flatMap(f=>f.slots.map(s=>s.players.length))));
 const cards=F.map(f=>{const S=f.slots.filter(keep);if(!S.length)return'';
  return `<section class="dc-f"><h3 class="ros-g">${esc(f.name)}</h3><table class="dc-t"><thead><tr><th>Pos</th>${ORDH.slice(0,cols).map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${S.map(s=>`<tr><th title="${esc(s.name||s.abbr)}">${esc(s.abbr)}</th>${Array.from({length:cols},(_,i)=>{const x=s.players[i];if(!x)return'<td></td>';const p=by.get(x.id);
   return `<td><button type="button" class="dc-p${i===0?' st':''}" data-pid="${esc(x.id)}" title="${p?esc(rosInfo(p)):''}">${p&&p.jersey?`<i>#${esc(p.jersey)}</i>`:''}${esc(x.name)}${x.inj?` <span class="ros-inj">${esc(x.inj)}</span>`:''}</button></td>`}).join('')}</tr>`).join('')}</tbody></table></section>`}).join('');
 $('tmRos').innerHTML=cards?`<div class="dc">${cards}</div>`:'<p class="cap">No depth chart positions match these filters.</p>';
 $('tmRosCap').textContent=built?'ESPN has no depth chart for college teams, so this one is built from the roster: each position\'s players ordered by this season\'s stats. Click a player for their card.':'ESPN\'s depth chart, starter first. Click a player for their card.'}
const ORDH=['Starter','2nd','3rd','4th'];
// stats load as players scroll into view, four at a time
let rosAct=0;
function rosQueue(pid){if(!RV.q.includes(pid))RV.q.push(pid);rosNext()}
function rosNext(){while(rosAct<4&&RV.q.length){const pid=RV.q.shift(),p=(RV.list||[]).find(x=>x.id===pid);if(!p||RV.O.has(pid))continue;rosAct++;
 ATH.overview(SP,pid,p.name).then(o=>{RV.O.set(pid,o&&(o.season||o.games.length)?o:null)},()=>{RV.O.set(pid,null)}).finally(()=>{rosAct--;rosFill(pid);rosNext()})}}
function rosFill(pid){const li=$('tmRos').querySelector(`li.ros-p[data-pid="${CSS.escape(pid)}"]`),p=(RV.list||[]).find(x=>x.id===pid);if(!li||!p)return;
 const n=document.createElement('div');n.innerHTML=rosRow(p);li.replaceWith(n.firstElementChild)}
async function loadRoster(){if(RV.list||RV.busy)return;RV.busy=true;rosPaint();
 try{const L=await ATH.roster(SP,ID),[dc,lead]=await Promise.all([ATH.depth(SP,ID,L.season,L),ATH.leaders(SP,ID,L.season)]);RV.dc=dc;RV.list=ATH.rank(SP,L,dc,lead)}
 catch(e){RV.err=true;RV.list=null}RV.busy=false;rosPaint()}
// the expanded row: last 5 games of the hovered stat (the player's main stat until one is hovered)
function rosChart(pid){const o=RV.O.get(pid);if(o===undefined)return'<small class="cap">Loading the last 5 games…</small>';if(!o)return'<small class="cap">No recent games.</small>';
 const k=RV.stat.get(pid)||ATH.key(SP,o),c=k&&ATH.chart(SP,o,k);
 return (c||`<small class="cap">${k?`No game-by-game numbers for ${esc(k)}.`:'No recent games.'}</small>`)+'<small class="cap ros-hint">Hover any stat to chart its last 5 games.</small>'}
function rosMark(li){const k=RV.stat.get(li.dataset.pid)||(RV.O.get(li.dataset.pid)&&ATH.key(SP,RV.O.get(li.dataset.pid)));
 li.querySelectorAll('.ros-st .ath-grid>span').forEach(s=>{const i=s.querySelector('i');s.classList.toggle('on',!!i&&i.textContent===k)})}
let rosT=0;
function rosOpen(li){const pid=li.dataset.pid;if(RV.hov===pid&&li.classList.contains('open'))return;
 $('tmRos').querySelectorAll('li.ros-p.open').forEach(x=>{if(x!==li)x.classList.remove('open')});RV.hov=pid;if(!RV.O.has(pid))rosQueue(pid);li.querySelector('.ros-hov-in').innerHTML=rosChart(pid);li.classList.add('open');rosMark(li)}
function rosClose(li){li.classList.remove('open');if(RV.hov===li.dataset.pid)RV.hov=''}
$('tmRos').addEventListener('mouseover',e=>{const li=e.target.closest('li.ros-p');if(!li)return;
 clearTimeout(rosT);if(!li.classList.contains('open'))rosT=setTimeout(()=>rosOpen(li),140);
 const s=e.target.closest('.ros-st .ath-grid>span');if(s&&li.classList.contains('open')){const l=(s.querySelector('i')||{}).textContent;if(l&&RV.stat.get(li.dataset.pid)!==l){RV.stat.set(li.dataset.pid,l);li.querySelector('.ros-hov-in').innerHTML=rosChart(li.dataset.pid);rosMark(li)}}});
$('tmRos').addEventListener('mouseout',e=>{const li=e.target.closest('li.ros-p');if(!li||li.contains(e.relatedTarget))return;clearTimeout(rosT);rosClose(li)});
$('tmRos').addEventListener('focusin',e=>{const li=e.target.closest('li.ros-p');if(li)rosOpen(li)});
$('tmRos').addEventListener('focusout',e=>{const li=e.target.closest('li.ros-p');if(li&&!li.contains(e.relatedTarget))rosClose(li)});
// tap/click a roster row toggles its card (touch has no hover); depth chart click shows their card in the list
$('tmRos').addEventListener('click',e=>{const li=e.target.closest('li.ros-p');if(li&&!e.target.closest('a,button')){li.classList.contains('open')?rosClose(li):rosOpen(li);return}
 const b=e.target.closest('.dc-p');if(!b)return;RV.view='list';RV.u='';RV.pos='';rosPaint();
 const row=$('tmRos').querySelector(`li.ros-p[data-pid="${CSS.escape(b.dataset.pid)}"]`);if(row){row.scrollIntoView({behavior:'smooth',block:'center'});row.classList.remove('flash');void row.offsetWidth;row.classList.add('flash');row.focus({preventScroll:true})}});
$('rosV').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b){RV.view=b.dataset.v;rosPaint()}});
$('rosU').addEventListener('click',e=>{const b=e.target.closest('button[data-u]');if(b){RV.u=b.dataset.u;RV.pos='';rosPaint()}});
$('rosP').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){RV.pos=b.dataset.p;rosPaint()}});
$('tmTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)setTab(b.dataset.tab)});
if(!ATH.ok(SP)){const b=document.querySelector('#tmTabs [data-tab=roster]');if(b)b.remove()}

// ---------- go ----------
const SDV=SDW.mount($('standings'),{sp:GL.STF[SP]?SP:'nfl',season:V.season||undefined,hl:OK?ID:null,lazy:OK});
load(false);if(location.hash==='#roster')setTab('roster');
// a game on now (or starting soon): refresh the score and lines every minute
setInterval(()=>{if(!V.d||document.hidden)return;const now=Date.now();if(V.d.games.some(g=>g.st==='in'||(!g.done&&Math.abs(Date.parse(g.t)-now)<45*60e3)))load(true)},60e3);
}
