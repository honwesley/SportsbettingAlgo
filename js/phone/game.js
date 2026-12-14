// Sports Algo phone site: one game (m/game.html?sp=nba&id=401...&d=2026-12-13). The minimal lab:
//  · the scoreboard (logos, short names, score, status)
//  · the lines: spread, total and moneyline, pregame and DraftKings live
//  · the model's read once the game is live: each side's chance to win, and every line it likes right now
//    (the same model and settings as the lab and Live Picks; one look, so check the price before you bet)
//  · log any priced line as a bet (stake = the model's Kelly stake or your own), and your bets on this game
// Refreshes every 20 seconds while the game is live and the page is visible.
{
const{$,esc,readS,logo,short,status,lines}=PH;
const q=new URLSearchParams(location.search),SP=q.get('sp')||'',ID=q.get('id')||'',DAY=q.get('d')||GL.today();
const X={g:null,r:null,lo:null,out:null,err:'',at:0,busy:false};
const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pr=p=>{if(!(p>0&&p<1))return '—';const f=readS().fmt||'prob';return f==='am'&&typeof toAm==='function'?toAm(p):f==='dec'?(1/p).toFixed(2):pct(p)};
const pts=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const pill=x=>x>=8?'pw-s':x>=6?'pw-l':x>4?'pw-f':'pw-a';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<100?2:0,maximumFractionDigits:Math.abs(v)<100?2:0});
const am=v=>GL.amTxt(v)||'—';
const sgn=v=>{const x=GL.num(v);return isFinite(x)?(x>0?'+'+x:x<0?'−'+Math.abs(x):'PK'):'—'};
if(document.referrer&&new URL(document.referrer).origin===location.origin)$('gmBack').addEventListener('click',e=>{e.preventDefault();history.back()});

async function load(fresh){if(X.busy)return;X.busy=true;
 try{if(!SP||!ID)throw new Error('No game picked.');
  // the game from its day's scoreboard (a day either side if it moved)
  if(!X.g||fresh){let g=null;for(const d of[DAY,GL.shiftDay(DAY,-1),GL.shiftDay(DAY,1)]){try{const r=await GL.fetchDay(SP,d,undefined,fresh||!!X.g);g=(r.games||[]).find(x=>String(x.id)===ID);if(g)break}catch(e){}}
   if(!g)throw new Error(X.g?'':'Couldn\'t find this game on ESPN.');X.g=g}
  const g=X.g;
  if(g.st==='in'||g.st==='post'||!X.lo){
   if(SP==='mma'){const f=await GL.mmaLive(g,true).catch(()=>null);if(f){X.r=f.r;X.lo=f.lo}}
   else{const[sum,od]=await Promise.all([g.st!=='pre'?fetch(GL.SUMMARY(SP)+encodeURIComponent(ID),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null):null,GL.odds(SP,ID).catch(()=>null)]);
    if(sum&&typeof LV!=='undefined'){const r=LV.parse(sum,SP);if(r)X.r=r}if(od)X.lo=od}}
  X.out=null;
  if(g.st==='in'&&X.lo&&X.lo.live&&typeof SCAN!=='undefined'){const r=X.r||{state:'in',hs:g.h.score,as:g.a.score,period:g.per,clock:g.clock,half:g.half};
   try{X.out=SCAN.run(SP,r,g.o||X.lo.pre||{},X.lo.live,SCAN.settings(readS()),{h:GL.name(g.h,SP),a:GL.name(g.a,SP)})}catch(e){X.out=null}}
  X.err='';X.at=Date.now()}
 catch(e){X.err=e.message||'Couldn\'t load this game.'}
 finally{X.busy=false}render()}

// each side's chance to win from the model's final-margin map (home margin > 0 = home wins, a tie splits)
function winH(m){try{const pm=m.D&&m.D.pm;if(!pm)return NaN;let w=0;for(const[k,v]of pm)if(k>0)w+=v;return w+(pm.get(0)||0)/2}catch(e){return NaN}}

function board(g){const sc=(t,o)=>SP==='mma'||g.st==='pre'||t.score==null?'':`<strong class="pg-sc${g.st==='post'?(t.win?' up':''):(o.score==null||t.score>=o.score?' up':'')}">${esc(t.score)}</strong>`;
 const r=X.r||{},st=g.st==='in'?(r.half?'Halftime':r.detail?GL.status({sd:r.detail}):status(g)):status(g);
 const ev=GL.evTag?GL.evTag(g,SP):'';
 return `<section class="pgm-board is-${esc(g.st)}"><div class="pgm-sides">
  <span class="pg-tm pgm-tm">${logo(g.a,SP)}<b>${esc(short(g.a,SP))}</b><em>${esc(g.a.rec||'')}</em></span>
  ${sc(g.a,g.h)||'<span></span>'}
  <span class="pg-st"><b>${g.st==='in'?'<i class="pg-dot" aria-hidden="true"></i> ':''}${esc(st)}</b>${lines(g,SP)}</span>
  ${sc(g.h,g.a)||'<span></span>'}
  <span class="pg-tm pgm-tm">${logo(g.h,SP)}<b>${esc(short(g.h,SP))}</b><em>${esc(g.h.rec||'')}</em></span>
 </div>${ev?`<p class="pgm-ev">${ev}</p>`:''}${g.venue?`<p class="pgm-ven">${esc(g.venue)}</p>`:''}</section>`}

