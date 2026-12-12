// Sports Algo lab, part 3 of 7: Chart hover and range picking, MMA panels, score map notes.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// ---------- hover a margin or total chart: a line at that number and the model's chances either side ----------
// Totals snap to half points only (223.5), so there is never a push. Margins snap to whole and half points; on a whole number the rest is a push.
// On the margin chart a number is the home team's spread the other way round (margin 4.5 = home −4.5).
function hvProbs(map,s){let t=0,up=0,eq=0;for(const[v,p]of map){t+=p;if(v>s+1e-9)up+=p;else if(Math.abs(v-s)<1e-9)eq+=p}return t>0?{up:up/t,eq:eq/t,dn:Math.max(0,1-(up+eq)/t)}:null}
function hvShow(svg,s){const g=svg._g;if(!g||!R)return;const{N}=R,P=hvProbs(g.map,s);if(!P)return;const x=g.ml+(s-g.lo+.5)*g.bw;
 let l=svg.querySelector('.hv-l');if(!l){l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('class','hv-l');svg.appendChild(l)}
 l.setAttribute('x1',x);l.setAttribute('x2',x);l.setAttribute('y1',g.mt-4);l.setAttribute('y2',g.mt+g.ih);
 const tip=hvTip(svg);
 const am=p=>p>1/11&&p<10/11?` <i>${toAm(p)}</i>`:'',push=P.eq>.0005?`<span>Push ${pct(P.eq)}</span>`:'';
 tip.innerHTML=g.kind==='t'?`<b>Total ${s}</b><span>Over ${pct(P.up)}${am(P.up)}</span><span>Under ${pct(P.dn)}${am(P.dn)}</span>${push}`
  :s===0?`<b>Who wins</b><span>${esc(N.h)} ${pct(P.up)}${am(P.up)}</span><span>${esc(N.a)} ${pct(P.dn)}${am(P.dn)}</span>${P.eq>.0005?`<span>Tie ${pct(P.eq)}</span>`:''}`
  :`<b>${esc(N.h)} ${sgn(-s)}</b><span>${esc(N.h)} ${sgn(-s)} covers ${pct(P.up)}${am(P.up)}</span><span>${esc(N.a)} ${sgn(s)} covers ${pct(P.dn)}${am(P.dn)}</span>${push}`;
 tip.innerHTML+='<small>Drag across the chart for a range</small>';tip.classList.remove('rg');hvPlace(svg,tip,x+12,x-12)}
function hvTip(svg){const fig=svg.parentElement;let tip=fig.querySelector('.hv-tip');if(!tip){tip=document.createElement('div');tip.className='hv-tip';tip.setAttribute('role','status');fig.appendChild(tip)}return tip}
function hvPlace(svg,tip,right,left){const g=svg._g,w=svg.parentElement.clientWidth;tip.hidden=false;const tw=tip.offsetWidth,l=right+tw>w?left-tw:right;tip.style.left=Math.max(4,Math.min(w-tw-4,l))+'px';tip.style.top=(g.mt+6)+'px'}
function hvHide(svg){svg._hv=null;const l=svg.querySelector('.hv-l');if(l)l.remove();if(svg._rg)return;const t=svg.parentElement.querySelector('.hv-tip');if(t)t.hidden=true}
// Drag across a chart to pick a range. Its edges sit on half points, so every outcome is either in or out (no pushes).
// The range stays until a click without dragging, a new drag, or Escape.
function rgProb(map,a,b){let t=0,in_=0;for(const[v,p]of map){t+=p;if(v>a&&v<b)in_+=p}return t>0?in_/t:NaN}
function rgLabel(kind,a,b){const lo=a+.5,hi=b-.5,{N}=R;
 if(kind==='t')return lo===hi?`Total exactly ${lo}`:`Total ${lo} to ${hi}`;
 const by=(t,x,y)=>x===y?`${esc(t)} by exactly ${x}`:`${esc(t)} by ${x} to ${y}`;
 if(lo>=1)return by(N.h,lo,hi);if(hi<=-1)return by(N.a,-hi,-lo);if(lo===0&&hi===0)return 'Tie';
 if(lo===0)return `${esc(N.h)} by up to ${hi}, or a tie`;if(hi===0)return `${esc(N.a)} by up to ${-lo}, or a tie`;
 return `${esc(N.a)} by up to ${-lo} through ${esc(N.h)} by up to ${hi}`}
