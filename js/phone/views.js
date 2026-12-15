// Sports Algo phone site (m/index.html): the Picks and Bets tabs, minimal versions of Live Picks and the profile.
//  · Picks: every line the model likes right now, from the same live games the Now tab loads (js/pages/now.js,
//    window.NOW), one section per game, strongest first. Lines still confirming show faded. Tap one for its game.
//  · Bets: your record, profit, ROI and money at risk, then every open bet (live ones with the score, how they
//    stand, and live stats chips under the bet from js/phone/livestats.js), then the last 20 settled. Bets come from this browser (log in with your passkey to load your file).
{
const{$,esc,readS,logo,short,status,gameUrl}=PH;
const PC=typeof PCHIP!=='undefined'?PCHIP:null;
const money=v=>(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<100?2:0,maximumFractionDigits:Math.abs(v)<100?2:0});
const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pr=p=>{if(!(p>0&&p<1))return '—';const f=readS().fmt||'prob';return f==='am'&&typeof toAm==='function'?toAm(p):f==='dec'?(1/p).toFixed(2):pct(p)};
const pts=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const pill=x=>x>=8?'pw-s':x>=6?'pw-l':x>4?'pw-f':'pw-a';
const drawn=()=>window.dispatchEvent(new Event('ph-drawn'));
const on=v=>!$(v).hidden;
const score=x=>{const r=x.r||{},g=x.g;const as=isFinite(r.as)?r.as:g.a.score,hs=isFinite(r.hs)?r.hs:g.h.score;return x.sp!=='mma'&&as!=null&&hs!=null?`${as}–${hs}`:''};

// ---------- Picks ----------
function picks(){const N=window.NOW;if(!N)return;const D=N.D,S=typeof SCAN!=='undefined'?SCAN.settings(readS()):{thresh:.03};
 const games=[];let liveN=0,priced=0,count=0,wait=0;
 for(const x of D.g.values()){if(x.done)continue;liveN++;if(!x.out)continue;priced++;
  const L=[...x.out.picks.map(z=>({z,ok:true})),...(x.out.held||[]).filter(h=>h.why==='confirm').map(h=>({z:h.x,ok:false}))];
  if(!L.length)continue;L.sort((p,q)=>(q.ok-p.ok)||((q.z.power||0)-(p.z.power||0)));count+=L.filter(r=>r.ok).length;wait+=L.filter(r=>!r.ok).length;games.push({x,L,top:Math.max(...L.map(r=>r.ok?r.z.power||0:0))})}
 games.sort((p,q)=>q.top-p.top);
 const b=$('tPicks');b.hidden=!count;b.textContent=count;
 if(!on('vPicks'))return;
 let h;
 if(!D.loaded)h=PH.skel(['',''],2);
 else if(!liveN)h='<p class="nw-empty pg-msg">No games are live right now. The model\'s picks show up here once games start.</p>';
 else if(!games.length)h=`<p class="nw-empty pg-msg">${priced?`Pass: no line is positive EV and either 70%+ likely to hit or ${(S.thresh*100).toFixed(1)} points of edge right now.`:'Waiting for live lines…'}<br><small>${liveN} live · ${priced} priced</small></p>`;
 else h=`<p class="pk-sum">${count} pick${count===1?'':'s'}${wait?` · ${wait} confirming`:''} in ${games.length} game${games.length===1?'':'s'} · ${liveN} live</p>`+games.map(({x,L})=>{const{sp,g}=x;
  return `<section class="pg-grp pk-g" data-sec="${esc(short(g.a,sp))} at ${esc(short(g.h,sp))}" data-n="${L.length}">
   <a class="pk-h" href="${esc(gameUrl(sp,g,GL.today()))}">${logo(g.a,sp)}<b>${esc(short(g.a,sp))} <span>${esc(score(x))}</span> ${esc(short(g.h,sp))}</b>${logo(g.h,sp)}<small><em class="nw-lg">${esc(GL.NAME[sp]||sp)}</em>${esc(x.r&&x.r.half?'Halftime':x.r&&x.r.detail?GL.status({sd:x.r.detail}):status(g))}</small></a>
   <ul>${L.map(({z,ok})=>`<li class="pk-r${ok?'':' is-wait'}"><span class="pk-l"><b>${esc(z.label)}</b><small>Model ${pct(z.mp)}${ok?'':' · confirming'}</small></span><span class="nw-fig"><small>Price</small>${esc(pr(z.listed))}</span><span class="nw-fig pos"><small>Edge</small>${pts(z.edge)}</span><span class="nw-fig"><b class="pw ${pill(z.power)}">${isFinite(z.power)?z.power.toFixed(1):'—'}</b>${ok&&z.stake>0?`<small>${money(z.stake)}</small>`:''}</span></li>`).join('')}</ul>
  </section>`}).join('');
 $('pOut').innerHTML=h+paper();drawn()}