function linesCard(g){const pre=g.o||(X.lo&&X.lo.pre)||null,lv=g.st==='in'&&X.lo&&X.lo.live||null;if(!pre&&!lv)return '';
 const A=esc(g.a.abbr||short(g.a,SP)),H=esc(g.h.abbr||short(g.h,SP));
 const col=(o,k)=>{if(!o)return '<td>—</td>';
  if(k==='spA'){const x=GL.num(o.spH);return `<td>${isFinite(x)?sgn(-x):'—'}<small>${am(o.spAo)}</small></td>`}
  if(k==='spH')return `<td>${sgn(o.spH)}<small>${am(o.spHo)}</small></td>`;
  if(k==='ov')return `<td>o${esc(o.tot||'—')}<small>${am(o.ov)}</small></td>`;
  if(k==='un')return `<td>u${esc(o.tot||'—')}<small>${am(o.un)}</small></td>`;
  return `<td>${am(o[k])}</td>`};
 const rowsFor=SP==='mma'?[['mlA',A],['mlH',H]]:[['spA',`${A} spread`],['spH',`${H} spread`],['ov','Over'],['un','Under'],['mlA',`${A} moneyline`],['mlH',`${H} moneyline`]];
 return `<section class="pg-grp pgm-card" data-sec="Lines"><h2>Lines<small>DraftKings</small></h2>
  <table class="pgm-lines"><thead><tr><th></th><th>Pregame</th>${lv?'<th class="is-live">Live</th>':''}</tr></thead>
  <tbody>${rowsFor.map(([k,l])=>`<tr><th>${l}</th>${col(pre,k)}${lv?col(lv,k):''}</tr>`).join('')}</tbody></table></section>`}

function modelCard(g){if(g.st==='pre')return `<section class="pg-grp pgm-card"><h2>Model</h2><p class="pg-none">The model reads the game once it starts: each side's chance to win and the live lines it likes.</p></section>`;
 if(g.st==='post')return '';
 const o=X.out;if(!o)return `<section class="pg-grp pgm-card"><h2>Model</h2><p class="pg-none">${X.lo&&X.lo.live?'Can\'t price this game right now.':'Waiting for DraftKings\' live lines…'}</p></section>`;
 const wH=winH(o.m),wA=1-wH,S=SCAN.settings(readS());
 const bar=isFinite(wH)?`<div class="pgm-wp"><div class="pgm-wp-l"><b>${pct(wA)}</b><span>${esc(short(g.a,SP))}</span></div><div class="pgm-wp-bar" role="img" aria-label="${esc(short(g.a,SP))} ${pct(wA)}, ${esc(short(g.h,SP))} ${pct(wH)}"><i style="width:${(wA*100).toFixed(1)}%"></i></div><div class="pgm-wp-l r"><b>${pct(wH)}</b><span>${esc(short(g.h,SP))}</span></div></div>`:'';
 const P=o.picks||[],rest=(o.lines||[]).filter(z=>!P.includes(z)).sort((p,q)=>(q.edge||-1)-(p.edge||-1));
 return `<section class="pg-grp pgm-card" data-sec="Model"><h2>Model<small>chance to win</small></h2>${bar}
  <h3 class="pgm-sub">Model's picks<small>${P.length?`${P.length} line${P.length>1?'s':''}`:'none'}</small></h3>
  ${P.length?`<ul>${P.map(lineRow).join('')}</ul><p class="pgm-note">One look at the lines: check the price before you bet. Live Picks waits for a second update to confirm.</p>`:`<p class="pg-none">Pass: no line beats the model by ${(S.thresh*100).toFixed(1)} points with positive EV right now.</p>`}
  ${rest.length?`<details class="pgm-all"><summary>Every live line <small>${rest.length}</small></summary><ul>${rest.map(lineRow).join('')}</ul></details>`:''}</section>`}

// one priced line, tap Log to put it in your bet tracker (the lab's ticket, minimal: the stake is the model's
// Kelly stake, or type your own)
const LOGGED=new Map();
function lineRow(z){const k=z.key,done=LOGGED.get(k);
 return `<li class="pk-r pgm-line" data-key="${esc(k)}"><span class="pk-l"><b>${esc(z.label)}</b><small>Model ${pct(z.mp)}</small></span><span class="nw-fig"><small>Price</small>${esc(pr(z.listed))}</span><span class="nw-fig ${z.edge>0?'pos':'neg'}"><small>Edge</small>${pts(z.edge)}</span><span class="nw-fig"><b class="pw ${pill(z.power)}">${isFinite(z.power)?z.power.toFixed(1):'—'}</b>${z.stake>0?`<small>${money(z.stake)}</small>`:''}</span>
  <span class="pgm-log">${done?`<em class="pos">Logged ${money(done)} ✓</em>`:`<label><span>Stake $</span><input type="number" inputmode="decimal" min="0" step="1" value="${z.stake>0?z.stake.toFixed(0):''}" placeholder="0"></label><button type="button" class="btn sm" data-log="${esc(k)}">Log bet</button>`}</span></li>`}
