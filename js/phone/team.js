// Sports Algo phone site: one team (m/team.html?sp=nba&id=2). ESPN's schedule for the team, made small:
//  · the team, its record and standing, in its own colors
//  · streak, last 10, home and away records (and conference record for college)
//  · the next game (live score once it starts), then results (newest first) and the games still to come
// Every game opens the phone game page. Pull down to refresh.
{
const{$,esc,logo,short,gameUrl,COLLEGE}=PH;
const q=new URLSearchParams(location.search),SP=String(q.get('sp')||'').toLowerCase(),ID=String(q.get('id')||'');
const NAME=GL.NAME[SP]||SP.toUpperCase();
const F=o=>new Intl.DateTimeFormat([],Object.assign({timeZone:'America/Los_Angeles'},o));
const fDay=F({weekday:'short',month:'short',day:'numeric'}),fTime=F({hour:'numeric',minute:'2-digit'});
const X={d:null,err:'',busy:false,all:false,roster:null,rosErr:false,openPid:null};const POV=new Map();
if(document.referrer&&new URL(document.referrer).origin===location.origin)$('tmBack').addEventListener('click',e=>{e.preventDefault();history.back()});

const otl=g=>SP==='nhl'&&g.res==='L'&&g.ot;
function rec(L){let w=0,l=0,t=0,o=0;for(const g of L){if(g.res==='W')w++;else if(g.res==='T')t++;else if(otl(g))o++;else if(g.res==='L')l++}return SP==='nhl'?`${w}-${l}-${o}`:`${w}-${l}${t?'-'+t:''}`}
function streak(done){let sk='',n=0;for(let i=done.length-1;i>=0;i--){const r=done[i].res==='T'?'T':done[i].res==='W'?'W':'L';if(!sk)sk=r;if(r!==sk)break;n++}return sk?sk+n:'—'}
const opp=g=>({id:g.opp.id,loc:g.opp.loc,name:g.opp.name,abbr:g.opp.abbr,logo:g.opp.logo,rank:g.opp.rank});
const oppName=g=>COLLEGE.has(SP)?(g.opp.loc||g.opp.disp||g.opp.nick||'TBD'):(g.opp.name||g.opp.disp||g.opp.loc||'TBD');
const at=g=>g.neutral?'vs':g.home?'vs':'@';
const day=g=>typeof ptKey==='function'?ptKey(g.t):GL.today();
const when=g=>{const d=new Date(g.t);if(isNaN(d))return 'TBD';const k=day(g),t=GL.today();
 const dl=k===t?'Today':k===GL.shiftDay(t,1)?'Tomorrow':k===GL.shiftDay(t,-1)?'Yesterday':fDay.format(d);return g.tbd?dl+' · TBD':`${dl} · ${fTime.format(d)}`};
const link=g=>gameUrl(SP,{id:g.id},day(g));

function row(g){const o=opp(g),live=g.st==='in';
 const right=g.done?`<span class="pt-res ${g.res==='W'?'w':g.res==='L'?'l':'t'}">${esc(g.res)}${g.ot?'<small>OT</small>':''}</span><strong class="pt-sc">${esc(g.us)}–${esc(g.them)}</strong>`
  :live?`<span class="pt-res live"><i class="pg-dot" aria-hidden="true"></i></span><strong class="pt-sc">${g.us!=null?esc(g.us)+'–'+esc(g.them):'Live'}</strong>`
  :g.canc?`<span class="pt-when">${esc(g.det||'Postponed')}</span>`:`<span class="pt-when">${esc(when(g))}</span>`;
 return `<li><a class="pt-g${live?' is-in':''}" href="${esc(link(g))}">${logo(o,SP)}<span class="pt-o"><small>${at(g)}</small><b>${o.rank?`<i>${o.rank}</i>`:''}${esc(oppName(g))}</b>${g.done||live?`<em>${esc(when(g).split(' · ')[0])}${g.note?' · '+esc(g.note):''}</em>`:g.note?`<em>${esc(g.note)}</em>`:''}</span>${right}</a></li>`}

// roster: tap a player for season stats (ATH overview); headshots fall back to initials
function rosterCard(){if(typeof ATH==='undefined'||!ATH.ok(SP))return '';
 if(!X.roster)return `<section class="pg-grp pgm-card"><h2>Roster</h2><p class="pg-none">${X.rosErr?'Couldn’t reach ESPN for the roster.':'Loading the roster…'}</p></section>`;
 if(!X.roster.length)return '';
 const info=p=>[p.jersey?'#'+p.jersey:'',p.pos,p.ht,p.wt,p.age?p.age+' yrs':''].filter(Boolean).map(esc).join(' · ');
 return `<section class="pg-grp pgm-card"><h2>Roster<small>tap a player</small></h2><ul class="pt-ros">${X.roster.map(p=>{const op=X.openPid===p.id,o=POV.get(p.id);
  return `<li class="pt-rp${op?' open':''}" data-pid="${esc(p.id)}" data-name="${esc(p.name)}"><span class="pgm-pn">${ATH.avatarHTML(SP,p,'pgm-av','pgm-ini')}<span><b>${esc(p.name)}</b><small>${info(p)}${p.inj?` · <span class="ros-inj">${esc(p.inj)}</span>`:''}</small></span></span>${op?`<div class="pgm-pcard">${ATH.avatarHTML(SP,p,'pgm-av lg','pgm-ini')}<div><b>${esc(p.name)}</b><small>${info(p)}</small><div class="pgm-pstats">${o?(ATH.seasonHTML(o,12)+ATH.lastHTML(SP,o,8))||'<small class="cap">No season stats yet.</small>':o===null?'<small class="cap">Season stats unavailable right now.</small>':'<small class="cap">Loading season stats…</small>'}</div></div></div>`:''}</li>`}).join('')}</ul></section>`}
async function loadRoster(){if(typeof ATH==='undefined'||!ATH.ok(SP)||!ID||X.roster)return;
 try{const L=await ATH.roster(SP,ID),[dc,lead]=await Promise.all([ATH.depth(SP,ID,L.season,L),ATH.leaders(SP,ID,L.season)]);X.roster=ATH.rank(SP,L,dc,lead)}
 catch(e){X.rosErr=true}render()}

function render(){const d=X.d,box=$('tm');
 if(!d){box.innerHTML=X.err?`<p class="nw-empty pg-msg">${esc(X.err)}</p><p class="pk-foot"><a href="./#more">Standings ›</a></p>`:
  `<div class="ph-skel" aria-busy="true" aria-label="Loading the team"><section class="pt-hero sk-hero"><i class="sk sk-c sk-big"></i><i class="sk sk-line"></i></section>${PH.skel([''],4)}</div>`;return}
 const T=d.team,G=d.games,done=G.filter(g=>g.done),now=Date.now();
 const next=G.find(g=>!g.done&&!g.canc&&(g.st==='in'||Date.parse(g.t)>now-5*36e5));
 const left=G.filter(g=>!g.done&&g!==next&&Date.parse(g.t)>now-5*36e5);
 const res=done.slice().reverse();
 const nm=COLLEGE.has(SP)?(T.loc||T.disp):(T.name||T.disp);
 $('phTitle').textContent=nm;document.title=`${nm} · Sports Algo`;
 const c=GL.colors({loc:T.loc,name:T.name,abbr:T.abbr,id:T.id},SP)||[];const tc=T.c?'#'+T.c.replace('#',''):c[0]||'var(--gray-700)';
 const tiles=[['Streak',streak(done)],['Last 10',done.length?rec(done.slice(-10)):'—'],['Home',rec(done.filter(g=>g.home&&!g.neutral))],['Away',rec(done.filter(g=>!g.home&&!g.neutral))]];
 const cap=X.all?res.length:8;
 box.innerHTML=`<section class="pt-hero" style="--tc:${esc(tc)}">${logo({id:T.id,abbr:T.abbr,logo:T.logo,loc:T.loc,name:T.name},SP)}
  <div><h1>${esc(T.disp||nm)}</h1><p><b>${esc(T.rec||rec(done))}</b>${T.stand?` · ${esc(T.stand)}`:''}</p><small>${esc(NAME)}${T.season?' · '+esc(T.season):''}</small></div></section>
 <div class="pt-tiles">${tiles.map(([k,v])=>`<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
 ${next?`<section class="pg-grp"><h2>${next.st==='in'?'Live now':'Next up'}</h2><ul>${row(next)}</ul></section>`:''}
 ${res.length?`<section class="pg-grp"><h2>Results<small>${esc(rec(done))}</small></h2><ul>${res.slice(0,cap).map(row).join('')}</ul>${res.length>cap?`<button type="button" class="pt-more" id="ptAll">Show all ${res.length} results</button>`:''}</section>`:''}
 ${left.length?`<section class="pg-grp"><h2>Still to play<small>${left.length}</small></h2><ul>${left.map(row).join('')}</ul></section>`:''}
 ${rosterCard()}
 ${!G.length?'<p class="pg-none">No games on ESPN\'s schedule for this team yet.</p>':''}
 ${X.err?`<p class="pg-none">${esc(X.err)}</p>`:''}`}

async function load(fresh){if(X.busy)return;X.busy=true;
 try{if(!GL.STF[SP]||!ID)throw new Error('No team picked.');X.d=await GL.teamSchedule(SP,ID,fresh);X.err=''}
 catch(e){X.err=X.d?'Couldn\'t refresh from ESPN. Showing what loaded before.':'Couldn\'t reach ESPN for this team. Pull down to try again.'}
 finally{X.busy=false}render()}
$('tm').addEventListener('click',e=>{if(e.target.closest('#ptAll')){X.all=true;render();return}
 const li=e.target.closest('li.pt-rp');if(li){const pid=li.dataset.pid;X.openPid=X.openPid===pid?null:pid;
  if(X.openPid&&typeof ATH!=='undefined'&&ATH.ok(SP)&&!POV.has(pid))ATH.overview(SP,pid,li.dataset.name).then(o=>{POV.set(pid,o);render()},()=>{POV.set(pid,null);render()});
  render()}});
render();load();loadRoster();
PH.refresh=()=>load(true);
// a live game: keep its score current
setInterval(()=>{if(!document.hidden&&X.d&&X.d.games.some(g=>g.st==='in'))load(true)},30e3);
}
