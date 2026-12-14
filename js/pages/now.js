// Sports Algo: the home page's "Now" strip (v7). Three panels above Load a Game:
//  · Best live edges: every live game run through the lab's model with its DraftKings live lines (the same
//    SCAN as Live Picks), the strongest suggested lines first. Read-only: paper picks are still logged by Live Picks.
//  · Your open bets: what's still open in the bet tracker, live ones first, with the score and how each stands.
//  · Today: how many games are live, coming up and final, and the next games to start.
// Loads after home.js and keeps to itself (one block, no globals). Updates every 20 seconds while the tab is visible.
{
const $=id=>document.getElementById(id);
const box=$('now');
if(box&&typeof GL!=='undefined'&&typeof SCAN!=='undefined'){
const esc=GL.esc;
// the phone site (m/) uses this file too: data-base="../" points its links and the lab one folder up, data-schedule is its games tab
const BASE=box.dataset.base||'',SCHED=box.dataset.schedule||'#loader';
// data-game: the phone site's game page; a tap opens it there instead of the desktop lab
const GAMEPG=box.dataset.game||'';
// data-picks / data-bets: where 'All Live Picks' and 'All bets' go (the phone site's own tabs)
const PICKS=box.dataset.picks||BASE+'picks.html',BETS=box.dataset.bets||BASE+'profile.html';
const ORDER=['nfl','nba','nhl','mlb','cfb','cbb','mma'];
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const key=(sp,id)=>sp+':'+id;
// D.games: sp -> today's scoreboard; D.g: 'sp:id' -> {sp,g,r (feed),lo (odds),out (model)}
const D={games:{},err:{},g:new Map(),busy:false,first:true,loaded:false};
const GUARDS=new Map(),GAME=new Map();
const nm=(t,sp)=>GL.name(t,sp);
const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pts=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<100?2:0,maximumFractionDigits:Math.abs(v)<100?2:0});
const pr=p=>{if(!(p>0&&p<1))return '—';const f=readS().fmt||'prob';return f==='am'&&typeof toAm==='function'?toAm(p):f==='dec'?(1/p).toFixed(2):pct(p)};
const pill=x=>x>=8?'pw-s':x>=6?'pw-l':x>4?'pw-f':'pw-a';
const chip=(t,sp)=>{const c=GL.colors(t,sp)||[];return `<i class="chip"><i style="background:${esc(c[0]||'var(--mute)')}"></i><i style="background:${esc(c[1]||c[0]||'var(--mute)')}"></i></i>`};
const lgTag=sp=>`<em class="nw-lg">${esc(GL.NAME[sp]||sp.toUpperCase())}</em>`;
const score=(x)=>{const{sp,g}=x,r=x.r||{};if(sp==='mma')return '';const as=isFinite(r.as)?r.as:g.a.score,hs=isFinite(r.hs)?r.hs:g.h.score;return as!=null&&hs!=null?`${as}–${hs}`:''};
const stTxt=(g,r)=>r&&r.half?'Halftime':r&&r.detail?GL.status({sd:r.detail}):GL.status(g);