function logBet(k,stake){const o=X.out,g=X.g;if(!o||!g||typeof BT==='undefined')return false;const z=(o.lines||[]).find(x=>x.key===k);if(!z||!isFinite(z.cost)||!(stake>0))return false;
 const I=o.I,S=readS(),now=Date.now(),rule=BT.ruleFromSide(z.key,z.yes,I.spLine,I.totLine,S.mode==='yn');if(!rule)return false;
 const r=X.r||{},state=`${GL.name(g.a,SP)} ${r.as??g.a.score??0}, ${GL.name(g.h,SP)} ${r.hs??g.h.score??0} · ${r.detail?GL.status({sd:r.detail}):status(g)}`;
 const L=BT.load();
 L.unshift({id:now.toString(36)+Math.random().toString(36).slice(2,6),at:new Date(now).toISOString(),sp:SP,gid:String(g.id),gt:g.t,away:GL.name(g.a,SP),home:GL.name(g.h,SP),label:z.label,rule,
  listed:z.listed,cost:z.cost,mp:z.mp,fair:isFinite(z.fair)?z.fair:null,edge:z.edge,power:z.power,stake:Math.round(stake*100)/100,mdl:true,state,pre:false,mode:S.mode||'book',ct:S.mode==='yn'?(z.yes?'yes':'no'):null,src:'phone',mod:new Date(now).toISOString()});
 BT.save(L);window.dispatchEvent(new CustomEvent('sa-bets',{detail:{}}));LOGGED.set(k,stake);return true}
$('gm').addEventListener('click',e=>{const b=e.target.closest('button[data-log]');if(!b)return;const li=b.closest('li'),v=parseFloat(li.querySelector('input').value);
 if(!(v>0)){li.querySelector('input').focus();return}if(logBet(b.dataset.log,v)){b.blur();render()}});
function betsCard(){if(typeof BT==='undefined')return '';const L=BT.load().filter(b=>b.sp===SP&&String(b.gid)===ID);if(!L.length)return '';
 return `<section class="pg-grp pgm-card" data-sec="Your bets"><h2>Your bets<small>${L.length}</small></h2><ul>${L.map(b=>{const r=b.res,p=+b.pnl||0;
  return `<li class="pk-r"><span class="pk-l"><b>${esc(b.label||'Bet')}</b><small>${money(+b.stake||0)} at ${esc(pr(b.cost))}</small></span>${r?`<span class="pb-res pb-${esc(r)}">${r==='win'?'W':r==='loss'?'L':r==='push'?'P':'—'}</span><span class="nw-fig ${p>0?'pos':p<0?'neg':''}">${p>0?'+':''}${money(p)}</span>`:'<span class="nw-fig"><small>Open</small></span>'}</li>`}).join('')}</ul></section>`}

function render(){const g=X.g,box=$('gm');
 // don't redraw under your thumb while you type a stake; keep 'Every live line' open across refreshes
 const ae=document.activeElement,typing=ae&&ae.tagName==='INPUT'&&ae.closest('.pgm-log');if(typing){X.pending=true;return}X.pending=false;
 const wasOpen=!!box.querySelector('.pgm-all[open]');
 $('phTitle').textContent=GL.NAME[SP]||'Game';
 if(!g){box.innerHTML=`<p class="nw-empty pg-msg">${X.err?esc(X.err):'Loading the game…'}</p><p class="pk-foot"><a href="./#games">All games ›</a></p>`;return}
 document.title=`${short(g.a,SP)} at ${short(g.h,SP)} · Sports Algo`;
 const fol=$('gmFol'),on=GL.isFollowed(SP,g.id);fol.hidden=SP==='mma';fol.setAttribute('aria-pressed',on);fol.classList.toggle('on',on);fol.setAttribute('aria-label',on?'Stop following this game':'Follow this game');
 box.innerHTML=board(g)+modelCard(g)+linesCard(g)+betsCard()+
  `${X.err?`<p class="pg-none">${esc(X.err)}</p>`:''}`;
 if(wasOpen){const d=box.querySelector('.pgm-all');if(d)d.open=true}
}
document.addEventListener('focusout',()=>setTimeout(()=>{if(X.pending)render()},400));
$('gmFol').addEventListener('click',()=>{if(X.g){GL.toggleFollow(SP+':'+X.g.id,X.g);render()}});
window.addEventListener('sa-bets',render);

render();load();
setInterval(()=>{if(!document.hidden&&X.g&&X.g.st==='in'&&Date.now()-X.at>=20e3)load(true)},5e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&X.g&&X.g.st!=='post')load(true)});
}