function rgShow(svg){const g=svg._g,rg=svg._rg;if(!g||!rg||!R)return;const X=e=>g.ml+(e-g.lo+.5)*g.bw,x1=X(rg.a),x2=X(rg.b),NS='http://www.w3.org/2000/svg';
 const l=svg.querySelector('.hv-l');if(l)l.remove();
 let band=svg.querySelector('.hv-r');if(!band){band=document.createElementNS(NS,'rect');band.setAttribute('class','hv-r');svg.insertBefore(band,svg.firstChild)}
 band.setAttribute('x',x1);band.setAttribute('width',Math.max(1,x2-x1));band.setAttribute('y',g.mt-4);band.setAttribute('height',g.ih+4);
 for(const[k,x]of[['a',x1],['b',x2]]){let e=svg.querySelector('.hv-re.'+k);if(!e){e=document.createElementNS(NS,'line');e.setAttribute('class','hv-re '+k);svg.appendChild(e)}e.setAttribute('x1',x);e.setAttribute('x2',x);e.setAttribute('y1',g.mt-4);e.setAttribute('y2',g.mt+g.ih)}
 svg.querySelectorAll('rect[data-v]').forEach(r=>{const v=+r.dataset.v;r.classList.toggle('hv-out',!(v>rg.a&&v<rg.b))});svg.classList.add('ranging');
 const p=rgProb(g.map,rg.a,rg.b),am=q=>q>1/11&&q<10/11?` <i>${toAm(q)}</i>`:'',tip=hvTip(svg);
 tip.innerHTML=`<b>${rgLabel(g.kind,rg.a,rg.b)}</b><span class="hv-yes">Yes, inside ${pct(p)}${am(p)}</span><span class="hv-no">No, outside ${pct(1-p)}${am(1-p)}</span><small>${rg.drag?'Release to keep it':'Click the chart to clear'}</small>`;
 tip.classList.add('rg');hvPlace(svg,tip,x2+10,x1-10)}
