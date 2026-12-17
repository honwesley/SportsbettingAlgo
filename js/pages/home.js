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
  document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===S.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 const L=S.theme==='light',b=$('themeBtn');b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('hsum').textContent=`${{prob:'Prob %',am:'American',dec:'Decimal'}[S.fmt]||'Prob %'} · ${S.mode==='yn'?'Yes / No':'Sportsbook'}`;
 $('hsum').title='Change the odds format or market style (used when you open the lab)'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){S=write({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){S=write({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{S=write({theme:S.theme==='light'?'dark':'light'});pressed()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();
// the header's height, for the frozen toolbar and league list
// (the header's height, --hh, is kept by profile-button.js; border-box, so padding changes at a window-size breakpoint count too)
// the sticky Load a Game bar's height (--lb): league headers stick just under it
{const lb=document.querySelector('.ld-bar');if(lb&&'ResizeObserver'in window){const f=()=>document.documentElement.style.setProperty('--lb',lb.getBoundingClientRect().height+'px');new ResizeObserver(f).observe(lb,{box:'border-box'});addEventListener('resize',f);f()}}

// ---- game loader: every league (or one) for a day ----
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb','mma'];
const D={cal:(()=>{try{return localStorage.getItem('sa-cal')==='1'}catch(e){return false}})(),lg:'all',date:GL.today(),res:{},run:0,ctl:null,lo:{},loOk:false,st:{},stErr:false,f1:null,f1n:null};
const VIEWS=['all','live','follow','bets','mine','comp'];
// the CFP bracket link shows next to CFB from December through January
const cfpSeason=()=>{const m=+D.date.slice(5,7);return m===12||m===1};
// games you have a bet on (open or settled), from the bet tracker
const betCount=(sp,id)=>typeof BT==='undefined'?0:BT.load().filter(b=>b.sp===sp&&String(b.gid)===String(id)).length;
// ---- My Teams: teams you follow (college picks count for both basketball and football) ----
const MK='sa-myteams';
let MY=(()=>{try{const v=JSON.parse(localStorage.getItem(MK)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}})();
const saveMy=()=>{try{localStorage.setItem(MK,JSON.stringify(MY))}catch(e){}window.dispatchEvent(new Event('sa-myteams'))};
const grp=sp=>sp==='cbb'||sp==='cfb'?'college':sp;
const nrm=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9]+/g,' ').trim();
const isMyTeam=(t,sp)=>MY.some(m=>m.g===grp(sp)&&((m.abbr&&t.abbr&&m.abbr===t.abbr)||(nrm(m.loc)===nrm(t.loc)&&(grp(sp)==='college'||nrm(m.name)===nrm(t.name)))));
const isMine=(g,sp)=>isMyTeam(g.a,sp)||isMyTeam(g.h,sp);
// every team we know, for the picker
const ALLTEAMS=(()=>{const out=[],seen=new Set(),L={nba:'NBA',nfl:'NFL',nhl:'NHL',mlb:'MLB',college:'College'};
 if(typeof TEAMDATA!=='undefined')for(const[sp,str]of Object.entries(TEAMDATA)){const g=grp(sp);for(const row of String(str).split(';')){const[loc,name,abbr]=row.split('|');if(!loc)continue;const k=g+'|'+nrm(loc)+'|'+(g==='college'?'':nrm(name));if(seen.has(k))continue;seen.add(k);out.push({g,loc,name,abbr,lg:L[g]})}}
 return out})();
// ---- Comp: ranked college teams (AP Top 25) and the top 4 in each pro conference ----
const seedOf=(t,sp)=>{const m=D.st[sp];const x=m&&t.abbr?m.get(t.abbr):null;return x&&x.comp?x:null};
const isCompTeam=(t,sp)=>grp(sp)==='college'?!!t.rank:!!seedOf(t,sp);
const isComp=(g,sp)=>isCompTeam(g.a,sp)||isCompTeam(g.h,sp);
const tagOf=(t,sp)=>{const x=seedOf(t,sp);return x?`${x.conf} #${x.seed}`:''};
// Game of the Day for a league: id → 'both' (two Comp teams) or 'one'
const placeOf=(t,sp)=>{const x=seedOf(t,sp);return x?x.seed:null};
// MMA: each card's main event is its Fight of the Day
function gotdMap(sp){const r=D.res[sp];if(!r||r.err)return new Map();if(sp==='mma')return new Map(r.games.filter(g=>g.mma&&g.mma.main).map(g=>[String(g.id),'one']));return new Map(GL.gotd(r.games,sp,{comp:isCompTeam,place:placeOf}).map(x=>[String(x.g.id),x.both?'both':'one']))}
const cardOpt=(sp,g,G)=>{const lo=D.lo[sp]&&D.lo[sp][g.id],T=sp!=='mma';return{action:'Open in lab',live:lo&&lo.live,pre:lo&&lo.pre,fmt:S.fmt,mine:T?isMyTeam:null,tag:T?tagOf:null,comp:T?isCompTeam:null,bet:betCount,gotd:(G||gotdMap(sp)).get(String(g.id))||null}};
const abbrRk=(t,sp)=>`${t.rank?`<b>${t.rank}</b>`:''}${esc(t.abbr||GL.name(t,sp))}`;
function gotdHead(sp,G){const r=D.res[sp];if(!G.size||!r)return '';const L=[...G].map(([id,k])=>[r.games.find(g=>String(g.id)===id),k]).filter(x=>x[0]);
 return `<span class="gotd-h"><span class="gotd-lb">${GL.GOTD_IC}${sp==='mma'?'Fight':'Game'} of the Day</span>${L.map(([g,k])=>`<button type="button" class="gotd-chip${k==='both'?' both':''}" data-s="${sp}" data-id="${esc(g.id)}" title="Open ${esc(GL.name(g.a,sp))} ${sp==='mma'?'vs':'at'} ${esc(GL.name(g.h,sp))} in the lab${k==='both'?' · both teams are Comp':''}">${sp==='mma'?esc(g.a.short||g.a.loc):abbrRk(g.a,sp)}<i>${sp==='mma'?'vs':'@'}</i>${sp==='mma'?esc(g.h.short||g.h.loc):abbrRk(g.h,sp)}<span class="gotd-t">${g.st==='in'?esc(GL.status(g)):g.st==='post'?'Final':esc(GL.tm(g.t))}</span></button>`).join('')}</span>`}
async function loadStandings(){let bad=false;await Promise.all(['nba','nfl','nhl','mlb'].map(async sp=>{try{D.st[sp]=await GL.standings(sp)}catch(e){bad=true}}));D.stErr=bad;D.stDone=true;render();autoFollow()}
// every Game of the Day, every My Teams game and every game that goes to overtime is followed for you, once.
// Unfollow one and it stays unfollowed (its key is remembered); a game that then goes to OT is followed once more.
// Pro leagues wait for the standings, since Comp (top 4) decides the Game of the Day.
const AK='sa-follow-auto';
function autoFollow(){if(D.date<GL.today())return;let A;try{A=JSON.parse(localStorage.getItem(AK)||'[]')}catch(e){A=[]}if(!Array.isArray(A))A=[];let ch=false;
 const fol=(sp,g,k)=>{if(!g||A.includes(k))return;A.push(k);if(!GL.isFollowed(sp,g.id)){GL.toggleFollow(sp+':'+g.id,g);ch=true}};
 for(const sp of ORDER){const r=D.res[sp];if(!r||r.err)continue;
  for(const g of r.games){if(g.st!=='post'&&sp!=='mma'&&isMine(g,sp))fol(sp,g,sp+':'+g.id);if(GL.phase(g,sp)==='ot')fol(sp,g,sp+':'+g.id+':ot')}
  if(GL.PROS.includes(sp)&&!D.stDone)continue;
  for(const[id]of gotdMap(sp))fol(sp,r.games.find(g=>String(g.id)===id),sp+':'+id)}
 try{localStorage.setItem(AK,JSON.stringify(A.slice(-400)))}catch(e){}if(ch)render()}
const keep=(g,sp)=>D.lg==='mine'?isMine(g,sp):D.lg==='comp'?isComp(g,sp):D.lg==='live'?g.st==='in':D.lg==='follow'?GL.isFollowed(sp,g.id):D.lg==='bets'?betCount(sp,g.id)>0:true;
// My Teams cards: logo, name, record and conference (from the standings), today's game, and the schedule page
let MYIDX=null;const myIdx=()=>MYIDX||(MYIDX=GL.allTeams().then(a=>{MYIDX=a;if(D.lg==='mine')myUI();return a}).catch(()=>[]));
function myFind(m){if(!Array.isArray(MYIDX))return[];return m.g==='college'?MYIDX.filter(t=>(t.sp==='cbb'||t.sp==='cfb')&&nrm(t.loc)===nrm(m.loc)):MYIDX.filter(t=>t.sp===m.g&&(t.abbr===m.abbr||nrm(t.loc)===nrm(m.loc)&&nrm(t.name)===nrm(m.name)))}
function myToday(m){const sps=m.g==='college'?['cbb','cfb']:[m.g];for(const sp of sps){const r=D.res[sp];if(!r||!r.games)continue;const g=r.games.find(x=>isMyTeam(x.a,sp)&&same(x.a,m)||isMyTeam(x.h,sp)&&same(x.h,m));if(g)return{g,sp}}return null}
const same=(t,m)=>(m.abbr&&t.abbr&&m.abbr===t.abbr)||nrm(t.loc)===nrm(m.loc);
// Comp status of one of My Teams: a pro team's conference seed (top 4), a college team's AP rank (basketball and football)
const MYAP={};let myApBusy=false;
function myAp(){if(myApBusy||MYAP.cbb&&MYAP.cfb)return;myApBusy=true;Promise.all(['cbb','cfb'].map(sp=>GL.apRanks(sp).then(m=>{MYAP[sp]=m}).catch(()=>{MYAP[sp]=new Map()}))).then(()=>{myApBusy=false;if(D.lg==='mine')myUI()})}
function myComp(m,hits){if(m.g!=='college'){const x=seedOf({abbr:m.abbr},m.g);return x?[`${x.conf} #${x.seed}`]:[]}
 return hits.map(x=>{const r=MYAP[x.sp]&&MYAP[x.sp].get(String(x.id));return r?`AP #${r} ${GL.NAME[x.sp]}`:null}).filter(Boolean)}
const MT_CUP='<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
function myCard(m,i){const hits=myFind(m),t=hits[0],sp=m.g==='college'?(t?t.sp:'cbb'):m.g,hex=GL.teamHex({loc:m.loc,name:m.name,abbr:m.abbr},sp,null)||'var(--mark)';
 const logo=m.g==='college'?(t?`https://a.espncdn.com/i/teamlogos/ncaa/500/${t.id}.png`:''):m.abbr?`https://a.espncdn.com/i/teamlogos/${m.g}/500/${String(m.abbr).toLowerCase()}.png`:'';
 const ini=String(m.abbr||m.loc||'?').slice(0,3);
 const tg=myToday(m),gm=tg&&tg.g,vs=gm?(same(gm.h,m)?`vs ${gm.a.abbr||gm.a.loc}`:`@ ${gm.h.abbr||gm.h.loc}`):'';
 const when=gm?(gm.st==='in'?`<b class="mt-live"><i></i>Live</b> ${esc(vs)} · ${scoreTxt(gm.a.score,gm.h.score)}`:gm.st==='post'?`Final ${esc(vs)} · ${scoreTxt(gm.a.score,gm.h.score)}`:`Today ${esc(vs)} · ${esc(new Date(gm.t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}`):'No game today';
 const links=hits.length?hits.map(x=>`<a href="${esc(GL.teamUrl(x.sp,x.id))}" title="${esc(x.disp)}: schedule">${m.g==='college'?GL.NAME[x.sp]+' schedule':'Schedule'} ›</a>`).join(''):'';
 const cp=myComp(m,hits),cpT=cp.length?`<span class="mt-comp" title="Comp: ranked or top 4 in its conference">${MT_CUP}Comp · ${esc(cp.join(' · '))}</span>`:'';
 return `<div class="mt-card${cp.length?' comp':''}" style="--tc:${esc(hex)}"><span class="mt-logo">${logo?`<img src="${esc(logo)}" alt="" loading="lazy" onerror="this.remove()">`:''}<b>${esc(ini)}</b></span>
  <span class="mt-who"><b>${esc(m.loc)}</b>${cpT}<small>${esc(m.g==='college'?(t&&t.disp?t.disp.replace(m.loc,'').trim():m.name):m.name)}${t&&t.rec?` · ${esc(t.rec)}`:''}${t&&t.conf?` · ${esc(t.conf)}`:''}</small><span class="mt-when${gm?' on':''}">${when}</span>${links?`<span class="mt-links">${links}</span>`:''}</span>
  <button type="button" class="mt-x" data-rm="${i}" aria-label="Remove ${esc(m.loc)}" title="Remove from My Teams">×</button></div>`}
function myUI(){if(!Array.isArray(MYIDX))myIdx();if(D.lg==='mine'&&MY.some(m=>m.g==='college'))myAp();const box=$('myTeams');box.hidden=D.lg!=='mine';if(box.hidden)return;
 box.innerHTML=`<div class="mt-h"><b>My Teams</b><span>${MY.length?`${MY.length} team${MY.length>1?'s':''}. Their games show here, with a ★ on every card.`:'Add the teams you follow and their games show up here.'}</span></div>
 ${['nfl','nba','nhl','mlb','college'].filter(g=>MY.some(m=>m.g===g)).map(g=>`<div class="mt-grp"><b class="mt-lg">${{nfl:'NFL',nba:'NBA',nhl:'NHL',mlb:'MLB',college:'College'}[g]}</b><div class="mt-cards">${MY.map((m,i)=>[m,i]).filter(([m])=>m.g===g).map(([m,i])=>myCard(m,i)).join('')}</div></div>`).join('')}
 <div class="mt-chips"><span class="mt-add"><label class="vh" for="mtFind">Add a team</label><input id="mtFind" type="search" placeholder="+ Add a team" autocomplete="off"><span class="mt-sug" id="mtSug" hidden></span></span></div>`}
function mySuggest(){const q=nrm($('mtFind').value),box=$('mtSug');if(!q){box.hidden=true;return}
 const hit=ALLTEAMS.filter(t=>!MY.some(m=>m.g===t.g&&nrm(m.loc)===nrm(t.loc)&&nrm(m.name)===nrm(t.name))&&(nrm(t.loc+' '+t.name).includes(q)||nrm(t.abbr)===q)).sort((a,b)=>(nrm(a.loc).startsWith(q)?0:1)-(nrm(b.loc).startsWith(q)?0:1)).slice(0,8);
 box.innerHTML=hit.length?hit.map((t,i)=>`<button type="button" data-add="${ALLTEAMS.indexOf(t)}"><em>${esc(t.lg)}</em>${esc(t.g==='college'?t.loc:`${t.loc} ${t.name}`)}${t.g==='college'?`<small>${esc(t.name)}</small>`:''}</button>`).join(''):'<span class="mt-none">No team by that name.</span>';box.hidden=false}
$('myTeams').addEventListener('input',e=>{if(e.target.id==='mtFind')mySuggest()});
$('myTeams').addEventListener('keydown',e=>{if(e.target.id==='mtFind'&&e.key==='Enter'){const b=$('mtSug').querySelector('button[data-add]');if(b){e.preventDefault();b.click()}}});
$('myTeams').addEventListener('click',e=>{const a=e.target.closest('[data-add]'),r=e.target.closest('[data-rm]');
 if(a){const t=ALLTEAMS[+a.dataset.add];MY.push({g:t.g,loc:t.loc,name:t.name,abbr:t.abbr,lg:t.lg});saveMy();render();setTimeout(()=>$('mtFind')&&$('mtFind').focus(),0)}
 if(r){MY.splice(+r.dataset.rm,1);saveMy();render()}});
function counts(){let all=0,busy=false,mine=0,comp=0,live=0,fol=0,bets=0;for(const sp of ORDER){const r=D.res[sp],el=document.querySelector(`.sl-c[data-c="${sp}"]`);
  if(!r){busy=true;el.textContent='…';el.className='sl-c busy'}else if(r.err){el.textContent='—';el.className='sl-c off';el.title="Couldn't reach ESPN"}else{all+=r.games.length;mine+=r.games.filter(g=>isMine(g,sp)).length;comp+=r.games.filter(g=>isComp(g,sp)).length;live+=r.games.filter(g=>g.st==='in').length;fol+=r.games.filter(g=>GL.isFollowed(sp,g.id)).length;bets+=r.games.filter(g=>betCount(sp,g.id)>0).length;el.textContent=r.games.length;el.className='sl-c'+(r.games.length?'':' zero');el.title=''}}
 // Formula 1: its own count (sessions that day), in All and Live too
 const fe=document.querySelector('.sl-c[data-c="f1"]'),f=D.f1;if(fe){if(!f){fe.textContent='…';fe.className='sl-c busy'}else if(f.err){fe.textContent='—';fe.className='sl-c off'}else{fe.textContent=f.n;fe.className='sl-c'+(f.n?'':' zero')}}
 if(f&&!f.err){all+=f.n;live+=f.events.reduce((s,e)=>s+e.today.filter(x=>x.st==='in').length,0)}
 const a=document.querySelector('.sl-c[data-c="all"]');a.textContent=busy&&!all?'…':all;a.className='sl-c'+(busy&&!all?' busy':'');
 for(const[k,v]of[['mine',mine],['comp',comp],['live',live],['follow',fol],['bets',bets]]){const el=document.querySelector(`.sl-c[data-c="${k}"]`);el.textContent=busy&&!v?'…':v;el.className='sl-c'+(busy&&!v?' busy':v?'':' zero')}}
function render(){counts();myUI();const q=$('ldFind').value.trim().toLowerCase(),out=[],sum=[],cal=[];let total=0,shown=0,anyLive=false,anySaved=false,fails=0;
 if(D.lg==='f1'){f1View(q);return}
 const multi=VIEWS.includes(D.lg),lgs=multi?ORDER:[D.lg];
 for(const sp of lgs){const r=D.res[sp];
  if(!r){out.push(`<section class="ld-grp"><h3><span class="lgt">${GL.NAME[sp]}</span><small>Loading…</small></h3><div class="pg-list ld-list">${'<div class="pg-sk"></div>'.repeat(multi?3:6)}</div></section>`);continue}
  if(r.err){fails++;if(!multi)out.push(`<div class="pg-empty">${esc(GL.offline())}</div>`);continue}
  if(r.src==='live')anyLive=true;else anySaved=true;
  const pool=r.games.filter(g=>keep(g,sp)),list=pool.filter(g=>GL.matches(g,q));total+=pool.length;shown+=list.length;
  if(!pool.length){if(!multi)out.push(`<div class="pg-empty">No ${GL.NAME[sp]} games on this day.</div>`);continue}
  if(!list.length)continue;
  list.forEach(g=>cal.push([sp,g]));
  const wl=pool.filter(g=>g.o).length,G=gotdMap(sp);
  out.push(`<section class="ld-grp" data-lg="${sp}"><h3><span class="lgt">${GL.NAME[sp]}</span><small>${pool.length} ${sp==='mma'?'fight':'game'}${pool.length>1?'s':''}${wl<pool.length?`, ${wl} with lines`:''}</small>${sp==='cfb'&&cfpSeason()?'<a class="cfp-link" href="bracket.html">CFP bracket ›</a>':''}${gotdHead(sp,G)}</h3><div class="pg-list ld-list">${list.map(g=>GL.card(g,sp,cardOpt(sp,g,G))).join('')}</div></section>`)}
 if(typeof F1!=='undefined'&&(D.lg==='all'||D.lg==='live')&&D.f1&&!D.f1.err&&D.f1.n){
  const f=D.lg==='live'?{events:D.f1.events.map(e=>Object.assign({},e,{today:e.today.filter(x=>x.st==='in')})).filter(e=>e.today.length)}:D.f1,n=f.events.reduce((s,e)=>s+e.today.length,0),body=n?F1.dayHTML(f,q):'';
  if(body){total+=n;shown+=n;out.push(`<section class="ld-grp" data-lg="f1"><h3><span class="lgt">F1</span><small>${n} session${n>1?'s':''}</small></h3>${body}</section>`)}}
 const done=lgs.every(sp=>D.res[sp]);
 if(done&&multi){if(fails===lgs.length)out.push(`<div class="pg-empty">${esc(GL.offline())}</div>`);else if(!total)out.push(`<div class="pg-empty">${D.lg==='mine'?(MY.length?'None of your teams play on this day.':'Add a team above to follow it.'):D.lg==='comp'?'No games with a ranked or top-4 team on this day.':D.lg==='live'?'No games are on right now.':D.lg==='follow'?'You aren\'t following any games on this day. Tap the ☆ next to a game\'s time to follow it.':D.lg==='bets'?'You haven\'t logged a bet on any game on this day.':'No games in any league on this day.'}</div>`);}
 if(D.lg==='comp')sum.push(D.stErr?"Pro standings couldn't be loaded, so only ranked college teams count":'Ranked college teams and the top 4 in each NBA, NFL and NHL conference');
 if(done&&total&&q&&!shown)out.push('<div class="pg-empty">No team matches that search.</div>');
 if(total)sum.push(`${total} game${total>1?'s':''}${q?` · ${shown} shown`:''}`);
 if(done&&fails&&fails<lgs.length)sum.push(`Couldn't reach: ${lgs.filter(sp=>D.res[sp]&&D.res[sp].err).map(sp=>GL.NAME[sp]).join(', ')}`);
 if(anyLive)sum.push('Live from ESPN · lines from DraftKings');
 if(D.date===GL.today()&&lgs.some(sp=>D.res[sp]&&D.res[sp].games.some(g=>g.st==='in')))sum.push(`Scores and live lines update every 30 s${D.loOk?' · live lines: DraftKings':''}`);if(anySaved)sum.push(GL.srcText('saved'));
 $('ldSum').textContent=sum.join(' · ');$('ldCal').setAttribute('aria-pressed',D.cal);$('ldOut').classList.toggle('as-cal',D.cal);
 if(D.cal&&done&&cal.length){$('ldOut').innerHTML=calGrid(cal);tick();return}
 $('ldOut').innerHTML=out.join('');tick()}
// ---- Formula 1: the day's sessions (practice, qualifying, sprint, race) with results; on a day without one, the next weekend ----
function f1View(q){const f=D.f1;let h;
 if(typeof F1==='undefined')h='';
 else if(!f)h=`<section class="ld-grp"><h3><span class="lgt">F1</span><small>Loading…</small></h3><div class="pg-list ld-list"><div class="pg-sk"></div></div></section>`;
 else if(f.err)h=`<div class="pg-empty">Couldn't reach ESPN's Formula 1 feed.</div>`;
 else if(f.n){const body=F1.dayHTML(f,q);h=`<section class="ld-grp" data-lg="f1"><h3><span class="lgt">F1</span><small>${f.n} session${f.n>1?'s':''}</small></h3>${body||'<div class="pg-empty">Nothing matches that search.</div>'}</section>`}
 else h=`<div class="pg-empty">No Formula 1 sessions on this day.</div>${D.f1n?F1.nextHTML(D.f1n,D.date):''}`;
 // the championship standings under the day's sessions (loaded once, then kept for an hour)
 if(typeof F1!=='undefined'){if(D.f1st&&!D.f1st.err)h+=F1.standingsHTML(D.f1st);else if(!D.f1st){D.f1st={busy:true};F1.standings().then(x=>{D.f1st=x;if(D.lg==='f1')render()}).catch(()=>{D.f1st={err:true}})}}
 $('ldSum').textContent=f&&!f.err?'Formula 1 from ESPN · times Pacific · schedule and results (ESPN has no F1 betting lines)':'';
 $('ldCal').setAttribute('aria-pressed',D.cal);$('ldOut').classList.remove('as-cal');$('ldOut').innerHTML=h;tick()}
// ---- calendar view: leagues across, start times (Pacific) down, for whatever is picked on the left ----
// ---- calendar view: a timeline. Leagues across, the day down in 30-minute rows (Pacific), each game a block that
// runs as long as a game usually lasts. Games at the same time sit side by side.
const DUR={nba:150,nhl:150,mlb:170,cbb:120,nfl:195,cfb:210,mma:30}; // minutes
const ptMin=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return(+p.hour)*60+(+p.minute)};
const hm=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return`${h%12||12}:${String(mm).padStart(2,'0')}${h<12?' AM':' PM'}`};
function calGrid(list){const RH=26,L=ORDER.filter(sp=>list.some(x=>x[0]===sp)),GM=Object.fromEntries(L.map(sp=>[sp,gotdMap(sp)]));
 const ev=list.map(([sp,g])=>{const s=ptMin(g.t);return{sp,g,s,e:s+(DUR[sp]||150)}});
 const t0=Math.floor(Math.min(...ev.map(x=>x.s))/30)*30,t1=Math.ceil(Math.max(...ev.map(x=>x.e))/30)*30,rows=(t1-t0)/30;
 // lanes: greedy, and each overlapping group shares its width
 const cols={};for(const sp of L){const E=ev.filter(x=>x.sp===sp).sort((a,b)=>a.s-b.s||String(a.g.id).localeCompare(String(b.g.id)));let grp=[],gEnd=-1,lanes=[],max=1;
  const close=()=>{const n=Math.max(1,...grp.map(x=>x.lane+1));grp.forEach(x=>x.n=n);max=Math.max(max,n);grp=[];lanes=[]};
  for(const x of E){if(x.s>=gEnd&&grp.length)close();let l=lanes.findIndex(end=>end<=x.s);if(l<0){l=lanes.length;lanes.push(x.e)}else lanes[l]=x.e;x.lane=l;grp.push(x);gEnd=Math.max(gEnd,x.e)}
  if(grp.length)close();cols[sp]={E,max}}
 const tmpl=`76px ${L.map(sp=>`minmax(${Math.max(170,cols[sp].max*104)}px,1fr)`).join(' ')}`;
 const block=x=>{const{sp,g}=x,gd=GM[sp].get(String(g.id)),ev=GL.special(g,sp),ph=GL.phase(g,sp),live=g.st==='in',post=g.st==='post',sc=(live||post)&&g.a.score!=null,ca=isCompTeam(g.a,sp),ch=isCompTeam(g.h,sp),nc=(ca?1:0)+(ch?1:0),my=isMine(g,sp);
  const tm=t=>`${t.rank?`<b class="cg-rk">${t.rank}</b>`:''}${esc(t.abbr||GL.name(t,sp))}`;
  const badge=nc===2?'<em class="c2c both" title="Both teams are Comp">C</em>':nc===1?'<em class="c2c" title="One Comp team">C</em>':'';
  return `<button type="button" class="c2b ph-${ph}${live?' is-live':''}${nc===2?' comp2':''}${gd?' gotd':''}" data-id="${esc(g.id)}" data-s="${sp}" style="top:${(x.s-t0)/30*RH}px;height:${(x.e-x.s)/30*RH-3}px;left:calc(${x.lane}/${x.n}*100% + 3px);width:calc(100%/${x.n} - 6px)" title="${esc(GL.name(g.a,sp))} at ${esc(GL.name(g.h,sp))} · ${hm(x.s)}–${hm(x.e)} (about ${Math.round((x.e-x.s)/30)/2} h)${gd?' · Game of the Day':''}${ev?` · ${esc(ev.full)}`:''}">
   <span class="c2t">${tm(g.a)}<i>@</i>${tm(g.h)}${my?'<em class="gm-star">★</em>':''}${badge}${gd?`<em class="c2f" title="Game of the Day">${GL.GOTD_IC}</em>`:''}${ev?`<em class="c2e ev-${ev.k}" title="${esc(ev.full)}">${GL.evIcon(ev.k)}</em>`:''}</span><span class="c2s">${sc?`<b>${scoreTxt(g.a.score,g.h.score)}</b> `:''}${live?esc(GL.status(g)):post?'Final':`${hm(x.s).replace(/ (AM|PM)$/,'')}–${hm(x.e)}`}</span></button>`};
 const today=D.date===GL.today();
 const times=Array.from({length:rows},(_,i)=>{const m=t0+i*30;return`<div class="c2l${m%60?' half':''}" style="height:${RH}px">${m%60?hm(m).replace(/ (AM|PM)$/,''):hm(m)}</div>`}).join('');
 return `<div class="cal-wrap"><div class="cal2" style="--rh:${RH}px">
  <div class="c2h" style="grid-template-columns:${tmpl}"><div>Pacific</div>${L.map(sp=>`<div><b>${GL.NAME[sp]}</b><small>${cols[sp].E.length} · ~${Math.round((DUR[sp]||150)/30)/2} h each</small></div>`).join('')}</div>
  <div class="c2g" data-t0="${t0}" data-t1="${t1}" data-rh="${RH}" data-day="${D.date}" style="grid-template-columns:${tmpl};height:${rows*RH}px"><div class="c2times">${times}</div>${L.map(sp=>`<div class="c2col" style="background-size:100% ${RH*2}px">${cols[sp].E.map(block).join('')}</div>`).join('')}
  ${today?'<div class="c2now" hidden><i></i><span></span></div>':''}</div></div></div>`}
// the clock next to the Calendar switch, and the red "now" line on today's calendar (like Apple and Google Calendar)
function tick(){const now=Date.now(),c=$('ldClock');if(c)c.textContent=new Date(now).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' PT';
 const g=document.querySelector('.c2g'),l=g&&g.querySelector('.c2now');if(!l)return;const t0=+g.dataset.t0,t1=+g.dataset.t1,rh=+g.dataset.rh,m=ptMin(now);
 const on=g.dataset.day===GL.today()&&m>=t0&&m<=t1;l.hidden=!on;if(on){l.style.top=`${(m-t0)/30*rh}px`;l.querySelector('span').textContent=hm(m)}}
setInterval(tick,15000);
// hover a calendar block for a moment: the full game card pops up beside it, ready to click
const CP={t:null,hide:null,key:''};
const cpEl=(()=>{const d=document.createElement('div');d.className='cal-pop';d.id='calPop';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Game');document.body.appendChild(d);return d})();
function cpShow(b){const sp=b.dataset.s,r=D.res[sp],g=r&&r.games.find(x=>x.id===b.dataset.id);if(!g)return;const lo=D.lo[sp]&&D.lo[sp][g.id];CP.key=sp+':'+g.id;
 cpEl.innerHTML=GL.card(g,sp,cardOpt(sp,g));cpEl.hidden=false;
 const R=b.getBoundingClientRect(),W=Math.min(360,innerWidth-16),H=cpEl.offsetHeight;cpEl.style.width=W+'px';
 let x=R.right+8;if(x+W>innerWidth-8)x=R.left-W-8;if(x<8)x=Math.max(8,Math.min(innerWidth-W-8,R.left));
 let y=R.top;if(y+H>innerHeight-8)y=innerHeight-H-8;if(y<8)y=8;cpEl.style.left=x+'px';cpEl.style.top=y+'px'}
const cpHide=()=>{clearTimeout(CP.t);cpEl.hidden=true;CP.key=''};
$('ldOut').addEventListener('mouseover',e=>{const b=e.target.closest('.c2b');if(!b||!matchMedia('(hover:hover)').matches)return;clearTimeout(CP.hide);if(CP.key===b.dataset.s+':'+b.dataset.id&&!cpEl.hidden)return;clearTimeout(CP.t);CP.t=setTimeout(()=>cpShow(b),450)});
$('ldOut').addEventListener('mouseout',e=>{const b=e.target.closest('.c2b');if(!b||b.contains(e.relatedTarget))return;clearTimeout(CP.t);if(!cpEl.contains(e.relatedTarget))CP.hide=setTimeout(cpHide,250)});
cpEl.addEventListener('mouseenter',()=>clearTimeout(CP.hide));
cpEl.addEventListener('mouseleave',()=>{CP.hide=setTimeout(cpHide,250)});
GL.wireFollow(cpEl,(sp,id)=>D.res[sp]&&D.res[sp].games.find(g=>String(g.id)===String(id)),()=>{const k=CP.key;render();if(k){const[sp,id]=k.split(':'),b=document.querySelector(`.c2b[data-s="${sp}"][data-id="${id}"]`);if(b)cpShow(b)}});
cpEl.addEventListener('click',e=>{const b=e.target.closest('.gm');if(!b)return;const r=D.res[b.dataset.s],g=r&&r.games.find(x=>x.id===b.dataset.id);if(!g)return;b.classList.add('on');const op=b.querySelector('.gm-act');if(op)op.textContent='Opening…';write({sport:b.dataset.s});GL.sendToLab(b.dataset.s,g)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cpHide()});
addEventListener('scroll',()=>{if(!cpEl.hidden)cpHide()},{passive:true});
$('ldOut').addEventListener('scroll',()=>cpHide(),true);
async function fetchAll(){$('ldDate').value=D.date;$('ldDay').textContent=GL.dayLabel(D.date);
 [...$('ldLeagues').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===D.lg));
 if(D.ctl)D.ctl.abort();const ctl=new AbortController();D.ctl=ctl;D.res={};D.f1=null;render();
 if(typeof F1!=='undefined'){F1.day(D.date,ctl.signal).then(r=>{if(D.ctl===ctl){D.f1=r;render()}}).catch(()=>{if(!ctl.signal.aborted&&D.ctl===ctl){D.f1={err:true,events:[],n:0,live:false};render()}});
  if(!D.f1n)F1.next().then(e=>{D.f1n=e;if(D.lg==='f1')render()}).catch(()=>{})}
 const lgs=ORDER;
 await Promise.all(lgs.map(async sp=>{try{const r=await GL.fetchDay(sp,D.date,ctl.signal);if(D.ctl!==ctl)return;D.res[sp]=r}catch(e){if(ctl.signal.aborted)return;D.res[sp]={err:true,games:[]}}if(D.ctl===ctl)render()}));
 if(D.ctl===ctl){settleFinals();oddsLive();autoFollow()}}
// finished games settle any open bets logged on them (bet tracker, bets.js)
function settleFinals(){if(typeof BT==='undefined'||!BT.openCount())return;for(const sp of ORDER){const r=D.res[sp];if(!r||!r.games||r.src!=='live')continue;for(const g of r.games)if(g.st==='post'&&g.a.score!=null&&g.h.score!=null)BT.settleGame(sp,g.id,g.a.score,g.h.score,null,g.mma&&g.mma.x)}}
// live games: DraftKings live odds from ESPN for every game in progress (Kalshi doesn't let websites read its prices)
async function oddsLive(){const jobs=[];for(const sp of ORDER){const r=D.res[sp];if(!r||!r.games)continue;for(const g of r.games)if(g.st==='in')jobs.push([sp,g])}
 if(!jobs.length)return;let i=0,ok=0;
 const work=async()=>{while(i<jobs.length){const[sp,g]=jobs[i++];try{const o=await GL.odds(sp,g.id);(D.lo[sp]=D.lo[sp]||{})[g.id]=o;if(o&&o.live)ok++}catch(e){}}};
 await Promise.all(Array.from({length:Math.min(6,jobs.length)},work));D.loOk=ok>0;render()}
// while games are on (today only), refresh scores, clocks and prices every 30 seconds
async function refresh(){if(document.hidden||D.date!==GL.today())return;const soon=Date.now()+60e3;
 if(typeof F1!=='undefined'&&D.f1&&!D.f1.err&&D.f1.events.some(e=>e.today.some(x=>x.st==='in'||(x.st==='pre'&&Date.parse(x.t)<=soon)))){const ctl=D.ctl;F1.day(D.date,undefined,true).then(r=>{if(D.ctl===ctl){D.f1=r;render()}}).catch(()=>{})}
 const sps=ORDER.filter(sp=>{const r=D.res[sp];return r&&!r.err&&r.src==='live'&&r.games.some(g=>g.st==='in'||(g.st==='pre'&&Date.parse(g.t)<=soon))});
 if(!sps.length)return;const ctl=D.ctl;
 await Promise.all(sps.map(async sp=>{try{const r=await GL.fetchDay(sp,D.date,undefined,true);if(D.ctl===ctl)D.res[sp]=r}catch(e){}}));
 if(D.ctl===ctl){render();settleFinals();oddsLive();autoFollow()}}
setInterval(refresh,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
$('ldLeagues').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;D.lg=b.dataset.s;[...$('ldLeagues').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===D.lg));render();if(innerWidth<760)$('ldOut').scrollIntoView({behavior:'smooth',block:'start'})});
$('ldPrev').addEventListener('click',()=>{D.date=GL.shiftDay(D.date,-1);fetchAll()});
$('ldNext').addEventListener('click',()=>{D.date=GL.shiftDay(D.date,1);fetchAll()});
$('ldToday').addEventListener('click',()=>{D.date=GL.today();fetchAll()});
$('ldDate').addEventListener('change',()=>{if($('ldDate').value){D.date=$('ldDate').value;fetchAll()}});
$('ldFind').addEventListener('input',render);
GL.wireFollow($('ldOut'),(sp,id)=>D.res[sp]&&D.res[sp].games.find(g=>String(g.id)===String(id)),render);
$('ldCal').addEventListener('click',()=>{D.cal=!D.cal;try{localStorage.setItem('sa-cal',D.cal?'1':'0')}catch(e){}render()});
$('ldOut').addEventListener('click',e=>{const b=e.target.closest('.gm,.cg,.c2b,.gotd-chip');if(!b)return;const r=D.res[b.dataset.s],g=r&&r.games.find(x=>x.id===b.dataset.id);if(!g)return;
 b.classList.add('on');const op=b.querySelector('.gm-act')||b.querySelector('.cg-s,.c2s,.gotd-t');if(op)op.textContent='Opening…';write({sport:b.dataset.s});GL.sendToLab(b.dataset.s,g)});
fetchAll();loadStandings();if(typeof BT!=='undefined')setTimeout(()=>BT.sweep(),4000);

// ---- League standings at the bottom (js/shared/standings.js): every team by conference, a search across all leagues ----
{const hashLg=()=>{const m=location.hash.match(/^#standings=(\w+)/);return m&&(GL.STF[m[1]]||m[1]==='f1')?m[1]:null};
 const SDV=SDW.mount($('standings'),{sp:hashLg()||'nfl',mine:isMyTeam,lazy:!hashLg()});
 // index.html#standings=nba (the menu's Standings links): that league, scrolled into view
 const go=()=>{const sp=hashLg();if(!sp)return;SDV.setLeague(sp);setTimeout(()=>$('standings').scrollIntoView({behavior:'smooth',block:'start'}),60)};
 if(hashLg())setTimeout(go,300);addEventListener('hashchange',go)}
}