// ---------- the paper model (the desktop Model page, minimal): model/reports/paper-v62.json ----------
let PAPER=null,paperAt=0;
const fin=n=>typeof n==='number'&&isFinite(n);
const sg=v=>fin(v)?(v>0?'+':v<0?'−':'')+Math.abs(v):'—';
const MK={'nfl-totals':'NFL totals','cfb-spreads':'College football spreads'};
async function loadPaper(){if(Date.now()-paperAt<10*60e3)return;paperAt=Date.now();
 try{const r=await fetch('../model/reports/paper-v62.json',{cache:'no-store'});if(r.ok){PAPER=await r.json();picks()}}catch(e){}}
function paper(){const P=PAPER;if(!P)return '';
 const open=(P.picks||[]).filter(p=>!p.result).sort((a,b)=>String(a.kickoff).localeCompare(String(b.kickoff))),done=(P.picks||[]).filter(p=>p.result);
 const txt=p=>p.market==='total'?`${p.side==='ov'?'Over':'Under'} ${p.line}`:p.side==='spH'?`${p.home} ${sg(p.line)}`:`${p.away} ${sg(-p.line)}`;
 const row=p=>`<li class="pk-r pb-r"><span class="pk-l"><b>${esc(txt(p))}</b><small><em class="nw-lg">${esc((GL.NAME[p.sp]||p.sp||'').toUpperCase())}</em>${esc(p.away)} at ${esc(p.home)} · ${esc(p.kickoff?new Date(p.kickoff).toLocaleDateString([],{month:'short',day:'numeric'}):'')}</small></span><span class="nw-fig"><small>Model</small>${pct(p.model_p)}</span>${p.result?`<span class="pb-res pb-${esc(p.result)}">${p.result==='win'?'W':p.result==='loss'?'L':'P'}</span>`:`<span class="nw-fig ${p.clv>0?'pos':p.clv<0?'neg':''}"><small>CLV</small>${fin(p.clv)?sg(p.clv):'—'}</span>`}</li>`;
 return `<section class="pg-grp pb-sec" data-sec="Paper model ${esc(P.model||'')}" data-n="${(P.picks||[]).length||0}" data-none="No paper picks"><h2>Paper model<small>${esc(P.model||'')} · paper only</small></h2>
  <div class="pk-mk">${(P.markets||[]).map(m=>`<span><b>${esc(MK[m.id]||m.id)}</b><small>${m.wins}–${m.losses}${m.pushes?`–${m.pushes}`:''} · ROI ${fin(m.roi)?(m.roi*100).toFixed(1)+'%':'—'} · CLV ${fin(m.clv&&m.clv.mean)?sg(+m.clv.mean.toFixed(2)):'—'}</small><em>${esc(m.verdict||'')} · ${m.logged} logged</em></span>`).join('')}</div>
  ${open.length?`<h3 class="pgm-sub">Open<small>${open.length}</small></h3><ul>${open.map(row).join('')}</ul>`:''}
  ${done.length?`<h3 class="pgm-sub">Settled<small>${done.length}</small></h3><ul>${done.slice(-10).reverse().map(row).join('')}</ul>`:''}
  <p class="pg-none">Updated ${esc(P.updated_at?new Date(P.updated_at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'—')}. CLV = points the line moved toward the pick by kickoff.</p></section>`}

// ---------- Bets ----------
function findGame(b){const N=window.NOW;if(!N||!b.sp||!b.gid)return null;const g=(N.D.games[b.sp]||[]).find(x=>String(x.id)===String(b.gid));return g?{g,x:N.D.g.get(N.key(b.sp,g.id))}:null}
function standing(b,g,x){const r=b.rule||{},as=x&&x.r&&isFinite(x.r.as)?x.r.as:+g.a.score,hs=x&&x.r&&isFinite(x.r.hs)?x.r.hs:+g.h.score;
 if(!isFinite(as)||!isFinite(hs))return '';
 if(r.m==='tot'&&isFinite(r.L)){const t=as+hs,d=r.L-t;if(d===0)return '<em>On the line</em>';
  return r.p==='o'?(d<0?`<em class="pos">Over by ${-d}</em>`:`<em>Needs ${d%1===0?d+1:Math.ceil(d)}</em>`):(d>0?`<em class="pos">${d} under</em>`:`<em class="neg">Over by ${-d}</em>`)}
 if(r.m==='ml'||r.m==='sp'){const o=BT.outcome(r,as,hs);return o==='win'?'<em class="pos">Winning</em>':o==='loss'?'<em class="neg">Losing</em>':o==='push'?'<em>Push</em>':''}
 return ''}
