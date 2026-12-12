// Sports Algo lab, part 8: Game by period. The followed game's score in every quarter/half/period/inning, each
// team's record going into the game, who scored in each period, and the pregame spread and total checked after
// every period (covering? over?). Reads the same ESPN summary as Player Stats (LF.raw); js/core/periods.js parses it.
const QPV={rec:new Map(),min:false};
// the record going into this game, from the team's schedule: games finished before it (W-L, hockey W-L-OT)
function qpRec(sp,tid,gid,t){const k=sp+':'+tid+':'+gid;if(QPV.rec.has(k))return QPV.rec.get(k);QPV.rec.set(k,null);
 GL.teamSchedule(sp,tid).then(v=>{const g=(v&&v.games)||[],t0=Date.parse(t)||Date.now(),prev=g.filter(x=>x.done&&String(x.id)!==String(gid)&&Date.parse(x.t)<t0);
  const w=prev.filter(x=>x.res==='W').length,l=prev.filter(x=>x.res==='L'&&!(sp==='nhl'&&x.ot)).length,o=sp==='nhl'?prev.filter(x=>x.res==='L'&&x.ot).length:prev.filter(x=>x.res==='T').length;
  QPV.rec.set(k,`${w}-${l}${o||sp==='nhl'?'-'+o:''}`);qpRender()}).catch(()=>QPV.rec.set(k,''));return null}
function qpLine(q,o,final){const T=q.teams,parts=[];
 if(o.spread!=null){const fav=T[o.fav].abbr,dog=T[o.fav==='h'?'a':'h'].abbr,lead=o.lead,c=o.cover;
  const state=lead>0?`${fav} leads by ${lead}`:lead<0?`${dog} leads by ${-lead}`:'Tied';
  const verdict=c>0?`${fav} ${final?'covered':'covering'} by ${Math.abs(c)}`:c<0?`${dog} +${o.spread} ${final?'covered':'covering'} by ${Math.abs(c)}`:'Push';
  parts.push(`<p class="qp-ln"><b>Spread ${esc(fav)} −${o.spread}</b><span>${esc(state)}</span><em class="${c>0?'qp-'+o.fav:c<0?'qp-'+(o.fav==='h'?'a':'h'):''}">→ ${esc(verdict)}</em></p>`)}
 if(o.total!=null){const s=o.sum,n=o.need;const verdict=final?(o.ou==='push'?'Push':`${o.ou==='over'?'Over':'Under'} by ${Math.abs(n)}`):(n>0?`${n} more for the over`:`Over already, by ${-n}`);
  parts.push(`<p class="qp-ln"><b>Total ${o.total}</b><span>${s} points${final?'':' so far'}</span><em class="${final?(o.ou==='over'?'qp-ov':o.ou==='under'?'qp-un':''):n<=0?'qp-ov':''}">→ ${esc(verdict)}</em></p>`)}
 return parts.join('')}
