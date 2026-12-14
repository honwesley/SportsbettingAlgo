// Sports Algo lab, part 2 of 7: Reading the inputs, running the model, the bet slip, stats, checks, momentum, the ladder, Rate a Line, the charts.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
function read(){const c=SPORTS[st.sport],n=k=>num($(k).value),z=k=>{const v=n(k);return isFinite(v)?v:0};
 const pre=$('period').value==='0',ht=isHT(),run=!!st.runOn&&!pre;PREOFF.forEach(k=>{$(k).disabled=pre});if(ht)$('clock').disabled=$('poss').disabled=true;$('runTog').disabled=pre;$('runTog').setAttribute('aria-pressed',!!st.runOn);$('runTxt').textContent=st.runOn?'On':'Off';$('runBox').hidden=!st.runOn;$('preTog').setAttribute('aria-pressed',!!st.preOn);$('preTxt').textContent=st.preOn?'Shown':'Hidden';$('preBox').hidden=!st.preOn;$('preNote').textContent=st.preOn?'':preSummary();const gr=k=>run?z(k):0;$('ytg').disabled=$('dd').disabled=pre||ht||$('poss').value==='0';const dd=parseDD($('dd').value);$('dd').classList.toggle('bad',$('dd').value.trim()!==''&&!dd);const g=k=>pre?0:z(k);
 const I={rounds:mmaR(),hs:g('hs'),as:g('as'),period:perNum(),clock:pre||ht?0:parseClock($('clock').value),poss:pre||ht?0:+$('poss').value,ytg:Math.min(99,Math.max(1,n('ytg')||75)),pp:ppMin($('ytg').value),down:dd?dd.down:NaN,dist:dd?dd.dist:NaN,
  runH:gr('runH'),runA:gr('runA'),runMin:gr('runMin'),preSp:n('preSp'),preTot:n('preTot'),spLine:(st.mode==='yn'&&$('spTeam').value==='a'?-1:1)*n('spLine'),totLine:n('totLine'),
  mom:z('mom')/100,thresh:(isFinite(n('thresh'))?n('thresh'):3)/100,fee:Math.max(0,isFinite(n('fee'))?n('fee'):2)/100,maxP:(n('maxp')>0&&n('maxp')<100?n('maxp'):70)/100,bank:z('bank'),kelly:+$('kelly').value,sdM:n('sdM')>0?n('sdM'):c.sdM,sdT:n('sdT')>0?n('sdT'):c.sdT};
 ODDS.forEach(k=>{I[k]=toProb($(k).value,st.fmt);$(k).classList.toggle('bad',$(k).value.trim()!==''&&!isFinite(I[k]));
  const h=$('h_'+k);if(h)h.textContent=isFinite(I[k])?`${(I[k]*100).toFixed(1)}% · ${toAm(I[k])} · ${(1/I[k]).toFixed(2)}`:$(k).value.trim()?'Not a valid price':''});
 if(isMLB()){const p=$('period').value;I.half=$('half').value==='bot'?'bot':'top';I.outs=pre?0:+$('outs').value||0;I.bases=pre?0:+$('bases').value&7;I.final=p==='99';I.clock=0;I.poss=0;bbDia(pre||I.final||I.outs>=3)}
 // the followed game is over: the model plays nothing more out (the period box alone can be wrong, ESPN sometimes sends no period once a game ends)
 if(!pre&&typeof LF!=='undefined'&&LF.st==='final'&&LF.id&&LF.sp===st.sport)I.final=true;
 I.blow=st.blowOn!==false;$('blowTog').setAttribute('aria-pressed',I.blow);$('blowTxt').textContent=I.blow?'On':'Off';
 return I}

const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pp=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(Math.abs(v)<100?2:0);
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
let R=null;
function names(){return{h:$('homeName').value.trim()||'Home',a:$('awayName').value.trim()||'Away'}}
function side(v,N,d=1){const x=Math.abs(v).toFixed(d);return Math.abs(v)<.05?'Even':v>0?`${N.h} by ${x}`:`${N.a} by ${x}`}

function update(){
 selects();labels();colors();scoreboard();
 const I=read(),cfg=SPORTS[st.sport],N=names(),r=model(I,cfg),P=price(I,r,N,{fee:I.fee,yn:st.mode==='yn',mlTeam:$('mlTeam').value,spTeam:$('spTeam').value}),Rc=recommend(P,I);
 R={I,cfg,N,r,P,Rc};
 $('momTxt').textContent=`${Math.round(I.mom*100)}% · ${I.mom===0?'off, pregame rates only':I.mom<.3?'light':I.mom<=.55?'standard':I.mom<.8?'heavy':'max'}`;
 ['lgH','gH'].forEach(k=>$(k).textContent=N.h);['lgA','gA'].forEach(k=>$(k).textContent=N.a);
 if(isMMA()){R.flags=0;slip();mmaStats();table();rateOut();mmaDraw()}else{checks();slip();stats();table();mom();ladder();rateOut();drawAll()}if(typeof fbRender==='function')try{fbRender()}catch(e){console.warn('fight bets',e)}save();syncQuick();if(document.activeElement!==$('ioOut'))$('ioOut').value=exportEntry();
}

let slipKey=null;
function recLabel(text,list,cur){const{I}=R;
 const rows=list.map((x,k)=>`<tr class="${x===cur?'on':''}"><td><button type="button" class="sjump" data-key="${x.key}">${k+1}. ${esc(x.label)}</button></td><td><span class="pw" style="background:${pill(x.power)}">${x.power.toFixed(1)}</span></td><td class="pos">${pp(x.edge)}</td><td>${money(I.bank*x.kelly*I.kelly)}</td></tr>`).join('');
 const tot=list.reduce((a,x)=>a+I.bank*x.kelly*I.kelly,0);
 const body=list.length?`<table><thead><tr><th>Bet</th><th>Power</th><th>Edge</th><th>Stake</th></tr></thead><tbody>${rows}</tbody></table><p class="cap">${list.length} bet${list.length>1?'s':''} · ${money(tot)} total stake · edge in percentage points. Click a bet to show it.</p>`:`<p class="cap">No bet is positive EV and either 70%+ likely to hit or ${(I.thresh*100).toFixed(1)} points of edge right now.</p>`;
 return `<span class="srec" tabindex="0" aria-haspopup="true">${text} <i aria-hidden="true">ⓘ</i><span class="spop" role="tooltip">${body}</span></span>`}