function rgClear(svg){svg._rg=null;svg.classList.remove('ranging');svg.querySelectorAll('.hv-r,.hv-re').forEach(e=>e.remove());svg.querySelectorAll('.hv-out').forEach(r=>r.classList.remove('hv-out'));const t=svg.parentElement.querySelector('.hv-tip');if(t)t.hidden=true}
for(const id of['mChart','tChart']){const svg=$(id);let D=null;
 const val=e=>{const g=svg._g,r=svg.getBoundingClientRect();return Math.max(g.lo-.5,Math.min(g.hi+.5,g.lo-.5+(e.clientX-r.left-g.ml)/g.bw))};
 const edge=c=>{const g=svg._g;return Math.max(g.lo-.5,Math.min(g.hi+.5,Math.round(c-.5)+.5))};
 const hover=e=>{const g=svg._g,c=val(e),s=g.kind==='t'?Math.min(g.hi+.5,Math.round(c-.5)+.5):Math.round(c*2)/2;svg._hv=s;hvShow(svg,s)};
 svg.addEventListener('pointerdown',e=>{if(!svg._g||e.button>0)return;D={x:e.clientX,e0:edge(val(e)),moved:false,had:!!svg._rg};try{svg.setPointerCapture(e.pointerId)}catch(_){}});
 svg.addEventListener('pointermove',e=>{if(!svg._g)return;
  if(D){if(!D.moved&&Math.abs(e.clientX-D.x)<5)return;D.moved=true;const c=val(e);let e1=edge(c);
   // always cover at least one outcome: an edge on the start point steps toward the pointer
   if(e1===D.e0)e1=D.e0+(c>=D.e0?1:-1);svg._hv=null;svg._rg={a:Math.min(D.e0,e1),b:Math.max(D.e0,e1),drag:true};rgShow(svg);return}
  if(!svg._rg)hover(e)});
 const end=e=>{if(!D)return;const d=D;D=null;try{svg.releasePointerCapture(e.pointerId)}catch(_){}
  if(e.type==='pointercancel'){if(svg._rg&&svg._rg.drag)rgClear(svg);return}
  if(d.moved){svg._rg.drag=false;rgShow(svg)}else if(d.had){rgClear(svg);hover(e)}else hover(e)};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('pointerleave',()=>{if(!D)hvHide(svg)})}
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const id of['mChart','tChart'])if($(id)._rg)rgClear($(id))});
let MAPG=null;
function drawMap(){const svg=$('map'),W=svg.clientWidth,H=svg.clientHeight;if(!W||!H||!R)return;const{I,N,r}=R,D=r.D;
 const vis=D.cells.filter(c=>c[2]>=D.max*.006);let h0=Math.min(...vis.map(c=>c[0]))-1,h1=Math.max(...vis.map(c=>c[0]))+1,a0=Math.min(...vis.map(c=>c[1]))-1,a1=Math.max(...vis.map(c=>c[1]))+1;
 if(R.hyp){const[hb,ab]=R.hyp.best;h0=Math.min(h0,hb-1);h1=Math.max(h1,hb+1);a0=Math.min(a0,ab-1);a1=Math.max(a1,ab+1)}
 const m={l:36,r:8,t:6,b:34},iw=W-m.l-m.r,ih=H-m.t-m.b,cw=iw/(h1-h0+1),ch=ih/(a1-a0+1);
 const X=h=>m.l+(h-h0)*cw,Y=a=>m.t+ih-(a-a0+1)*ch,XC=h=>X(h)+cw/2,YC=a=>Y(a)+ch/2;
 let s=`<defs><clipPath id="clp"><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/></clipPath></defs><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="var(--panel)"/>`;
 for(const[h,a,p]of D.cells){if(h<h0||h>h1||a<a0||a>a1)continue;const o=Math.sqrt(p/D.max);if(o<.04)continue;s+=`<rect x="${X(h).toFixed(1)}" y="${Y(a).toFixed(1)}" width="${(cw+.4).toFixed(1)}" height="${(ch+.4).toFixed(1)}" fill="${h>a?'var(--home)':h<a?'var(--away)':'var(--mute)'}" fill-opacity="${o.toFixed(2)}"/>`}
 const ln=(x1,y1,x2,y2,d,w=2,op=1)=>`<line x1="${XC(x1)}" y1="${YC(y1)}" x2="${XC(x2)}" y2="${YC(y2)}" stroke="var(--ink)" stroke-width="${w}" opacity="${op}" stroke-dasharray="${d}" clip-path="url(#clp)"/>`;
 s+=ln(h0-50,h0-50,h1+50,h1+50,'1 0',1,.35);
 if(isFinite(I.spLine))s+=ln(h0-50,h0-50+I.spLine,h1+50,h1+50+I.spLine,'7 5');
 if(isFinite(I.totLine))s+=ln(h0-50,I.totLine-h0+50,h1+50,I.totLine-h1-50,'2 4');
 const hit=(x1,y1,x2,y2,k)=>`<line class="mhit" data-k="${k}" x1="${XC(x1)}" y1="${YC(y1)}" x2="${XC(x2)}" y2="${YC(y2)}" stroke="transparent" stroke-width="16" pointer-events="stroke" clip-path="url(#clp)"/>`;
 s+=hit(h0-50,h0-50,h1+50,h1+50,'tie');
 if(isFinite(I.spLine))s+=hit(h0-50,h0-50+I.spLine,h1+50,h1+50+I.spLine,'spread');
 if(isFinite(I.totLine))s+=hit(h0-50,I.totLine-h0+50,h1+50,I.totLine-h1-50,'total');
 MAPG={h0,h1,a0,a1,cw,ch,m,ih,iw,cells:new Map(D.cells.map(c=>[c[0]+','+c[1],c[2]]))};
 const b=D.best,rr=Math.max(7,Math.min(cw,ch)*1.2);
 if(R.hyp){const[hb,ab]=R.hyp.best;s+=`<circle cx="${XC(hb)}" cy="${YC(ab)}" r="${rr}" fill="none" stroke="#9aa3af" stroke-width="3"/><circle cx="${XC(hb)}" cy="${YC(ab)}" r="${rr+2}" fill="none" stroke="var(--bg)" stroke-width="1"/><circle class="mhit" data-k="hring" cx="${XC(hb)}" cy="${YC(ab)}" r="${rr+6}" fill="transparent" pointer-events="all"/>`}s+=`<circle cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr}" fill="none" stroke="var(--mark)" stroke-width="3"/><circle cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr+2}" fill="none" stroke="var(--ink)" stroke-width="1"/><circle class="mhit" data-k="ring" cx="${XC(b[0])}" cy="${YC(b[1])}" r="${rr+6}" fill="transparent" pointer-events="all"/>`;
 s+=ticks(h0,h1,W).map(v=>`<text x="${XC(v)}" y="${H-18}" text-anchor="middle">${v}</text>`).join('')+`<text x="${W-m.r}" y="${H-2}" text-anchor="end">${esc(N.h)} final →</text>`;
 s+=ticks(a0,a1,H*1.3).map(v=>`<text x="${m.l-5}" y="${YC(v)+4}" text-anchor="end">${v}</text>`).join('')+`<text x="${m.l+6}" y="${m.t+15}">↑ ${esc(N.a)} final</text>`;
 svg.innerHTML=s}