function qpRender(){const body=$('qpBody');if(!body)return;const here=LF.id&&LF.sp===st.sport&&LF.sp!=='mma',J=here&&LF.raw;
 const q=J?QP.parse(J,LF.sp):null;$('qpSrc').textContent='';
 if(!q||!q.n){body.innerHTML=`<p class="cap">${!here?'No game loaded. Load a game to see it period by period.':LF.st==='pre'||LF.st==='wait'||(q&&q.state==='pre')?'The game hasn’t started yet.':'No scores yet.'}</p>`;
  if(q&&q.line){const o=QP.check(q,0,0);body.innerHTML+=`<div class="qp-lines">${q.line.spread!=null?`<p class="qp-ln"><b>Spread ${esc(q.teams[o.fav].abbr)} −${o.spread}</b></p>`:''}${q.line.total!=null?`<p class="qp-ln"><b>Total ${q.line.total}</b></p>`:''}</div>`}return}
 const T=q.teams,tr=QP.track(q),last=tr[tr.length-1],final=q.done||LF.st==='final',g=(LF.game||{}),t0=g.t||(J.header&&J.header.competitions&&J.header.competitions[0]&&J.header.competitions[0].date);
 $('qpSrc').textContent=['ESPN'+(final?' · final':LF.last?' · updated '+lfAgo():''),q.line&&q.line.by?`line: ${q.line.by}`:''].filter(Boolean).join(' · ');
 const rec=k=>{const r=qpRec(LF.sp,T[k].id,LF.id,t0);return r==null?'…':r||T[k].rec};
 const th=q.per.map(p=>`<th scope="col">${esc(p)}</th>`).join('');
 const trow=k=>`<tr class="qp-${k}"><th scope="row"><span class="qp-tm">${T[k].logo?`<img src="${esc(T[k].logo)}" alt="" width="20" height="20" loading="lazy" onerror="this.remove()">`:''}<b>${esc(T[k].abbr||T[k].name)}</b><small title="Record going into this game">${esc(rec(k))}</small></span></th>${T[k].ls.map(v=>`<td>${v}</td>`).join('')}<td class="qp-t">${T[k].tot}</td></tr>`;
 const lead=x=>x.h===x.a?'Tied':`${esc(T[x.h>x.a?'h':'a'].abbr)} +${Math.abs(x.h-x.a)}`;
 const ats=x=>x.spread==null?'':x.cover===0?'<span>push</span>':`<span class="qp-${x.cover>0?x.fav:x.fav==='h'?'a':'h'}">${esc(T[x.cover>0?x.fav:x.fav==='h'?'a':'h'].abbr)} ${sgn(Math.abs(x.cover))}</span>`;
 const ou=x=>x.total==null?'':`<span class="${x.sum>x.total?'qp-ov':''}">${x.sum>x.total?'o':'u'} ${Math.abs(x.need)}</span>`;
 const extra=[['After each',x=>lead(x),'Margin after each period'],q.line&&q.line.spread!=null?['vs spread',ats,'Who covers the pregame spread at this point, and by how much']:null,['Total',x=>x.a+x.h,'Combined points so far'],q.line&&q.line.total!=null?['vs total',ou,'Under (u) or over (o) the pregame total, and by how much']:null].filter(Boolean);
 let h=`<div class="qp-lines">${qpLine(q,last,final)}</div>
  <div class="qp-wrap"><table class="qp-t"><thead><tr><th scope="col">Team</th>${th}<th scope="col">${q.fam==='mlb'?'R':'T'}</th></tr></thead><tbody>${trow('a')}${trow('h')}</tbody>
  <tbody class="qp-x">${extra.map(([l,f,tip])=>`<tr><th scope="row" title="${esc(tip)}">${esc(l)}</th>${tr.map(x=>`<td>${f(x)}</td>`).join('')}<td class="qp-t">${f(last)}</td></tr>`).join('')}</tbody></table></div>`;
 if(q.fam==='bb'||q.fam==='hk'){const side=k=>{const L=q.players[k];if(!L.length)return '';return `<div class="qp-p"><h4>${esc(T[k].name||T[k].abbr)} <small>${q.unit==='G'?'goals':'points'} by ${q.fam==='hk'?'period':'quarter'}</small></h4><div class="qp-wrap"><table class="qp-t qp-pt"><thead><tr><th scope="col">Player</th>${th}<th scope="col">T</th></tr></thead><tbody>${L.map(p=>`<tr><th scope="row" title="${esc(p.name)}">${esc(p.short||p.name)}</th>${p.per.map(v=>`<td class="${v?'':'qp-0'}">${v||'·'}</td>`).join('')}<td class="qp-t">${p.tot}</td></tr>`).join('')}</tbody></table></div></div>`};
  h+=`<div class="qp-ps">${side('a')}${side('h')}</div>`}
 else if(q.plays.length){h+=`<div class="qp-sc"><h4>Scoring plays</h4>${q.per.map((p,i)=>{const L=q.plays.filter(x=>x.i===i);return L.length?`<div class="qp-sg"><b>${esc(p)}</b><ul>${L.map(x=>`<li class="qp-${x.side||''}"><span class="qp-c">${esc(x.clock)}</span><b>${esc(x.side?T[x.side].abbr:'')}</b>${x.type?`<em>${esc(x.type)}</em>`:''}<span class="qp-tx">${esc(x.text)}</span><span class="qp-s">${x.a}-${x.h}</span></li>`).join('')}</ul></div>`:''}).join('')}</div>`}
 body.innerHTML=h}
$('qpMin').addEventListener('click',()=>{QPV.min=!QPV.min;$('qpBody').hidden=QPV.min;$('qpMin').textContent=QPV.min?'Show':'Minimize';$('qpMin').setAttribute('aria-expanded',!QPV.min);$('qpBand').classList.toggle('min',QPV.min)});
qpRender();