function slip(){const{I,N,r,Rc}=R;
 // game over: no more bets to make, say how it ended and what got settled
 if(LF.st==='final'&&LF.id&&LF.sp===st.sport){const f=LF.fin||{as:num($('as').value),hs:num($('hs').value)},mm=isMMA(),w=f.as>f.hs?N.a:f.hs>f.as?N.h:null,mine=BETS.filter(b=>b.gid===LF.id&&b.sp===LF.sp),won=mine.filter(b=>b.res==='win').length,lost=mine.filter(b=>b.res==='loss').length,pl=mine.reduce((s,b)=>s+(+b.pnl||0),0);
  R.cur=null;slipKey=null;
  $('slip').innerHTML=`<div class="slip-h">${recLabel('Recommended Bet',[],null)}<span class="tag fin-tag">Final</span></div><div class="pick"><b>${mm?'Fight over':'Game over'}</b><span>${mm?`${w?`${esc(w)} won`:esc((f.x&&f.x.method)||'No winner')}${f.x&&f.x.how&&w?` · ${esc(f.x.how)}`:''}`:`${esc(N.a)} ${isFinite(f.as)?f.as:'–'}, ${esc(N.h)} ${isFinite(f.hs)?f.hs:'–'}${w?` · ${esc(w)} won`:''}`}</span></div>
  <p class="why">${mine.length?`Your ${mine.length} bet${mine.length>1?'s':''} on this game ${mine.length>1?'are':'is'} settled: ${won} won, ${lost} lost, ${pl>=0?'+':''}${money(pl)}. See the Bets tab.`:'No bets were logged on this game.'} Load another game from the header to keep going.</p>`;
  $('miniTxt').innerHTML=mm?`<b>Final</b> · ${esc(w||'No winner')}`:`<b>Final</b> · ${esc(N.a)} ${isFinite(f.as)?f.as:''}–${isFinite(f.hs)?f.hs:''} ${esc(N.h)}`;return}
 const list=Rc.best?[Rc.best,...Rc.others]:[];let i=Math.max(0,list.findIndex(x=>x.key===slipKey));const b=list[i]||null;R.cur=b;slipKey=b?b.key:null;let h;
 const nav=list.length>1?`<span class="snav"><button type="button" data-d="-1" aria-label="Previous recommended bet">‹</button><span>${i+1}/${list.length}</span><button type="button" data-d="1" aria-label="Next recommended bet">›</button></span>`:'';
 const fl=R.flags?`<p class="flags">${R.flags} line check${R.flags>1?'s':''} flagged · <a href="#checksSec">see below</a></p>`:'';
 if(b){const stake=I.bank*b.kelly*I.kelly,play=b.mp-I.thresh-I.fee;
  h=`<div class="slip-h">${recLabel(i===0?'Recommended Bet':`Recommended Bet, #${i+1} by Power`,list,b)}${nav}<span class="tag ${b.power>=8?'strong':''}">Power ${b.power.toFixed(1)}/10</span></div>
  <div class="pick"><b>${esc(b.label)}</b><span>${pct(b.listed)} · ${toAm(b.listed)}${I.fee>0?` <em class="feep" title="Price with the fee">${pct(b.cost)} · ${toAm(b.cost)}</em>`:''}</span></div>
  <div class="kv"><div><small>Model</small><strong>${pct(b.mp)}</strong></div><div><small>No-vig market</small><strong>${pct(b.fair)}</strong></div><div><small>Edge</small><strong class="pos">${pp(b.edge)} pts</strong></div><div><small>EV per $100</small><strong>${money(b.ev*100)}</strong></div><div><small>Stake</small><strong>${money(stake)}</strong></div><div><small>Playable to</small><strong>${play>0?`${pct(play)} · ${toAm(play)}`:'—'}</strong></div></div>
  <p class="why">${esc(why(b))}</p><div class="slip-act">${btBtn('logBet','Log this bet',b.label)}</div>${fl}`}
 else{const n=Rc.near;h=`<div class="slip-h">${recLabel('Recommended Bet',list,null)}<span class="tag">Pass</span></div>
  <div class="pick"><b>No bet</b>${n?`<span>closest: ${esc(n.label)}</span>`:''}</div>
  <p class="why">${Rc.count?esc(`No listed line is positive EV and either 70%+ likely to hit or ${(I.thresh*100).toFixed(1)} points of edge${Rc.capped.length?` at ${Math.round(Rc.cap*100)}% or less`:''}.${Rc.capped.length?` ${Rc.capped[0].label} has ${pp(Rc.capped[0].edge)} pts of edge but costs ${pct(Rc.capped[0].listed)}, over your ${Math.round(Rc.cap*100)}% limit.`:''}${n?` Best is ${n.label} at ${pp(n.edge)} pts.`:''}`):'Enter live prices to price the bets. The projection already uses the score and clock.'}</p>${fl}`}
 $('slip').innerHTML=h;
 $('miniTxt').innerHTML=b?`Pick: <b>${esc(b.label)}</b> · ${pp(b.edge)} pts`:`<b>No bet</b> · ${esc(r.mma?`${r.wH>=.5?N.h:N.a} ${pct(Math.max(r.wH,1-r.wH))}`:side(r.meanM,N))}`;
}
function why(b){const{N,r,P,I}=R;
 if(r.mma){const fin=`${pct(r.pFin)} it ends in a finish, ${pct(r.pDec)} it goes to the judges`;
  if(b.grp==='tot')return `Model: ${fin}; over ${I.totLine} rounds ${pct(sumIf(r.D.pt,t=>t>I.totLine))}. Finish rate ${(r.lam*60).toFixed(1)}/hr from the ${r.tsrc==='typical'?'typical card':r.tsrc}.`;
  if(b.grp==='dist')return `Model: ${fin}.`;
  return `Model: ${N.h} ${pct(r.wH)} (${pct(r.fH)} by finish, ${pct(r.pDec*r.decH)} on the cards), ${N.a} ${pct(1-r.wH)}.${r.bh||r.ba?` Your card: ${N.h} ${r.bh}, ${N.a} ${r.ba}.`:''}`}
 if(r.mlb){if(b.grp==='tot')return `Model projects ${r.meanT.toFixed(1)} runs (SD ${r.sT.toFixed(1)}) against ${I.totLine}: over ${pct(sumIf(r.D.pt,t=>t>I.totLine))}. Expected runs per 9: ${N.h} ${(r.lamH*9).toFixed(2)}, ${N.a} ${(r.lamA*9).toFixed(2)}.`;
  return `Model: ${N.h} ${pct(r.wH)} to win, ${side(r.meanM,N)} on average (SD ${r.sM.toFixed(1)}); ${pct(r.pX)} chance of extra innings.`}
 if(b.grp==='tot')return `Pace is ${r.obsPace.toFixed(2)} ${unit()}/min vs ${r.pP.toFixed(2)} expected; model projects ${r.meanT.toFixed(1)} (SD ${r.sT.toFixed(1)}) against ${I.totLine}.`;
 const mk=b.grp==='ml'?P.mk.mML:P.mk.mSP;
 return `Model projects ${side(r.meanM,N)} (SD ${r.sM.toFixed(1)}); the ${b.grp==='ml'?'moneyline':'spread'} prices ${isFinite(mk)?side(mk,N):'unknown'}.`}
// Field goal make rate by kick distance (yards to goal + 17). Approximate averages:
// college (FBS/D1) and NFL kickers, interpolated between points.
const FG={cfb:[[18,.98],[20,.97],[25,.93],[30,.87],[35,.80],[40,.72],[45,.63],[50,.52],[55,.38],[60,.22],[65,.08],[70,.02]],
 nfl:[[18,.99],[25,.98],[30,.95],[35,.90],[40,.86],[45,.80],[50,.72],[55,.62],[60,.45],[65,.25],[70,.05]]};
function fgMake(d,sport){const t=FG[sport==='nfl'?'nfl':'cfb'];if(d<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++){const[a,pa]=t[i-1],[b,pb]=t[i];if(d<=b)return pa+(pb-pa)*(d-a)/(b-a)}return 0}
// Which next scores can happen on one possession
function possiblePts(team){const fb=R.cfg.poss==='fb',p=R.I.poss,has=p===0?null:(p>0)===(team==='h');
 if(!fb)return[1,2,3]; // basketball: one possession; hockey: the next 1 to 3 goals
 if(has===null)return[2,3,6,7,8];
 return has?[3,6,7,8]:[2,6,7,8]}
function whyNot(team,v){const fb=R.cfg.poss==='fb';
 if(!fb)return R.cfg.poss==='hk'?'Pick 1 to 3 goals':R.cfg.poss==='mlb'?'Pick 1 to 3 runs':'Not possible on one basketball possession';
 if(v===1)return'A lone point can’t be scored on a possession';
 if(v===3)return'Only the team with the ball can kick a field goal';
 if(v===2)return'A safety only goes to the defense';
 return'Not possible'}
const winH=r=>{const p0=r.D.pm.get(0)||0;return calW(r,sumIf(r.D.pm,m=>m>0)+p0/2)};  // calW: NBA win % calibration (model.js, D-021)
function stats(){const{N,r,P,I}=R,be=r.D.best;
 $('stats').innerHTML=`<div class="stat"><small>${esc(N.h)} win</small><strong>${pct(P.wH)}</strong><div class="wp"><i style="width:${(P.wH*100).toFixed(1)}%"></i></div></div>
 <div class="stat"><small>Fair spread, ${esc(N.h)}</small><strong>${P.fairS===0?'PK':sgn(P.fairS)}</strong></div>
 <div class="stat"><small>Fair total</small><strong>${P.fairT}</strong></div>
 <div class="stat"><small>Projected final, ${esc(N.h)}–${esc(N.a)}</small><strong>${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}</strong></div>`;
 {const be2=r.D.best,done=r.tRem<=0,fh=done?I.hs:be2[0],fa=done?I.as:be2[1];
  $('mapBadge').innerHTML=`<small>${done?'Final score':'Most Likely Final'}</small><div class="mb-row"><i class="dotH"></i><span>${esc(N.h)}</span><b>${fh}</b></div><div class="mb-row"><i class="dotA"></i><span>${esc(N.a)}</span><b>${fa}</b></div>${done?'':`<small>${pct(r.D.max)} exact · avg ${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}</small>`}`}
 $('mapT').textContent=r.tRem<=0?`Final: ${N.h} ${I.hs}, ${N.a} ${I.as}`:`Most Likely Final: ${N.h} ${be[0]}, ${N.a} ${be[1]}`;
 // Next score: default "if X scores 7 next", or a hypothetical team + points
 const fb=R.cfg.poss==='fb',hk=R.cfg.poss==='hk',ot=r.D.ot??(r.D.pm.get(0)||0),inOT=I.period>R.cfg.per,over=r.tRem<=0;
 const nextModel=(team,pts)=>{const dh=team==='h'?pts:0,da=team==='a'?pts:0;
  // who gets the ball after: football safety -> scoring team receives; otherwise the other team
  const toScorer=fb&&pts===2,toHome=toScorer?team==='h':team!=='h';
  return model({...I,hs:I.hs+dh,as:I.as+da,poss:hk?0:toHome?1:-1,ytg:75,down:1,dist:10},R.cfg)};
 const cell=(l,v,sub='')=>`<div><small>${l}</small><b>${v}</b><small>${sub}</small></div>`;
 const chg=(x,y)=>`<span class="old">${pct(x)}</span><span class="arr">→</span><span class="${y>x+5e-4?'up':y<x-5e-4?'dn':''}">${pct(y)}</span>`;
 const wl=(dot,name,x,y)=>`<span class="wl"><i class="${dot}"></i><span class="nm">${esc(name)}</span>${chg(x,y)}</span>`;
 const tog=`<button type="button" class="tog" data-hyp="tog" aria-pressed="${!!st.hypOn}"><i></i><span>Hypothetical</span></button>`;
 let h=st.hypOn?'':`<div class="hyp-h"><span class="sub">Next score</span>${tog}</div>`;R.hyp=null;
 if(!st.hypOn){const po=I.poss,otc=R.cfg.poss==='mlb'?cell(I.period>9?'Extra innings':'Extra innings chance',I.period>9?'Under way':pct(r.pX)):hk&&inOT?cell('Overtime','Next goal wins',`then a shootout`):cell(inOT?'Another overtime':'Overtime chance',pct(ot));
  if(fb&&po!==0&&!over){const T=po>0?'h':'a',TN=T==='h'?N.h:N.a,w7=winH(nextModel(T,7)),w3=winH(nextModel(T,3)),dist=Math.round(I.ytg)+17,fg=fgMake(dist,st.sport);
   h+=`<div class="hyp-out fb4">`+cell(`If ${esc(TN)} scores a TD`,chg(P.wH,w7),`${esc(N.h)} win`)
    +cell(`If ${esc(TN)} kicks a FG`,chg(P.wH,w3),`${esc(N.h)} win`)
    +cell(`${dist}-yd FG make`,fg<.02?'&lt;2%':pct(fg),st.sport==='nfl'?'avg NFL kicker':'avg D1 kicker')+otc+`</div>`}
  else{const bb=R.cfg.poss==='mlb',pts=fb?7:hk||bb?1:6,unit=fb?'scores 7':hk?'scores':bb?'scores a run':`goes on a ${pts}-0 run`;
   const wh=over?NaN:winH(nextModel('h',pts)),wa=over?NaN:winH(nextModel('a',pts));
   h+=`<div class="hyp-out">`+cell(`If ${esc(N.h)} ${unit} next`,isFinite(wh)?chg(P.wH,wh):'—',`${esc(N.h)} win`)
    +cell(`If ${esc(N.a)} ${unit} next`,isFinite(wa)?chg(P.wH,wa):'—',`${esc(N.h)} win`)+otc+`</div>`
   if(fb&&!over)h+=I.period===0||isHT()?`<p class="cap hyp-hint">Touchdown, field goal and kicker odds appear once ${I.period===0?'the game is live':'the second half starts'} and a team has the ball.</p>`:`<p class="cap hyp-hint">Who has the ball? <button type="button" data-setposs="1"><i class="dotH"></i>${esc(N.h)}</button><button type="button" data-setposs="-1"><i class="dotA"></i>${esc(N.a)}</button> to see touchdown, field goal and kicker odds.</p>`}}
 else{const team=st.hypTeam==='a'?'a':'h',ok=possiblePts(team);let pts=+st.hypPts||7;if(!ok.includes(pts)){pts=ok.includes(7)?7:ok[0];st.hypPts=pts}
  const T=team==='h'?N.h:N.a;
  h+=`<div class="hyp-h on"><div class="hseg">${['h','a'].map(k=>`<button type="button" data-hteam="${k}" aria-pressed="${k===team}"><i class="${k==='h'?'dotH':'dotA'}"></i>${esc(k==='h'?N.h:N.a)}</button>`).join('')}</div>
   <div class="hpts">${[1,2,3,6,7,8].map(v=>`<button type="button" data-hpts="${v}" aria-pressed="${v===pts}" ${ok.includes(v)?'':`disabled title="${esc(whyNot(team,v))}"`}>+${v}</button>`).join('')}</div>${tog}</div>`;
  if(over||pts==null){h+=`<p class="cap">The game is over.</p>`}
  else{const r2=nextModel(team,pts),w2=winH(r2),sp=I.spLine,t=I.totLine,ot2=r2.D.ot??(r2.D.pm.get(0)||0);
   const cov=(rr)=>{const w=sumIf(rr.D.pm,m=>m+sp>0),l=sumIf(rr.D.pm,m=>m+sp<0);return w/(w+l)},ovr=(rr)=>{const w=sumIf(rr.D.pt,x=>x>t),l=sumIf(rr.D.pt,x=>x<t);return w/(w+l)};
   const nh=I.hs+(team==='h'?pts:0),na=I.as+(team==='a'?pts:0),nxt=pts===2&&fb?T:(team==='h'?N.a:N.h);
   R.hyp={best:r2.D.best,p:r2.D.max,T,pts,nh,na};
   h+=`<p class="cap hyp-what">If <b class="ink">${esc(T)} scores ${pts}${hk?` goal${pts>1?'s':''}`:''}</b> (${esc(N.h)} ${nh}, ${esc(N.a)} ${na}${fb?`, ${esc(nxt)} ball next`:''}). Grey ring on the map: new most likely final.</p><div class="hyp-out on">`
    +cell('Win chance',wl('dotH',N.h,P.wH,w2)+wl('dotA',N.a,1-P.wH,1-w2))
    +(isFinite(sp)?cell(`${esc(N.h)} ${sgn(sp)} covers`,chg(cov(r),cov(r2))):'')
    +(isFinite(t)?cell(`Over ${t}`,chg(ovr(r),ovr(r2))):'')
    +cell(inOT?'Another overtime':'Overtime chance',chg(ot,ot2))+`</div>`}}
 $('quad').innerHTML=h;
}
function table(){const{I,P,Rc}=R;
 $('tbl').tBodies[0].innerHTML=P.sides.map(s=>{const has=isFinite(s.listed),stake=has?I.bank*s.kelly*I.kelly:0;
  return `<tr class="${R.cur===s?'rec':''}"><td data-l="Bet">${esc(s.label)}${s.push>.01?` <small style="color:var(--mute)">push ${pct(s.push)}</small>`:''}</td><td data-l="Listed">${has?`${pct(s.listed)} · ${toAm(s.listed)}${I.fee>0?`<br><em class="feep" title="Price with the fee">${pct(s.cost)} · ${toAm(s.cost)}</em>`:''}`:'—'}</td><td data-l="No-vig">${pct(s.fair)}</td><td data-l="Model">${pct(s.mp)}</td><td data-l="Edge" class="${s.edge>=I.thresh?'pos':s.edge<0?'neg':''}">${pp(s.edge)}</td><td data-l="Power">${isFinite(s.power)?`<span class="pw" style="background:${pill(s.power)}">${s.power.toFixed(1)}</span>`:'—'}</td><td data-l="EV per $100" class="${s.ev>0?'pos':s.ev<0?'neg':''}">${has?money(s.ev*100):'—'}</td><td data-l="Stake">${s.over&&has?`<span class="overcap" title="Priced over your ${Math.round(I.maxP*100)}% limit, so never recommended">Over ${Math.round(I.maxP*100)}%</span>`:stake>0&&s.ev>0&&(s.mp>=.7||s.edge>=I.thresh)?money(stake):'—'}</td></tr>`}).join('');
}
function checks(){const{I,N,r,P}=R,L=[],mk=P.mk,th=I.thresh;
 const pairs=[['Moneyline',mk.ml,P.sides.filter(s=>s.grp==='ml')],['Spread',mk.sp,P.sides.filter(s=>s.grp==='sp')],['Total',mk.tp,P.sides.filter(s=>s.grp==='tot')]];
 for(const[nm,m,ss]of pairs){if(!m)continue;
  if(m.both&&m.vig<0)L.push(['bad',`${nm}: the two sides add to ${pct(1+m.vig)}, under 100%. Either a price is mistyped or the books disagree enough for an arbitrage.`]);
  else if(m.both&&m.vig>.08)L.push(['warn',`${nm}: ${pct(m.vig)} margin on this market, heavier than the usual 4–6% live.`]);
  if(!m.both)L.push(['warn',`${nm}: only one side entered, so the margin cannot be removed and edges are overstated.`]);
  const off=ss.find(s=>isFinite(s.edge)&&s.edge>=th);
  if(off)L.push(['bad',`${nm} looks mispriced: listed ${pct(off.fair)} no-vig for ${off.label}, model says ${pct(off.mp)}. The market underrates this side by ${pp(off.edge)} pts.`]);
  else if(ss.some(s=>isFinite(s.edge)))L.push(['ok',`${nm} is in line with the model, within ${(th*100).toFixed(1)} pts.`])}
 if(isFinite(mk.mML)&&isFinite(mk.mSP)&&mk.sp){const d=mk.mML-mk.mSP;
  if(Math.abs(d)>Math.max(1,.12*r.sM))L.push(['warn',`Moneyline and spread disagree: the moneyline prices ${side(mk.mML,N)}, the spread prices ${side(mk.mSP,N)}. ${d<0?N.h:N.a} moneyline is the cheaper way to back ${d<0?N.h:N.a}.`]);
  else L.push(['ok',`Moneyline and spread agree with each other (${side(mk.mML,N)} vs ${side(mk.mSP,N)}).`])}
 if(r.pre&&r.pre.both&&isFinite(I.preSp)&&!isHK()&&!r.mlb){const pw=cdf(-I.preSp/r.sdM),d=r.pre.fa-pw;
  if(Math.abs(d)>.04)L.push(['warn',`Pregame lines disagree: the spread implied ${N.h} ${pct(pw)} to win, the moneyline ${pct(r.pre.fa)}.`])}
 if(r.el>0&&isFinite(I.totLine)&&!r.mlb){const pace=I.hs+I.as+r.obsPace*r.tRem;if(Math.abs(pace-I.totLine)>r.sT*.5)L.push(['warn',`At the current pace the game finishes near ${pace.toFixed(1)}, ${Math.abs(pace-I.totLine).toFixed(1)} from the live total of ${I.totLine}. The model shrinks pace toward the pregame total, projecting ${r.meanT.toFixed(1)}.`])}
 if(r.blow>0){const ld=r.curM>0?N.h:N.a,per=R.cfg.per===2?'2nd half':R.cfg.per===3?'3rd period':'4th quarter';L.push(['info',`Blowout: ${ld} leads by ${Math.abs(r.curM)} in the ${per}. The model expects the clock to run, with about ${Math.round((1-r.slow)*100)}% less scoring the rest of the way (projected total ${r.meanT.toFixed(1)}).`])}
 if(r.src==='none')L.push(['warn','No pregame or live spread or moneyline entered, so the model assumes an even game.']);
 else if(r.src.startsWith('live'))L.push(['info',`No pregame lines entered, so the model's baseline comes from the ${r.src}${r.tsrc==='live'?' and live total':''}. Edges come from momentum, possession, key numbers and disagreements between markets.`]);
 if(!L.length)L.push(['ok','Enter live prices to check them.']);
 R.flags=L.filter(x=>x[0]==='warn'||x[0]==='bad').length;
 $('checks').innerHTML=L.map(([c,t])=>`<li class="${c}">${esc(t)}</li>`).join('');
}
function mom(){const{N,r,I}=R;$('needle').style.transform=`rotate(${(r.momIdx*90).toFixed(1)}deg)`;
 if(r.el<=0){$('momC').innerHTML='<h3>Momentum</h3><p class="cap">Starts once the clock runs.</p>';return}
 const vs=r.curM-r.rP*r.el,lead=vs>=0?N.h:N.a,idx=Math.round(r.momIdx*100);
 $('momC').innerHTML=`<h3>Momentum</h3><p class="mi">${Math.abs(idx)} <span>${idx===0?'neutral':'toward '+esc(idx>0?N.h:N.a)}</span></p>
 <p class="cap" style="margin-top:4px">Moves margin <b class="ink">${Math.abs(r.shM).toFixed(1)} toward ${esc(r.shM>=0?N.h:N.a)}</b>, total <b class="ink">${r.shT>=0?'+':'−'}${Math.abs(r.shT).toFixed(1)}</b> at ${Math.round(I.mom*100)}% influence.</p>`;
 // (the Momentum Breakdown section was removed, Dec 2026: the gauge above keeps the headline)
}
const LAD=[{k:'pre',n:'Pregame',d:'The original pregame line, before anything happened.'},{k:'mkt',n:'Live market',d:'What the market prices right now, with the bookmaker margin removed.'},{k:'mod',n:'Model',d:'This model: score, clock, possession and momentum.'},{k:'nom',n:'No momentum',d:'The model with momentum switched off: score, clock and the baseline rate only.'}];
const ladHide=new Set();
function ladder(){const{N,r,P,I}=R,mk=P.mk,live=r.src.startsWith('live');
 $('ladLeg').innerHTML=LAD.map(x=>`<button type="button" class="lchip ${x.k}" data-k="${x.k}" aria-pressed="${!ladHide.has(x.k)}" title="${x.d}"><i></i>${x.n}</button>`).join('');
 const H=`<span class="h">${esc(N.h)}</span>`,A=`<span class="a">${esc(N.a)}</span>`,tm=v=>v>0?H:A;
 const sd=v=>Math.abs(v)<.05?'even':`${v>0?esc(N.h):esc(N.a)} by ${Math.abs(v).toFixed(1)}`;
 const row=o=>{const vals=LAD.map(x=>({...x,v:o.v[x.k]})).filter(x=>isFinite(x.v));if(!vals.length)return'';
  let lo=Math.min(...vals.map(x=>x.v),...(o.must||[])),hi=Math.max(...vals.map(x=>x.v),...(o.must||[]));const pad=Math.max(o.minPad,(hi-lo)*.18);lo=o.clamp?Math.max(o.clamp[0],lo-pad):lo-pad;hi=o.clamp?Math.min(o.clamp[1],hi+pad):hi+pad;
  const X=v=>((v-lo)/(hi-lo)*100);
  const shown=vals.filter(x=>!ladHide.has(x.k)).sort((a,b)=>X(a.v)-X(b.v)),lanes=[];
  for(const x of shown){let L=0;while(lanes[L]!=null&&X(x.v)-lanes[L]<24)L++;lanes[L]=X(x.v);x.lane=L}
  const nl=Math.max(1,lanes.length),top=nl*22+8,trackY=top+6;
  let h=`<div class="lplot" style="height:${trackY+40}px"><div class="ltrack" style="top:${trackY-6}px;background:${o.bg(X)}"></div>`;
  if(o.zero!=null&&o.zero>lo&&o.zero<hi)h+=`<i class="lzero" style="left:${X(o.zero)}%;top:${trackY-10}px"></i>`;
  const m=o.v.mkt,d=o.v.mod;
  if(isFinite(m)&&isFinite(d)&&!ladHide.has('mkt')&&!ladHide.has('mod'))h+=`<i class="lgap" style="left:${Math.min(X(m),X(d))}%;width:${Math.abs(X(d)-X(m))}%;top:${trackY-6}px" title="Gap between the market and the model"></i>`;
  for(const x of vals){const hid=ladHide.has(x.k)?' hide':'';const tip=`${x.n}: ${o.f(x.v)}. ${x.d}`;
   h+=`<button type="button" class="mk ${x.k}${hid}" style="left:${X(x.v)}%;top:${trackY}px" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
   if(!hid)h+=`<span class="llab ${x.k}${X(x.v)<18?' l':X(x.v)>82?' r':''}" style="left:${X(x.v)}%;top:${(nl-1-x.lane)*22}px">${esc(x.n)} · ${esc(o.short(x.v))}</span>`}
  h+=o.ticks(lo,hi).map(t=>`<span class="ltick${X(t)<10?' l':X(t)>90?' r':''}" style="left:${X(t)}%;top:${trackY+14}px">${esc(o.tl(t))}</span>`).join('');
  h+='</div>';
  return `<div class="lad"><div class="lad-h"><b>${o.t}</b>${o.edge}</div>${h}<p class="lsay">${o.say}</p></div>`};
 const tk=(lo,hi)=>ticks(lo,hi,400);
 // margin, home perspective
 const U=unit(),HF=isHK()?.15:.5,mM=isFinite(mk.mSP)?mk.mSP:mk.mML,pM=live?NaN:r.mu0,dM=r.meanM-mM,mv=mM-pM;
 const spT=isFinite(I.spLine)?(dM>0?`${esc(N.h)} ${sgn(I.spLine)}`:`${esc(N.a)} ${sgn(-I.spLine)}`):(dM>0?esc(N.h):esc(N.a));
 let sayM=isFinite(pM)&&isFinite(mM)?`Since pregame the market has moved <b>${Math.abs(mv).toFixed(1)} ${U} toward ${tm(mv)}</b> (${sd(pM)} → ${sd(mM)}). `:'';
 sayM+=isFinite(mM)?(Math.abs(dM)<HF?`The model's projection is within ${isHK()?'a few tenths of a goal':'half a point'} of the market (${sd(r.meanM)}).${R.cfg.poss==='fb'?' Any spread edge here comes from how often games land on key numbers like 3 and 7; see the priced bets below.':' Little or no edge on the spread.'}`:`The model has ${sd(r.meanM)}, <b>${Math.abs(dM).toFixed(1)} ${U} better for ${tm(dM)}</b> than the market, so the value is on <b class="y">${spT}</b>.`):`The model has ${sd(r.meanM)}. Enter a live spread or moneyline to compare.`;
 if(Math.abs(r.meanM-r.priorM)>=.3)sayM+=` Momentum accounts for ${Math.abs(r.meanM-r.priorM).toFixed(1)} ${U} of it.`;
 const awayC='color-mix(in srgb,var(--away) 55%,transparent)',homeC='color-mix(in srgb,var(--home) 55%,transparent)';
 const html=row({t:'Final Margin',v:{pre:pM,mkt:mM,mod:r.meanM,nom:r.priorM},minPad:isHK()?1:3,must:[0],zero:0,
  bg:X=>`linear-gradient(90deg,${awayC},transparent ${X(0)}%,${homeC})`,f:sd,short:v=>sd(v),ticks:tk,tl:t=>t===0?'Even':`${t>0?N.h:N.a} ${Math.abs(t)}`,
  edge:isFinite(mM)?(Math.abs(dM)<HF?'<span class="edge flat">In line</span>':`<span class="edge pos">Model ${Math.abs(dM).toFixed(1)} ${U} toward ${esc(dM>0?N.h:N.a)}</span>`):'',say:sayM})
 // total
 +(()=>{const mT=mk.tMk,pT=r.tsrc!=='pregame'?NaN:isHK()?I.preTot:r.T0,dT=r.meanT-mT,mv2=mT-pT;
  let say=isFinite(pT)&&isFinite(mT)?`Since pregame the market total has moved <b>${mv2>=0?'up':'down'} ${Math.abs(mv2).toFixed(1)}</b> (${pT.toFixed(1)} → ${mT.toFixed(1)}). `:'';
  say+=isFinite(mT)?(Math.abs(dT)<HF?`The model agrees with the market (${r.meanT.toFixed(1)}). No edge on the total.`:`The model projects <b>${r.meanT.toFixed(1)}</b>, ${Math.abs(dT).toFixed(1)} ${dT>0?'more':'fewer'} ${isHK()?'goals':'points'} than the market, so the value is on the <b class="y">${dT>0?'Over':'Under'} ${I.totLine}</b>.`):`The model projects ${r.meanT.toFixed(1)}. Enter a live total to compare.`;
  if(Math.abs(r.meanT-r.priorT)>=.3)say+=` Pace momentum accounts for ${Math.abs(r.meanT-r.priorT).toFixed(1)} ${U}.`;
  return row({t:'Final Total',v:{pre:pT,mkt:mT,mod:r.meanT,nom:r.priorT},minPad:isHK()?1:3,zero:isFinite(mT)?mT:null,
   bg:X=>isFinite(mT)?`linear-gradient(90deg,color-mix(in srgb,var(--mute) 30%,transparent) ${X(mT)}%,color-mix(in srgb,var(--ink) 35%,transparent) ${X(mT)}%)`:'var(--line)',
   f:v=>v.toFixed(1),short:v=>v.toFixed(1),ticks:tk,tl:t=>String(t),
   edge:isFinite(mT)?(Math.abs(dT)<HF?'<span class="edge flat">No edge</span>':`<span class="edge pos">Model ${Math.abs(dT).toFixed(1)} ${dT>0?'over':'under'}</span>`):'',say})})()
 // win probability
 +(()=>{const pW=r.pre?r.pre.fa*100:live?NaN:cdf(r.mu0/r.sdM)*100,mW=mk.ml?mk.ml.fa*100:NaN,w=P.wH*100,dW=w-mW;
  let say=isFinite(pW)&&isFinite(mW)?`${H} started at <b>${pW.toFixed(1)}%</b> and the market now has them at <b>${mW.toFixed(1)}%</b>. `:'';
  say+=isFinite(mW)?(Math.abs(dW)<1?`The model agrees (${w.toFixed(1)}%). No edge on the moneyline.`:`The model has ${w.toFixed(1)}%, so the moneyline value is on <b class="y">${esc(dW>0?N.h:N.a)}</b> (${Math.abs(dW).toFixed(1)} pts).`):`The model has ${H} at ${w.toFixed(1)}%. Enter live moneyline prices to compare.`;
  return row({t:`${esc(N.h)} Win Probability`,v:{pre:pW,mkt:mW,mod:w,nom:cdf(r.priorM/r.sM)*100},minPad:5,clamp:[0,100],must:[50],zero:50,
   bg:X=>`linear-gradient(90deg,${awayC},transparent ${X(50)}%,${homeC})`,f:v=>v.toFixed(1)+'%',short:v=>v.toFixed(1)+'%',ticks:tk,tl:t=>t+'%',
   edge:isFinite(mW)?(Math.abs(dW)<1?'<span class="edge flat">No edge</span>':`<span class="edge pos">Model ${Math.abs(dW).toFixed(1)} pts toward ${esc(dW>0?N.h:N.a)}</span>`):'',say})})();
 $('ladder').innerHTML=html;
}


const pill=x=>x>=6?'#5fd394':x<=4?'#ff9a90':'#e3e6ea';
const pcol=x=>x>=6?'var(--good)':x<=4?'var(--bad)':'var(--mute)';
function fillRate(lineOnly){const I=R?R.I:read(),m=$('rMkt').value,yn=st.mode==='yn',side=$('rSide').value;let pk=$('rPick').value;
 if(m==='tot'){const lo=$('rLo').value.trim(),hi=$('rHi').value.trim();if(lo&&hi)return;pk=hi&&!lo?'u':'o';
  if(lineOnly&&(lo||hi))return;if(isFinite(I.totLine))$(pk==='u'?'rHi':'rLo').value=String(I.totLine)}
 const homeSide=m==='tot'?pk!=='u':pk!=='a',useHome=yn&&side==='no'?!homeSide:homeSide;
 const line=m==='sp'?(pk==='a'?-I.spLine:I.spLine):m==='tot'?I.totLine:NaN;
 if(isFinite(line)&&m!=='tot')$('rLine').value=m==='sp'?fmtLine(line):String(line);
 if(lineOnly)return;
 const pr=m==='dist'?((pk!=='n')!==(yn&&side==='no')?I.dsY:I.dsN):m==='ml'?(useHome?I.mlH:I.mlA):m==='sp'?(useHome?I.spH:I.spA):(useHome?I.ov:I.un);
 if(isFinite(pr))$('rPrice').value=fromProb(pr,st.fmt)}
// Totals take an Over number, an Under number, or both. Both make a range: the bet is that the total lands between them.
function rateOut(){R.rate=null;const{I,N,r}=R,yn=st.mode==='yn',side=$('rSide').value;let m=$('rMkt').value,pk=$('rPick').value,line=num($('rLine').value),lo=NaN,hi=NaN;
 if(m==='tot'){lo=num($('rLo').value);hi=num($('rHi').value);if(isFinite(lo)&&isFinite(hi))m='rng';else if(isFinite(hi)){pk='u';line=hi}else{pk='o';line=lo}}
 if(m==='rng'&&!(lo<hi)){$('rOut').innerHTML=`<p class="cap" style="margin-top:8px">The Over number has to be below the Under number to make a range.</p>`;return}
 const S={mkt:m,pick:pk,line,side,price:I.rPrice,lo,hi},x=rate(r,S,yn,I.fee);
 const what=m==='ml'?`${pk==='a'?N.a:N.h} wins`:m==='sp'?`${pk==='a'?N.a:N.h} ${isFinite(line)?fmtLine(line).replace('-','−'):''}`:m==='rng'?`Total ${isMMA()?'rounds ':''}between ${lo} and ${hi}`:m==='dist'?(pk==='n'?'Ends inside the distance':'Goes the distance'):`${pk==='u'?'Under':'Over'} ${isFinite(line)?line:''}${isMMA()?' rounds':''}`;
 const desc=yn?`${side.toUpperCase()} on “${what}”`:what,three=rngChips(r,m,pk,line,lo,hi);
 if(!x){$('rOut').innerHTML=`<p class="cap" style="margin-top:8px">${m==='tot'?'Enter an Over number, an Under number, or both for a range.':`Enter a line to rate ${esc(desc)}.`}</p>`;return}
 if(!isFinite(x.score)){$('rOut').innerHTML=`${three}<div class="ro"><p class="cap">${esc(desc)}: model ${pct(x.mp)} (${toAm(x.mp)}). Enter your price to get a power score.</p></div>`;return}
 const sc=x.score,on=Math.round(sc),p8=x.mp-.06;
 $('rOut').innerHTML=`${three}<div class="ro"><div class="big">${sc.toFixed(1)}<small>/10</small></div><div><div class="vd" style="color:${pcol(sc)}">${verdict(sc)}</div><div class="pbar">${Array.from({length:10},(_,i)=>`<i style="${i<on?`background:${pcol(sc)}`:''}"></i>`).join('')}</div><small class="cap">${esc(desc)}</small></div>
 <div class="kv"><div><small>Model</small><strong>${pct(x.mp)}</strong></div>${I.fee>0?`<div><small>Price with fee</small><strong class="feep">${pct(x.cost)} · ${toAm(x.cost)}</strong></div>`:''}<div><small>Edge vs price</small><strong class="${x.edge>0?'pos':x.edge<0?'neg':''}">${pp(x.edge)} pts</strong></div><div><small>EV per $100</small><strong>${money(x.ev*100)}</strong></div></div>
 ${I.rPrice>I.maxP+1e-9?`<p class="overcap-n">Priced at ${pct(I.rPrice)}, over your ${Math.round(I.maxP*100)}% limit: you don't take lines this expensive.</p>`:''}<p class="cap">Fair price ${pct(x.mp)} (${toAm(x.mp)}).${p8>0?` Scores 8 at ${pct(p8)} (${toAm(p8)}) or better.`:''}${x.push>.005?` Push ${pct(x.push)}.`:''}${x.ev>0&&I.bank>0?` Stake ${money(I.bank*x.kelly*I.kelly)}.`:''}</p><div class="slip-act">${btBtn('logRate','Log this line',desc)}</div></div>`;R.rate={x,desc,m,pk,line,side,yn,lo,hi}}
// Over, inside and under chances for a total (the model's view, before any price); the one being rated is highlighted
function rngChips(r,m,pk,line,lo,hi){if(m!=='tot'&&m!=='rng')return'';const pt=r.D.pt,P=f=>sumIf(pt,f),am=p=>p>.005&&p<.995?` <i>${toAm(p)}</i>`:'';
 const c=(t,p,on,cls='')=>`<div class="rc ${cls}${on?' on':''}"><small>${t}</small><strong>${pct(p)}${am(p)}</strong></div>`;
 if(m==='rng')return`<div class="rchips">${c(`Over ${lo}`,P(t=>t>lo),false)}${c('Inside',P(t=>t>lo&&t<hi),true,'mid')}${c(`Under ${hi}`,P(t=>t<hi),false)}</div><div class="rbar"><i style="width:${(P(t=>t<=lo)*100).toFixed(2)}%"></i><b style="width:${(P(t=>t>lo&&t<hi)*100).toFixed(2)}%"></b><i style="flex:1"></i></div>`;
 if(!isFinite(line))return'';const ps=P(t=>t===line);
 return`<div class="rchips two">${c(`Over ${line}`,P(t=>t>line),pk!=='u')}${c(`Under ${line}`,P(t=>t<line),pk==='u')}${ps>.005?c('Push',ps,false):''}</div>`}
function ticks(lo,hi,W){const span=hi-lo,want=W<520?4:8,raw=span/want,s=[1,2,5,10,20,25,50].find(x=>x>=raw)||100;const t=[];for(let v=Math.ceil(lo/s)*s;v<=hi;v+=s)t.push(v);return t}
function bars(svg,map,line,kind,pre){const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;const{N}=R;
 const ks=[...map.keys()],mx=Math.max(...map.values());let lo=Math.min(...ks.filter(k=>map.get(k)>=mx*.01)),hi=Math.max(...ks.filter(k=>map.get(k)>=mx*.01));
 for(const v of[line,pre])if(isFinite(v)){const L=kind==='m'?-v:v;lo=Math.min(lo,Math.floor(L)-1);hi=Math.max(hi,Math.ceil(L)+1)}if(kind==='m'){lo=Math.min(lo,-1);hi=Math.max(hi,1)}
 const m={l:6,r:6,t:20,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b,n=hi-lo+1,bw=iw/n,x=v=>m.l+(v-lo+.5)*bw,y=p=>m.t+ih-p/mx*ih;
 let s='';for(let v=lo;v<=hi;v++){const p=map.get(v)||0;if(!p)continue;let c,o=.9;
  if(kind==='m')c=isFinite(line)?(v+line>0?'var(--home)':v+line<0?'var(--away)':'var(--mute)'):(v>0?'var(--home)':v<0?'var(--away)':'var(--mute)');
  else{c=isFinite(line)?(v>line?'var(--ink)':v<line?'var(--mute)':'var(--mark)'):'var(--ink)';if(isFinite(line)&&v<line)o=.45}
  s+=`<rect data-v="${v}" x="${(x(v)-bw/2+Math.min(1,bw*.1)).toFixed(1)}" y="${y(p).toFixed(1)}" width="${Math.max(1,bw-Math.min(2,bw*.2)).toFixed(1)}" height="${(m.t+ih-y(p)).toFixed(1)}" fill="${c}" opacity="${o}"/>`}
 s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--ink)"/>`;
 s+=ticks(lo,hi,W).map(v=>`<text x="${x(v)}" y="${H-6}" text-anchor="middle">${kind==='m'?(v>0?'+':'')+v:v}</text>`).join('');
 if(isFinite(line)){const lx=kind==='m'?x(-line):m.l+(line-lo+.5)*bw;s+=`<line x1="${lx}" x2="${lx}" y1="${m.t-4}" y2="${m.t+ih}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${lx+(lx>W*.6?-4:4)}" y="${m.t-6}" text-anchor="${lx>W*.6?'end':'start'}" style="fill:var(--ink)">${kind==='m'?esc(N.h)+' '+sgn(line):'Total '+line}</text>`}
 if(isFinite(pre)){const px=kind==='m'?x(-pre):m.l+(pre-lo+.5)*bw,lx2=isFinite(line)?(kind==='m'?x(-line):m.l+(line-lo+.5)*bw):NaN,right=Math.abs(px-lx2)<2?px>W*.6:isFinite(lx2)?px<lx2:px>W*.6;s+=`<line x1="${px}" x2="${px}" y1="${m.t+10}" y2="${m.t+ih}" stroke="var(--cPre)" stroke-width="2" stroke-dasharray="1 3" stroke-linecap="round"/><text x="${px+(right?-4:4)}" y="${m.t+10}" text-anchor="${right?'end':'start'}" style="fill:var(--cPre)">Pregame ${kind==='m'?esc(N.h)+' '+sgn(+pre.toFixed(1)):+pre.toFixed(1)}</text>`}
 svg.innerHTML=s;svg._g={lo,hi,ml:m.l,mt:m.t,ih,bw,kind,map};if(svg._rg)rgShow(svg);else if(svg._hv!=null)hvShow(svg,svg._hv)}