function drawAll(){if(!R)return;const{I,N,r,P}=R;drawMap();bars($('mChart'),r.D.pm,I.spLine,'m',r.src.startsWith('live')||r.src==='none'?NaN:-r.mu0);bars($('tChart'),r.D.pt,I.totLine,'t',r.tsrc!=='pregame'?NaN:isHK()?I.preTot:r.T0);
 const cov=P.sides.find(s=>s.key==='spH'),ov=P.sides.find(s=>s.key==='ov');
 $('mT').textContent=`Final Margin: ${side(r.meanM,N)}, SD ${r.sM.toFixed(1)}`;
 $('mL').textContent=cov?`${N.h} ${sgn(I.spLine)} covers ${pct(cov.w)} · ${N.a} ${sgn(-I.spLine)} ${pct(1-cov.w-cov.push)}${cov.push>.005?` · push ${pct(cov.push)}`:''}`:`Blue: ${N.h} wins · red: ${N.a} wins`;
 $('tT').textContent=`Final Total: ${r.meanT.toFixed(1)}, SD ${r.sT.toFixed(1)}`;
 $('tL').textContent=ov?`Over ${I.totLine} ${pct(ov.w)} · under ${pct(1-ov.w-ov.push)}${ov.push>.005?` · push ${pct(ov.push)}`:''}`:'Enter a live total to split over and under'}



// ---------- MMA panels: headline numbers, who wins and how, when it ends ----------
function mmaStats(){const{N,r,P}=R,sh=x=>x.length>14?x.split(' ').slice(-1)[0]:x;
 $('stats').innerHTML=`<div class="stat"><small>${esc(N.h)} wins</small><strong>${pct(r.wH)}</strong><div class="wp"><i style="width:${(r.wH*100).toFixed(1)}%"></i></div></div>
 <div class="stat"><small>Ends in a finish</small><strong>${r.tRem<=0?'—':pct(r.pFin)}</strong></div>
 <div class="stat"><small>Goes the distance</small><strong>${r.tRem<=0?'—':pct(r.pDec)}</strong></div>
 <div class="stat"><small>Fair rounds line</small><strong>${r.tRem<=0?'—':P.fairT}</strong></div>`}