const day=t=>t?new Date(t).toLocaleDateString([],{month:'short',day:'numeric'}):'';
const game=b=>BT.isParlay&&BT.isParlay(b)?`Parlay · ${b.rule&&b.rule.legs?b.rule.legs.length:0} legs`:`${b.away||''}${b.away&&b.home?' at ':''}${b.home||''}`;
function bets(){if(!on('vBets'))return;if(typeof BT==='undefined')return;
 const all=BT.load(),open=all.filter(b=>!b.res),done=all.filter(b=>b.res&&b.res!=='void').sort((p,q)=>String(q.setAt||q.at).localeCompare(String(p.setAt||p.at)));
 const S=BT.stats(all),risk=open.reduce((s,b)=>s+(+b.stake||0),0);
 if(!all.length){$('bOut').innerHTML=`<p class="nw-empty pg-msg">No bets here yet.<br><small>${PC&&PC.loggedIn()?'Log a bet in the lab and it shows up here.':'Log in with your passkey to load your bets.'}</small></p>${PC&&!PC.loggedIn()?'<p class="pk-foot"><button type="button" class="btn tkt-go" id="bLogin">Log in</button></p>':''}`;const l=$('bLogin');if(l)l.addEventListener('click',()=>PC.ask());drawn();return}
 const rows=open.map(b=>{const f=findGame(b),st=f?f.g.st:'';return{b,f,st,rank:st==='in'?0:st==='pre'?1:st==='post'?3:2,t:Date.parse(b.gt||b.at)||0}}).sort((p,q)=>p.rank-q.rank||p.t-q.t);
 const tw=b=>{const v=b.cost>0||BT.qtyOf(b)>0?BT.pnl('win',+b.stake,b.cost,BT.qtyOf(b)):NaN;return isFinite(v)?money(v):'—'};
 let h=`<div class="pb-tiles">
  <span><small>Record</small><b>${S.wins}–${S.losses}${S.pushes?`–${S.pushes}`:''}</b></span>
  <span class="${S.profit>0?'pos':S.profit<0?'neg':''}"><small>Profit</small><b>${isFinite(S.profit)?money(S.profit):'—'}</b></span>
  <span><small>ROI</small><b>${isFinite(S.roi)?(S.roi>0?'+':S.roi<0?'−':'')+Math.abs(S.roi*100).toFixed(1)+'%':'—'}</b></span>
  <span><small>At risk</small><b>${money(risk)}</b></span></div>`;
 h+=`<section class="pg-grp pb-sec" data-sec="Open bets" data-n="${open.length}" data-none="None open"><h2>Open<small>${open.length}</small></h2>${open.length?`<ul>${rows.map(({b,f,st})=>{
  const when=f?(st==='in'?`${esc(score({sp:b.sp,g:f.g,r:f.x&&f.x.r}))} · ${esc(status(f.g))}`:st==='pre'?esc(GL.tm(f.g.t)):'Final, settling'):esc(day(b.gt||b.at));
  const tag=f?`a href="${esc(gameUrl(b.sp,f.g,GL.today()))}"`:'div';
  const stats=f&&st==='in'&&typeof LS!=='undefined'?LS.chips(b,f.x,f.g):[];
  return `<li><${tag} class="pb-r${st==='in'?' is-live':''}"><span class="pk-l"><b>${esc(b.label||'Bet')}</b><small>${b.sp?`<em class="nw-lg">${esc(GL.NAME[b.sp]||b.sp)}</em>`:''}${esc(game(b))} · ${when}</small></span><span class="nw-fig">${f&&st==='in'?standing(b,f.g,f.x):''}</span><span class="nw-fig"><small>${money(+b.stake||0)} to win</small>${tw(b)}</span>${stats.length?`<span class="pb-live">${stats.map(s=>`<i>${esc(s)}</i>`).join('')}</span>`:''}</${tag.split(' ')[0]}></li>`}).join('')}</ul>`:'<p class="pg-none">No open bets.</p>'}</section>`;
 const last=done.slice(0,20);
 h+=`<section class="pg-grp pb-sec" data-sec="Settled" data-n="${done.length}" data-none="None yet"><h2>Settled<small>${done.length}</small></h2>${last.length?`<ul>${last.map(b=>{const p=+b.pnl||0,r=b.res;
  return `<li><div class="pb-r"><span class="pk-l"><b>${esc(b.label||'Bet')}</b><small>${b.sp?`<em class="nw-lg">${esc(GL.NAME[b.sp]||b.sp)}</em>`:''}${esc(game(b))} · ${esc(day(b.gt||b.at))}</small></span><span class="pb-res pb-${esc(r)}">${r==='win'?'W':r==='loss'?'L':'P'}</span><span class="nw-fig ${p>0?'pos':p<0?'neg':''}">${p>0?'+':''}${money(p)}</span></div></li>`}).join('')}</ul>${done.length>20?`<p class="pg-none">Showing the last 20 of ${done.length}.</p>`:''}`:'<p class="pg-none">Nothing settled yet.</p>'}</section>`;
 $('bOut').innerHTML=h;drawn()}

const draw=()=>{picks();bets();if(on('vPicks'))loadPaper()};
window.addEventListener('ph-view',draw);
// redraw when the live games refresh (now.js redraws the Now strip after each load) and when bets change
new MutationObserver(draw).observe($('now'),{childList:true});
window.addEventListener('sa-bets',bets);
window.addEventListener('storage',e=>{if(typeof BT!=='undefined'&&e.key===BT.KEY)bets()});
draw();
}