// ---------- loading (same sources as Live Picks; netcache shares the scoreboard with the rest of the page) ----------
async function pool(jobs,n,fn){let i=0;await Promise.all(Array.from({length:Math.min(n,jobs.length)},async()=>{while(i<jobs.length)await fn(jobs[i++])}))}
async function load(){if(D.busy)return;D.busy=true;const day=GL.today();
 try{
 await Promise.all(ORDER.map(async sp=>{try{const r=await GL.fetchDay(sp,day,undefined,!D.first);D.games[sp]=r.games||[];D.err[sp]=r.src!=='live'}catch(e){D.games[sp]=D.games[sp]||[];D.err[sp]=true}}));
 D.first=false;D.loaded=true;
 const live=[];for(const sp of ORDER)for(const g of D.games[sp]||[])if(g.st==='in')live.push([sp,g]);
 const want=new Set(live.map(([sp,g])=>key(sp,g.id)));for(const k of[...D.g.keys()])if(!want.has(k))D.g.delete(k);
 render();
 await pool(live,6,async([sp,g])=>{const k=key(sp,g.id),x=D.g.get(k)||{sp,g};x.g=g;
  if(sp==='mma'){const f=await GL.mmaLive(g,!x.at||Date.now()-x.at>25e3).catch(()=>null);if(f){x.r=f.r;if(f.lo)x.lo=f.lo}x.at=Date.now();D.g.set(k,x);return}
  const[sum,od]=await Promise.all([
   fetch(GL.SUMMARY(sp)+encodeURIComponent(g.id),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),
   GL.odds(sp,g.id).catch(()=>null)]);
  if(sum&&typeof LV!=='undefined'){const r=LV.parse(sum,sp);if(r)x.r=r}
  if(od)x.lo=od;x.at=Date.now();D.g.set(k,x)});
 compute();
 }finally{D.busy=false}
 render()}
function compute(){const s=SCAN.settings(readS());for(const x of D.g.values()){x.out=null;const live=x.lo&&x.lo.live;
 const r=x.r||{state:'in',hs:x.g.h.score,as:x.g.a.score,period:x.g.per,clock:x.g.clock,half:x.g.half};
 if(r.final||r.state==='post'){x.done=true;continue}
 if(!live)continue;
 try{x.out=SCAN.guard(GUARDS,key(x.sp,x.g.id),x.sp,SCAN.run(x.sp,r,x.g.o||(x.lo&&x.lo.pre)||{},live,s,{h:nm(x.g.h,x.sp),a:nm(x.g.a,x.sp)}),x.at||Date.now())}catch(e){x.out=null}}}

// ---------- panel 1: best live edges ----------
function edges(){const s=SCAN.settings(readS()),rows=[];let liveN=0,priced=0,waiting=0;
 for(const x of D.g.values()){if(x.done)continue;liveN++;if(!x.out)continue;priced++;
  for(const z of x.out.picks)rows.push({x,z,ok:true});
  for(const h of x.out.held||[])if(h.why==='confirm'){rows.push({x,z:h.x,ok:false});waiting++}}
 rows.sort((p,q)=>(q.ok-p.ok)||((q.z.power||0)-(p.z.power||0)));
 // at most two lines per game, so one game can't fill the panel
 const per=new Map(),top=rows.filter(r=>{const k=key(r.x.sp,r.x.g.id),n=per.get(k)||0;per.set(k,n+1);return n<2}).slice(0,5);
 let body;
 if(!D.loaded)body='<p class="nw-empty">Loading live games…</p>';
 else if(!liveN)body='<p class="nw-empty">No games are live right now. Suggested bets show up here once games start.</p>';
 else if(!top.length)body=`<p class="nw-empty">${priced?`Pass: no line is both positive EV and either 70%+ likely to hit or ${(s.thresh*100).toFixed(1)} pts better than the model right now.`:'Waiting for live lines…'}</p>`;
 else body=`<ul class="nw-list">${top.map(({x,z,ok})=>{const{sp,g}=x;GAME.set(key(sp,g.id),[sp,g]);
  return `<li><button type="button" class="nw-row nw-edge${ok?'':' is-wait'}" data-k="${esc(key(sp,g.id))}" title="Open ${esc(nm(g.a,sp))} at ${esc(nm(g.h,sp))} in the lab">
   <span class="nw-main"><b>${esc(z.label)}</b><small>${lgTag(sp)}<span>${esc(nm(g.a,sp))} at ${esc(nm(g.h,sp))} · ${esc(score(x))} ${esc(stTxt(g,x.r))}</span></small></span>
   <span class="nw-fig"><small>Price</small>${esc(pr(z.listed))}</span>
   <span class="nw-fig pos"><small>Edge</small>${pts(z.edge)}</span>
   <span class="nw-fig"><b class="pw ${pill(z.power)}" title="Power score (0-10): mostly the model's chance this bet hits (50% = 0, 70% = 5, 90% = 10), plus edge as a bonus. A bet priced worse than the model's chance is capped at 5.">${isFinite(z.power)?z.power.toFixed(1):'—'}</b>${ok?(z.stake>0?`<small>${money(z.stake)}</small>`:''):'<small>confirming</small>'}</span>
  </button></li>`}).join('')}</ul>`;
 const sub=D.loaded&&liveN?`${liveN} live · ${priced} priced${waiting?` · ${waiting} confirming`:''}`:'';
 return panel('nwEdges','Best live edges',sub,body,`<a href="${esc(PICKS)}">All Live Picks ›</a>`)}