function mmaBoard(){const N=names(),per=+$('period').value,R_=mmaR(),pre=per===0,over=per>R_||(LF.st==='final'&&LF.id&&LF.sp===st.sport),clk=$('clock').value.trim()||'5:00';
 const lab=pre?'Before the fight':over?'Final':`Round ${per} of ${R_}`,card=!pre&&(+$('as').value||+$('hs').value)?`<span class="sb-dd"><b>Your card</b><small>${esc(N.a)} ${+$('as').value||0} · ${esc(N.h)} ${+$('hs').value||0}</small></span>`:'';
 const G=typeof LF!=='undefined'&&LF.id&&LF.sp===st.sport&&LF.game,rec=k=>G&&G[k]&&G[k].rec?`<small class="sb-rec" title="Record">${esc(G[k].rec)}</small>`:'';
 const f=(k,n)=>`<span class="sb-team">${k==='a'?'<i style="background:var(--away)"></i>':''}<span class="sb-nm"><span title="${esc(n)}">${esc(n)}</span>${rec(k)}</span>${k==='h'?'<i style="background:var(--home)"></i>':''}</span>`;
 $('sb').innerHTML=`${f('a',N.a)}<b class="sb-pts">vs</b><span class="sb-mid"><b>${esc(lab)}</b>${pre||over?'':`<span>${esc(clk)} left</span>`}</span><b class="sb-pts"></b>${f('h',N.h)}${card}`}
function mmaDraw(){if(!R||!R.r.mma)return;const{N,r,I}=R,ns='http://www.w3.org/2000/svg';
 // who wins and how: four bars (each fighter by finish, each on the cards)
 {const svg=$('mwChart'),W=svg.clientWidth,H=svg.clientHeight;if(W&&H){const dec=r.pDec,B=[[N.h,'finish',r.fH,'var(--home)',1],[N.h,'decision',dec*r.decH,'var(--home)',.55],[N.a,'decision',dec*(1-r.decH),'var(--away)',.55],[N.a,'finish',r.fA,'var(--away)',1]];
  const m={l:8,r:8,t:18,b:40},iw=W-m.l-m.r,ih=H-m.t-m.b,bw=iw/4,mx=Math.max(.05,...B.map(b=>b[2]));let h='';
  B.forEach(([n,how,p,c,o],i)=>{const bh=p/mx*ih,x=m.l+i*bw+bw*.14,w=bw*.72,y=m.t+ih-bh;h+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,bh).toFixed(1)}" rx="4" fill="${c}" opacity="${o}"/><text class="v" x="${(x+w/2).toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle">${pct(p)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-18}" text-anchor="middle">${esc(n.length>16?n.split(' ').slice(-1)[0]:n)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-4}" text-anchor="middle">${how==='finish'?'by finish':'on the cards'}</text>`});
  svg.innerHTML=h+`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--line)"/>`}}
 $('mwT').textContent=r.tRem<=0?'Who Wins':`Who Wins and How: ${r.wH>=.5?N.h:N.a} ${pct(Math.max(r.wH,1-r.wH))}`;
 $('mwL').textContent=r.tRem<=0?'The fight is over.':`${pct(r.pFin)} it ends in a finish, ${pct(r.pDec)} it goes the distance${r.src==='none'?' · enter a moneyline to set who’s favored':` · favorite from the ${r.src}`}${r.bh||r.ba?` · your card ${N.h} ${r.bh}, ${N.a} ${r.ba}`:''}`;
 $('mwKey').innerHTML=`<span><i style="background:var(--home)"></i>${esc(N.h)} (red corner)</span><span><i style="background:var(--away)"></i>${esc(N.a)} (blue corner)</span><span><i style="background:var(--mute);opacity:.55"></i>lighter: on the cards</span>`;
 // when it ends: the chance of a finish in each round left (split by fighter), then a decision
 {const svg=$('meChart'),W=svg.clientWidth,H=svg.clientHeight;if(W&&H){const cols=[...r.fin.map((x,i)=>({lab:`R${i+1}`,h:x.h,a:x.a,on:i+1>=Math.max(1,Math.ceil(r.e+1e-9))})).filter(c=>c.on),{lab:'Decision',h:r.pDec*r.decH,a:r.pDec*(1-r.decH),dec:true}];
  const m={l:8,r:8,t:18,b:22},iw=W-m.l-m.r,ih=H-m.t-m.b,bw=iw/cols.length,mx=Math.max(.05,...cols.map(c=>c.h+c.a));let h='';
  const L=I.totLine,ov=isFinite(L)?sumIf(r.D.pt,t=>t>L):NaN;
  cols.forEach((c,i)=>{const x=m.l+i*bw+bw*.18,w=bw*.64,yh=c.h/mx*ih,ya=c.a/mx*ih,base=m.t+ih,o=c.dec?.55:1;
   h+=`<rect x="${x.toFixed(1)}" y="${(base-yh).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,yh-1).toFixed(1)}" fill="var(--home)" opacity="${o}"/><rect x="${x.toFixed(1)}" y="${(base-yh-ya).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,ya-1).toFixed(1)}" rx="3" fill="var(--away)" opacity="${o}"/>`;
   h+=`<text class="v" x="${(x+w/2).toFixed(1)}" y="${(base-yh-ya-5).toFixed(1)}" text-anchor="middle">${pct(c.h+c.a)}</text><text x="${(x+w/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${c.lab}</text>`});
  // the rounds line: X.5 rounds is halfway through round X+1
  if(isFinite(L)&&L>r.e&&L<r.R){const ci=cols.findIndex(c=>c.lab===`R${Math.floor(L)+1}`);if(ci>=0){const lx=m.l+ci*bw+bw*.18+bw*.64*(L-Math.floor(L));h+=`<line x1="${lx}" x2="${lx}" y1="${m.t-6}" y2="${m.t+ih}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${lx+4}" y="${m.t-6}" style="fill:var(--ink)">${L} rounds</text>`}}
  svg.innerHTML=h+`<line x1="${m.l}" x2="${W-m.r}" y1="${m.t+ih}" y2="${m.t+ih}" stroke="var(--line)"/>`;
  $('meT').textContent=r.tRem<=0?'When It Ends':`When It Ends: fair line ${R.P.fairT} rounds`;
  $('meL').textContent=r.tRem<=0?'':isFinite(L)?`Over ${L} rounds ${pct(ov)} · under ${pct(1-ov)} · go the distance ${pct(r.pDec)}`:`Go the distance ${pct(r.pDec)} · enter a rounds line to split over and under`}}}
// redraw when a chart's box changes size (window, layout, fonts), so labels sit inside it
if(window.ResizeObserver){let q=0;const ro=new ResizeObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(isMMA())mmaDraw()})});['mwChart','meChart'].forEach(i=>ro.observe($(i)))}else addEventListener('resize',()=>{if(isMMA())mmaDraw()});
$('rounds').addEventListener('change',()=>{periods();update()});