// ---------- panel 2: your open bets ----------
function findGame(sp,gid){const L=D.games[sp]||[];return L.find(g=>String(g.id)===String(gid))||null}
function standing(b,g,x){const r=b.rule||{},as=x&&x.r&&isFinite(x.r.as)?x.r.as:+g.a.score,hs=x&&x.r&&isFinite(x.r.hs)?x.r.hs:+g.h.score;
 if(!isFinite(as)||!isFinite(hs))return '';
 if(r.m==='tot'&&isFinite(r.L)){const t=as+hs,d=r.L-t;if(d===0)return '<em>On the line</em>';
  return r.p==='o'?(d<0?`<em class="pos">Over by ${-d}</em>`:`<em>Needs ${d%1===0?d+1:Math.ceil(d)} more</em>`):(d>0?`<em class="pos">${d} under the line</em>`:`<em class="neg">Over by ${-d}</em>`)}
 if(r.m==='ml'||r.m==='sp'){const o=BT.outcome(r,as,hs);return o==='win'?'<em class="pos">Winning now</em>':o==='loss'?'<em class="neg">Losing now</em>':o==='push'?'<em>Push now</em>':''}
 return ''}
function bets(){const L=typeof BT==='undefined'?[]:BT.load().filter(b=>!b.res);
 const rows=L.map(b=>{const par=BT.isParlay&&BT.isParlay(b),g=!par&&b.gid?findGame(b.sp,b.gid):null,x=g?D.g.get(key(b.sp,g.id)):null;
  const st=g?g.st:'',t=Date.parse(b.gt||b.at)||0;return{b,par,g,x,st,rank:st==='in'?0:st==='pre'?1:st==='post'?3:2,t}});
 rows.sort((p,q)=>p.rank-q.rank||p.t-q.t);
 const risk=L.reduce((s,b)=>s+(+b.stake||0),0),live=rows.filter(r=>r.st==='in').length;
 let body;
 if(!L.length)body='<p class="nw-empty">No open bets. Log one from the lab\'s bet ticket and it shows up here with the live score.</p>';
 else body=`<ul class="nw-list">${rows.slice(0,5).map(({b,par,g,x,st})=>{
  const legs=par&&b.rule&&b.rule.legs?b.rule.legs.length:0;
  const when=g?(st==='in'?`${esc(score({sp:b.sp,g,r:x&&x.r}))} ${esc(stTxt(g,x&&x.r))}`:st==='pre'?esc(GL.tm(g.t)):'Final, settling'):b.gt?esc(new Date(b.gt).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})):'';
  const how=g&&st==='in'?standing(b,g,x):'';
  const k=g?key(b.sp,g.id):'';if(g)GAME.set(k,[b.sp,g]);
  const tw=b.cost>0||BT.qtyOf(b)>0?BT.pnl('win',+b.stake,b.cost,BT.qtyOf(b)):NaN;
  return `<li><${g?`button type="button" data-k="${esc(k)}"`:`a href="${esc(BETS)}"`} class="nw-row nw-bet${st==='in'?' is-live':''}">
   <span class="nw-main"><b>${esc(par?`Parlay · ${legs} legs`:b.label||'Bet')}</b><small>${b.sp?lgTag(b.sp):''}<span>${par?'':`${esc(b.away||'')}${b.away&&b.home?' at ':''}${esc(b.home||'')} · `}${when}</span></small></span>
   <span class="nw-fig">${how||''}</span>
   <span class="nw-fig"><small>Stake</small>${isFinite(+b.stake)?money(+b.stake):'—'}</span>
   <span class="nw-fig"><small>To win</small>${isFinite(tw)?money(tw):'—'}</span>
  </${g?'button':'a'}></li>`}).join('')}</ul>${rows.length>5?`<p class="nw-more">+${rows.length-5} more open</p>`:''}`;
 const sub=L.length?`${L.length} open${live?` · ${live} live`:''} · ${money(risk)} at risk`:'';
 return panel('nwBets','Your open bets',sub,body,`<a href="${esc(BETS)}">All bets ›</a>`)}