// Score map explanations on hover
function mapTipHTML(k,h,a){const{I,N,r,P}=R,mk=P.mk,b=r.D.best,sp=I.spLine,t=I.totLine;
 const side=k2=>P.sides.find(x=>x.key===k2),B=x=>`<b>${x}</b>`,n=x=>esc(x);
 if(k==='spread'){const H=side('spH'),A=side('spA');if(!H)return'';const hw=H.w,aw=A.w,pu=H.push;
  const mH=mk.sp?mk.sp.fa:NaN,e=H.mp-mH;
  return `<b>Dashed line: the spread</b><br>${n(N.h)} ${sgn(sp)} / ${n(N.a)} ${sgn(-sp)}.<br>Finals above the line: ${B(n(N.a)+' covers '+pct(aw))}. Below: ${B(n(N.h)+' covers '+pct(hw))}.${pu>.005?` On the line: push ${pct(pu)}.`:''}`+
   (isFinite(mH)?`<br>Market gives ${n(N.h)} ${pct(mH)}${Math.abs(e)>=.01?`, so the model sees ${B(pp(Math.abs(e))+' pts on '+n(e>0?N.h:N.a))}`:', in line with the model'}.`:'')}
 if(k==='total'){const O=side('ov');if(!O)return'';const mO=mk.tp?mk.tp.fa:NaN,e=O.mp-mO;
  return `<b>Dotted line: the total, ${t}</b><br>Finals up and right of it go ${B('Over '+pct(O.w))}; down and left go ${B('Under '+pct(1-O.w-O.push))}.${O.push>.005?` Exactly ${t}: push ${pct(O.push)}.`:''}`+
   (isFinite(mO)?`<br>Market Over ${pct(mO)}${Math.abs(e)>=.01?`, so the model sees ${B(pp(Math.abs(e))+' pts on the '+(e>0?'Over':'Under'))}`:', in line with the model'}.`:'')}
 if(k==='tie'){const p0=r.D.pm.get(0)||0;
  return `<b>Thin line: tied scores</b><br>Above it ${B(n(N.a)+' wins')}, below it ${B(n(N.h)+' wins')} (${n(N.h)} ${pct(P.wH)} overall).<br>Ending on the line means ${B('overtime: '+pct(p0))}.`}
 if(k==='hring'&&R.hyp){const y=R.hyp;return `<b>Grey ring: hypothetical most likely final</b><br>If ${n(y.T)} scores ${y.pts} (${n(N.h)} ${y.nh}, ${n(N.a)} ${y.na}), the most likely final becomes ${n(N.h)} ${y.best[0]}, ${n(N.a)} ${y.best[1]} (${pct(y.p)} exact).`}
 if(k==='ring'){const p=r.D.max;
  return `<b>Ring: the single most likely final</b><br>${n(N.h)} ${b[0]}, ${n(N.a)} ${b[1]}: ${B(pct(p))} for that exact score.<br>Any one exact score is unlikely; the shading shows the whole spread of outcomes. Average projection: ${Math.round((r.meanT+r.meanM)/2)}–${Math.round((r.meanT-r.meanM)/2)}.`}
 // a single cell
 const p=MAPG.cells.get(h+','+a)||0;if(p<1e-4)return'';const mg=h-a,parts=[];
 parts.push(mg>0?`${n(N.h)} wins`:mg<0?`${n(N.a)} wins`:'Overtime');
 if(isFinite(sp))parts.push(mg+sp>0?`${n(N.h)} ${sgn(sp)} covers`:mg+sp<0?`${n(N.a)} ${sgn(-sp)} covers`:'spread pushes');
 if(isFinite(t))parts.push(h+a>t?`Over ${t}`:h+a<t?`Under ${t}`:'total pushes');
 return `<b>${n(N.h)} ${h}, ${n(N.a)} ${a}</b> · ${pct(p)} chance<br>${parts.join(' · ')}`}
{const fig=$('mapFig'),svg=$('map');let tip=null;
 const hide=()=>{tip&&tip.classList.remove('show')};
 const show=e=>{if(!MAPG||!R)return;const q=fig.getBoundingClientRect(),x=e.clientX-q.left,y=e.clientY-q.top,G=MAPG;
  let html='';const k=e.target.closest?.('.mhit')?.dataset.k;
  if(k)html=mapTipHTML(k);
  else if(x>=G.m.l&&x<=G.m.l+G.iw&&y>=G.m.t&&y<=G.m.t+G.ih){const h=Math.floor((x-G.m.l)/G.cw)+G.h0,a=Math.floor((G.m.t+G.ih-y)/G.ch)+G.a0;html=mapTipHTML('cell',h,a)}
  if(!html){hide();return}
  if(!tip||!tip.isConnected){tip=document.createElement('div');tip.className='mtip';fig.appendChild(tip)}
  tip.innerHTML=html;void tip.offsetWidth;tip.classList.add('show');const w=tip.offsetWidth,hh=tip.offsetHeight;
  let L=x+14,T=y+14;if(L+w>q.width)L=x-w-14;if(T+hh>q.height)T=y-hh-14;tip.style.left=Math.max(0,L)+'px';tip.style.top=Math.max(0,T)+'px'};
 svg.addEventListener('mousemove',show);svg.addEventListener('click',show);svg.addEventListener('mouseleave',hide)}
const ro=new ResizeObserver(()=>drawAll());['mapFig','mChart','tChart'].forEach(k=>ro.observe($(k)));
const hro=new ResizeObserver(()=>document.documentElement.style.setProperty('--hh',$('top').getBoundingClientRect().height+'px'));hro.observe($('top'),{box:'border-box'});

let raf=0;const later=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update)};
$('inputs').addEventListener('input',later);$('inputs').addEventListener('change',later);
$('sports').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSport(b.dataset.s)});
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setFmt(b.dataset.f)});