// ---------- panel 3: today ----------
function today(){const all=[];for(const sp of ORDER)for(const g of D.games[sp]||[])all.push([sp,g]);
 const n=s=>all.filter(([,g])=>g.st===s).length,live=n('in'),pre=n('pre'),post=n('post');
 const next=all.filter(([,g])=>g.st==='pre').sort((a,b)=>String(a[1].t).localeCompare(String(b[1].t))).slice(0,5);
 let body;
 if(!D.loaded)body='<p class="nw-empty">Loading today\'s games…</p>';
 else if(!all.length)body=`<p class="nw-empty">${ORDER.every(sp=>D.err[sp])?esc(GL.offline()):'No games today.'}</p>`;
 else body=`<div class="nw-counts"><span class="is-live"><b>${live}</b>live</span><span><b>${pre}</b>to come</span><span><b>${post}</b>final</span></div>
  ${next.length?`<ul class="nw-list">${next.map(([sp,g])=>{const k=key(sp,g.id);GAME.set(k,[sp,g]);
   return `<li><button type="button" class="nw-row nw-game" data-k="${esc(k)}" title="Open in the lab">
    <span class="nw-time">${esc(GL.tm(g.t))}</span>
    <span class="nw-main"><b>${chip(g.a,sp)}${esc(nm(g.a,sp))} <span class="nw-at">at</span> ${chip(g.h,sp)}${esc(nm(g.h,sp))}</b><small>${lgTag(sp)}${GL.isFollowed(sp,g.id)?'<span class="nw-fol" title="You follow this game">★</span>':''}</small></span>
   </button></li>`}).join('')}</ul>`:'<p class="nw-empty">Nothing else starts today.</p>'}`;
 return panel('nwToday','Today',D.loaded?(()=>{const[y,m,d]=GL.today().split('-').map(Number);return new Date(y,m-1,d,12).toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'})})():'',body,`<a href="${esc(SCHED)}">Full schedule ${SCHED==='#loader'?'↓':'›'}</a>`)}

function panel(id,title,sub,body,foot){return `<section class="nw-p" aria-labelledby="${id}"><header class="nw-h"><h2 id="${id}">${esc(title)}</h2>${sub?`<small>${esc(sub)}</small>`:''}</header>${body}<footer class="nw-f">${foot}</footer></section>`}
function render(){GAME.clear();box.innerHTML=edges()+bets()+today();box.setAttribute('aria-busy',D.loaded?'false':'true')}

box.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const hit=GAME.get(b.dataset.k);if(hit){if(GAMEPG)location.href=`${GAMEPG}?sp=${encodeURIComponent(hit[0])}&id=${encodeURIComponent(hit[1].id)}&d=${GL.today()}`;else GL.sendToLab(hit[0],hit[1],BASE+'lab.html')}});
// bets logged or settled in another tab, or loaded from the bet file
window.addEventListener('storage',e=>{if(typeof BT!=='undefined'&&e.key===BT.KEY)render()});
window.addEventListener('sa-bets',()=>render());

// the phone site's Picks tab reads the same live games (one load for both)
window.NOW={D,key,load};
render();load();
setInterval(()=>{if(!document.hidden&&D.loaded)load()},20e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D.loaded)load()});
}}
