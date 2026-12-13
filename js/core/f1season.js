// Sports Algo: a Formula 1 season, round by round, from Jolpica (the open F1 results database, formerly Ergast).
// ESPN's F1 feed has each session's order but no grid, points or teams per race, so the F1 page (f1.html) builds
// everything here from Jolpica: the calendar, every race and sprint result, each driver's season, and the
// championship after every round. Used by js/pages/f1.js. F1S.build is pure (tested in test/f1season.test.js).
const F1S=(()=>{
const JOL='https://api.jolpi.ca/ergast/f1/';
const TZ='America/Los_Angeles';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ord=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const ptDate=t=>new Date(t).toLocaleDateString('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric'});
const ptTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
// team colors by Jolpica's constructor id (the page swaps in ESPN's when it has them)
const COL={mercedes:'27F4D2',ferrari:'E8002D',mclaren:'FF8000',red_bull:'3671C6',aston_martin:'229971',alpine:'0093CC',williams:'64C4FF',
 rb:'6692FF',alphatauri:'5E8FAA',haas:'B6BABD',sauber:'52E252',alfa:'C92D4B',audi:'F50537',cadillac:'C8A86B',racing_point:'F596C8',renault:'FFF500',toro_rosso:'469BFF'};
const colorOf=(id,name)=>'#'+(COL[id]||((h=>{for(const c of String(name||id))h=(h*31+c.charCodeAt(0))>>>0;return(h&0xffffff).toString(16).padStart(6,'0')})(7)));
const SES=[['FirstPractice','Practice 1'],['SprintQualifying','Sprint Qualifying'],['SprintShootout','Sprint Qualifying'],['SecondPractice','Practice 2'],['Sprint','Sprint'],['ThirdPractice','Practice 3'],['Qualifying','Qualifying']];
const when=x=>x&&x.date?x.date+'T'+(x.time||'12:00:00Z'):'';

// ---------- fetching (Jolpica pages at 100 rows) ----------
const getJ=async(u,signal)=>{const r=await fetch(u,{signal});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
async function pages(path,signal){const races=new Map();let off=0,total=1;
 while(off<total&&off<2000){const j=await getJ(`${JOL}${path}.json?limit=100&offset=${off}`,signal),M=j&&j.MRData||{};total=+M.total||0;
  for(const R of(M.RaceTable&&M.RaceTable.Races)||[]){const k=R.round,o=races.get(k);
   if(o){['Results','SprintResults'].forEach(f=>{if(R[f])o[f]=(o[f]||[]).concat(R[f])})}else races.set(k,R)}
  off+=100}
 return[...races.values()]}
// a season: kept for the visit (20 minutes), or for good once every round has a result
async function load(year,signal){const K='sa-f1s-'+year;
 try{const c=JSON.parse(localStorage.getItem(K)||sessionStorage.getItem(K)||'null');if(c&&(c.over||Date.now()-c.at<20*6e4))return build(c.sch,c.res,c.spr)}catch(e){}
 const[sj,res,spr]=await Promise.all([getJ(`${JOL}${year}.json`,signal),pages(year+'/results',signal),pages(year+'/sprint',signal).catch(()=>[])]);
 const sch=(sj&&sj.MRData&&sj.MRData.RaceTable&&sj.MRData.RaceTable.Races)||[];const S=build(sch,res,spr);
 const keep={at:Date.now(),over:S.over,sch,res,spr};try{(S.over?localStorage:sessionStorage).setItem(K,JSON.stringify(keep))}catch(e){}
 return S}

// ---------- the season, worked out ----------
// sch: Jolpica's schedule races; res: races with Results; spr: races with SprintResults.
function build(sch,res,spr,now=Date.now()){
 const byR=new Map((res||[]).map(R=>[String(R.round),R.Results||[]])),sByR=new Map((spr||[]).map(R=>[String(R.round),R.SprintResults||[]]));
 const D=new Map(),T=new Map();
 const row=x=>{const d=x.Driver||{},c=x.Constructor||{},id=d.driverId||norm(d.familyName);
  if(!D.has(id))D.set(id,{id,code:d.code||'',num:d.permanentNumber||x.number||'',given:d.givenName||'',fam:d.familyName||'',name:[d.givenName,d.familyName].filter(Boolean).join(' '),nat:d.nationality||'',team:'',teams:[]});
  if(c.constructorId&&!T.has(c.constructorId))T.set(c.constructorId,{id:c.constructorId,name:c.name||c.constructorId,color:colorOf(c.constructorId,c.name)});
  const dr=D.get(id);if(c.constructorId){dr.team=c.constructorId;if(!dr.teams.includes(c.constructorId))dr.teams.push(c.constructorId)}
  const pos=+x.position||null,txt=x.positionText||'';
  return{id,tid:c.constructorId||'',pos,txt,cls:/^\d+$/.test(txt),grid:+x.grid||0,pts:+x.points||0,status:x.status||'',laps:+x.laps||0,fl:!!(x.FastestLap&&x.FastestLap.rank==='1')}};
 const rounds=(sch||[]).map(R=>{const c=R.Circuit||{},L=c.Location||{},rs=byR.get(String(R.round)),ss=sByR.get(String(R.round));
  return{r:+R.round,name:R.raceName||'',circuit:c.circuitName||'',city:L.locality||'',country:L.country||'',t:when(R),sprint:!!(R.Sprint||ss),
   ses:SES.filter(([k])=>R[k]).map(([k,n])=>({name:n,t:when(R[k])})).concat([{name:'Race',t:when(R)}]).sort((a,b)=>a.t.localeCompare(b.t)),
   res:rs&&rs.length?rs.map(row):null,spr:ss&&ss.length?ss.map(row):null}}).sort((a,b)=>a.r-b.r);
 const done=rounds.filter(x=>x.res);
 // running totals after each completed round (race + sprint), and each place after each round
 const cum={d:{},t:{}},pos={d:{},t:{}},fin={};
 const add=(o,k,i,v)=>{(o[k]=o[k]||Array(done.length).fill(0))[i]+=v};
 D.forEach((x,id)=>{cum.d[id]=Array(done.length).fill(0);fin[id]=[]});T.forEach((x,id)=>{cum.t[id]=Array(done.length).fill(0)});
 const stand=[];
 done.forEach((R,i)=>{if(i){for(const k in cum.d)cum.d[k][i]=cum.d[k][i-1];for(const k in cum.t)cum.t[k][i]=cum.t[k][i-1]}
  [...R.res,...(R.spr||[])].forEach(x=>{add(cum.d,x.id,i,x.pts);if(x.tid)add(cum.t,x.tid,i,x.pts)});
  R.res.forEach(x=>{if(x.cls)fin[x.id].push(x.pos)});
  // ties go to the better finishes (most wins, then most 2nds, ...)
  const cb=id=>{const f=fin[id]||[],c=[];f.forEach(p=>{c[p]=(c[p]||0)+1});return c};
  const cmp=(a,b)=>{if(b.pts!==a.pts)return b.pts-a.pts;const A=cb(a.id),B=cb(b.id);for(let p=1;p<=30;p++){const d=(B[p]||0)-(A[p]||0);if(d)return d}return 0};
  const ds=Object.keys(cum.d).map(id=>({id,pts:cum.d[id][i]})).sort(cmp);ds.forEach((x,k)=>{(pos.d[x.id]=pos.d[x.id]||[])[i]=k+1});
  const ts=Object.keys(cum.t).map(id=>({id,pts:cum.t[id][i]})).sort((a,b)=>b.pts-a.pts||a.id.localeCompare(b.id));ts.forEach((x,k)=>{(pos.t[x.id]=pos.t[x.id]||[])[i]=k+1});
  stand.push({d:ds.map(x=>x.id),t:ts.map(x=>x.id)})});
 const last=rounds[rounds.length-1],over=!!(last&&last.res&&done.length===rounds.length);
 const nextR=rounds.find(x=>!x.res&&Date.parse(x.t)+3*36e5>now)||null;
 const year=+((sch&&sch[0]&&sch[0].season)||(res&&res[0]&&res[0].season))||null;
 return{year,rounds,done,drivers:D,teams:T,cum,pos,stand,over,next:nextR}}

// ---------- reading it ----------
// a driver by code (VER), Jolpica id (max_verstappen), number, full name or family name
function find(S,q){q=String(q||'').trim();if(!q)return null;const n=norm(q),all=[...S.drivers.values()];
 return S.drivers.get(q)||all.find(d=>d.code&&d.code.toLowerCase()===q.toLowerCase())||all.find(d=>norm(d.name)===n)||all.find(d=>d.num&&d.num===q)||all.find(d=>norm(d.fam)===n)||all.find(d=>n.length>3&&norm(d.name).includes(n))||null}
// standings after completed round i (0-based; -1 = before the season): [{id, pts, pos, was, wins}]
function after(S,i,kind='d'){if(i<0||!S.stand[i])return[];const ids=S.stand[i][kind],C=S.cum[kind],P=S.pos[kind];
 return ids.map(id=>{let wins=0;for(let k=0;k<=i;k++){const w=S.done[k].res[0];if(w&&w.pos===1&&(kind==='d'?w.id:w.tid)===id)wins++}
  return{id,pts:C[id][i],pos:P[id][i],was:i?P[id][i-1]:null,gain:i?C[id][i]-C[id][i-1]:C[id][i],wins}})}
// one driver's season: a row per round, and the totals
function driver(S,id){const d=S.drivers.get(id);if(!d)return null;let i=-1;
 const rows=S.rounds.map(R=>{if(!R.res)return{R,up:true};i++;const x=R.res.find(y=>y.id===id),s=R.spr&&R.spr.find(y=>y.id===id);
  const mates=R.res.filter(y=>x&&y.tid===x.tid&&y.id!==id);
  return{R,x,s,pts:(x?x.pts:0)+(s?s.pts:0),total:S.cum.d[id][i],place:S.pos.d[id][i],was:i?S.pos.d[id][i-1]:null,mates}});
 const ran=rows.filter(r=>r.x),cls=ran.filter(r=>r.x.cls),avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
 const h2h={race:[0,0],quali:[0,0],mate:''};ran.forEach(r=>{const m=r.mates[0];if(!m)return;h2h.mate=h2h.mate||m.id;
  const a=r.x.cls?r.x.pos:99,b=m.cls?m.pos:99;if(a!==b)h2h.race[a<b?0:1]++;if(r.x.grid&&m.grid&&r.x.grid!==m.grid)h2h.quali[r.x.grid<m.grid?0:1]++});
 const k=S.done.length-1;
 return{d,rows,place:k>=0?S.pos.d[id][k]:null,pts:k>=0?S.cum.d[id][k]:0,starts:ran.length,
  wins:ran.filter(r=>r.x.pos===1).length,pods:ran.filter(r=>r.x.cls&&r.x.pos<=3).length,poles:ran.filter(r=>r.x.grid===1).length,
  fl:ran.filter(r=>r.x.fl).length,dnf:ran.filter(r=>!r.x.cls).length,best:cls.length?Math.min(...cls.map(r=>r.x.pos)):null,
  avgFin:avg(cls.map(r=>r.x.pos)),avgGrid:avg(ran.filter(r=>r.x.grid).map(r=>r.x.grid)),sprPts:ran.reduce((s,r)=>s+(r.s?r.s.pts:0),0),
  inPts:ran.filter(r=>r.x.pts>0).length,h2h}}

// ---------- drawing ----------
const tcol=(S,tid)=>{const t=S.teams.get(tid);return t?t.color:'#888'};
const dUrl=(S,id)=>`f1.html?y=${S.year}&d=${encodeURIComponent(id)}`;
const dLink=(S,x,label)=>`<a class="f1p-dl" href="${dUrl(S,x.id)}" style="--tc:${esc(tcol(S,x.tid))}">${esc(label||(S.drivers.get(x.id)||{}).name||x.id)}</a>`;
const finTxt=x=>!x?'':x.cls?'P'+x.pos:(/^(R|D|E|W|N|F)$/.test(x.txt)?({R:'DNF',D:'DSQ',E:'EXC',W:'DNS',N:'NC',F:'DNQ'}[x.txt]):'DNF');
const move=(now,was)=>was==null||was===now?'<i class="f1p-mv">–</i>':now<was?`<i class="f1p-mv up" title="Up ${was-now}">▲${was-now}</i>`:`<i class="f1p-mv dn" title="Down ${now-was}">▼${now-was}</i>`;

// points over the season: one line each (team color; a teammate's line dashed), names at the line ends
function chart(S,ids,kind='d',at=S.done.length-1,hi,paint={}){const n=S.done.length;if(!n||!ids.length)return '<p class="cap">No races run yet.</p>';
 const W=760,H=280,L=34,R=118,Tp=12,B=26,C=S.cum[kind],mx=Math.max(1,...ids.map(id=>C[id][n-1]||0));
 const x=i=>L+(n<2?0:i*(W-L-R)/(n-1)),y=v=>Tp+(H-Tp-B)*(1-v/mx),step=mx>400?100:mx>150?50:mx>60?20:10;
 const seen=new Set(),dash=id=>{if(kind!=='d')return '';const t=S.drivers.get(id).team;if(seen.has(t))return ' stroke-dasharray="6 4"';seen.add(t);return ''};
 const col=id=>paint[id]||(kind==='d'?tcol(S,S.drivers.get(id).team):tcol(S,id)),nm=id=>kind==='d'?S.drivers.get(id).fam:S.teams.get(id).name;
 const grid=[];for(let v=0;v<=mx;v+=step)grid.push(`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" class="f1p-gl"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`);
 const ticks=S.done.map((R,i)=>(n<=12||i%2===0||i===n-1)?`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${R.r}</text>`:'').join('');
 // end labels, pushed apart so they don't overlap
 const ends=ids.map(id=>({id,y:y(C[id][n-1])})).sort((a,b)=>a.y-b.y);for(let k=1;k<ends.length;k++)if(ends[k].y-ends[k-1].y<13)ends[k].y=ends[k-1].y+13;
 const lines=ids.map(id=>`<g class="f1p-ln${hi&&hi!==id?' dim':''}" data-id="${esc(id)}"><polyline fill="none" stroke="${esc(col(id))}" stroke-width="2" stroke-linejoin="round"${dash(id)} points="${C[id].map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>
  <circle cx="${x(n-1)}" cy="${y(C[id][n-1])}" r="3.5" fill="${esc(col(id))}" stroke="var(--bg)" stroke-width="2"/></g>`).join('');
 const labels=ends.map(e=>`<text class="f1p-el${hi&&hi!==e.id?' dim':''}" data-id="${esc(e.id)}" x="${x(n-1)+8}" y="${e.y+4}">${esc(nm(e.id))} ${C[e.id][n-1]}</text>`).join('');
 const mark=at>=0&&at<n-1?`<line class="f1p-at" x1="${x(at)}" x2="${x(at)}" y1="${Tp}" y2="${H-B}"/>`:'';
 return `<svg class="f1p-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Championship points after each round" data-n="${n}" data-l="${L}" data-w="${W-L-R}">${grid.join('')}${ticks}${mark}${lines}${labels}<line class="f1p-cx" x1="0" x2="0" y1="${Tp}" y2="${H-B}" visibility="hidden"/></svg>`}

// the calendar: every round, past ones with the podium and pole, upcoming ones with Pacific times
function calendarHTML(S){return `<ol class="f1p-cal">${S.rounds.map(R=>{const nx=S.next===R,p=R.res;
 const pole=p&&p.find(x=>x.grid===1),fl=p&&p.find(x=>x.fl);
 return `<li class="f1p-rd${p?' done':''}${nx?' next':''}" id="r${R.r}"><div class="f1p-rh"><b class="f1p-n">R${R.r}</b><div><b>${esc(R.name.replace(/ Grand Prix$/,' GP'))}</b><small title="${esc(R.circuit)}">${esc([R.city,R.country].filter(Boolean).join(', '))}</small></div>
  <span class="f1p-when">${esc(ptDate(R.t))}${p?'':`<small>${esc(ptTime(R.t))} PT</small>`}</span>${R.sprint?'<em class="f1p-tag">Sprint</em>':''}${nx?'<em class="f1p-tag nx">Next</em>':''}</div>
  ${p?`<ol class="f1p-pod">${p.slice(0,3).map(x=>`<li><span>P${x.pos}</span>${dLink(S,x)}<small>${esc((S.teams.get(x.tid)||{}).name||'')}</small></li>`).join('')}</ol>
   <p class="f1p-x">${pole?`Pole ${dLink(S,pole,S.drivers.get(pole.id).fam)}`:''}${fl?` · Fastest lap ${dLink(S,fl,S.drivers.get(fl.id).fam)}`:''}${R.spr&&R.spr[0]?` · Sprint ${dLink(S,R.spr[0],S.drivers.get(R.spr[0].id).fam)}`:''}</p>`
  :`<details class="f1p-wk"><summary>Weekend times (PT)</summary><ul>${R.ses.map(s=>`<li><span>${esc(ptDate(s.t))}</span><b>${esc(s.name)}</b><span>${esc(ptTime(s.t))}</span></li>`).join('')}</ul></details>`}</li>`}).join('')}</ol>`}

// the championship after round i
function tableHTML(S,i,kind){const rows=after(S,i,kind);if(!rows.length)return '<p class="cap">No races run yet.</p>';const lead=rows[0].pts;
 return `<table class="f1p-t"><thead><tr><th>#</th><th></th><th>${kind==='d'?'Driver':'Constructor'}</th><th title="Points this round">+</th><th>Wins</th><th>Pts</th></tr></thead><tbody>${rows.map(r=>{
  if(kind==='d'){const d=S.drivers.get(r.id);return `<tr data-id="${esc(r.id)}"><td>${r.pos}</td><td>${move(r.pos,r.was)}</td><td><a class="f1p-dl" href="${dUrl(S,r.id)}" style="--tc:${esc(tcol(S,d.team))}">${esc(d.name)}</a><small>${esc((S.teams.get(d.team)||{}).name||'')}</small></td><td class="f1p-g">${r.gain?'+'+r.gain:''}</td><td>${r.wins||''}</td><td><b>${r.pts}</b>${r.pos>1?`<small>−${lead-r.pts}</small>`:''}</td></tr>`}
  const t=S.teams.get(r.id);return `<tr data-id="${esc(r.id)}"><td>${r.pos}</td><td>${move(r.pos,r.was)}</td><td><span class="f1p-tm" style="--tc:${esc(t.color)}">${esc(t.name)}</span></td><td class="f1p-g">${r.gain?'+'+r.gain:''}</td><td>${r.wins||''}</td><td><b>${r.pts}</b>${r.pos>1?`<small>−${lead-r.pts}</small>`:''}</td></tr>`}).join('')}</tbody></table>`}

// one driver's season, race by race
function driverHTML(S,id){const v=driver(S,id);if(!v)return '';const d=v.d,col=tcol(S,d.team),t=S.teams.get(d.team)||{},m=v.h2h.mate&&S.drivers.get(v.h2h.mate);
 const stat=(k,val,sub)=>`<div class="f1p-st"><b>${val}</b><span>${esc(k)}</span>${sub?`<small>${sub}</small>`:''}</div>`;
 const k=S.done.length-1,leader=k>=0?S.stand[k].d[0]:null,lead=leader?S.cum.d[leader][k]:0;
 const hero=`<section class="tm-hero f1p-hero" style="--tc:${esc(col)}"><div class="tm-id">${d.num?`<b class="f1p-num">${esc(d.num)}</b>`:''}<div><p class="tm-lg"><b>F1</b> · ${esc(S.year)} season${d.nat?' · '+esc(d.nat):''}</p><h1 class="tm-name">${esc(d.name)}</h1>
  <p class="tm-stand">${esc(t.name||'')}${d.teams.length>1?` (also ${d.teams.filter(x=>x!==d.team).map(x=>esc((S.teams.get(x)||{}).name||x)).join(', ')})`:''}${v.place?` · ${ord(v.place)} in the championship, ${v.pts} pts${v.place>1?` (${lead-v.pts} behind ${esc(S.drivers.get(leader).fam)})`:''}`:''}</p></div></div>
  <div class="f1p-sts">${[stat('Wins',v.wins),stat('Podiums',v.pods),stat('Poles',v.poles),stat('Points finishes',`${v.inPts}<i>/${v.starts}</i>`),stat('Best finish',v.best?'P'+v.best:'—'),
   stat('Avg finish',v.avgFin?v.avgFin.toFixed(1):'—','classified races'),stat('Avg grid',v.avgGrid?v.avgGrid.toFixed(1):'—'),stat('DNFs',v.dnf),stat('Fastest laps',v.fl),stat('Sprint pts',v.sprPts),
   m?stat(`vs ${m.fam}`,`${v.h2h.race[0]}–${v.h2h.race[1]}`,`races · quali ${v.h2h.quali[0]}–${v.h2h.quali[1]}`):''].join('')}</div></section>`;
 // the points line: this driver, the teammate, and the leader
 const ids=[id];if(m)ids.push(m.id);if(leader&&!ids.includes(leader))ids.push(leader);
 const rows=v.rows.map(r=>{const R=r.R,c=r.x?tcol(S,r.x.tid):col;
  if(r.up)return `<tr class="up${S.next===R?' next':''}"><td>${R.r}</td><td>${esc(ptDate(R.t))}<small>${esc(ptTime(R.t))} PT</small></td><td><a href="f1.html?y=${S.year}#r${R.r}">${esc(R.name)}</a>${R.sprint?'<em class="f1p-tag">Sprint</em>':''}<small>${esc([R.city,R.country].filter(Boolean).join(', '))}</small></td><td colspan="6" class="f1p-up">${S.next===R?'Next race':'Upcoming'}</td></tr>`;
  if(!r.x)return `<tr class="out"><td>${R.r}</td><td>${esc(ptDate(R.t))}</td><td><a href="f1.html?y=${S.year}#r${R.r}">${esc(R.name)}</a></td><td colspan="4" class="f1p-up">Did not race</td><td>${r.total}</td><td>${r.place?ord(r.place):''}${move(r.place,r.was)}</td></tr>`;
  const f=finTxt(r.x),cls=r.x.cls?(r.x.pos===1?' win':r.x.pos<=3?' pod':r.x.pts?' pts':''):' dnf';
  return `<tr><td>${R.r}</td><td>${esc(ptDate(R.t))}</td><td><a href="f1.html?y=${S.year}#r${R.r}">${esc(R.name)}</a>${d.teams.length>1?`<small><i class="f1p-sw" style="background:${esc(c)}"></i>${esc((S.teams.get(r.x.tid)||{}).name||'')}</small>`:''}</td>
   <td>${r.x.grid||'Pit'}</td><td class="f1p-f${cls}" title="${esc(r.x.status)}">${f}${r.x.cls&&r.x.grid?((g=>g>0?`<small class="up">+${g}</small>`:g<0?`<small class="dn">${g}</small>`:'')(r.x.grid-r.x.pos)):''}${r.x.fl?'<i class="f1p-fl" title="Fastest lap">FL</i>':''}</td>
   <td>${r.s?finTxt(r.s):'<span class="f1p-na">–</span>'}</td><td>${r.pts||''}</td><td><b>${r.total}</b></td><td>${r.place?ord(r.place):''}${move(r.place,r.was)}</td></tr>`}).join('');
 return `${hero}<section class="f1p-sec"><h2>Points through the season</h2><p class="cap">${esc(d.fam)}${m?`, teammate ${esc(m.fam)} (dashed)`:''}${leader&&leader!==id?` and the leader, ${esc(S.drivers.get(leader).fam)}`:''}. Rest the pointer on the chart for each round.</p>${chart(S,ids,'d',undefined,null,leader&&leader!==id&&S.drivers.get(leader).team!==d.team?{[leader]:'var(--mute)'}:{})}</section>
 <section class="f1p-sec"><h2>Race by race</h2><p class="cap">Grid, finish (with places gained or lost), sprint finish, points scored that weekend, the running total and the championship place after each round. Upcoming races in Pacific time.</p>
 <div class="f1p-tw"><table class="f1p-t f1p-dt"><thead><tr><th>Rd</th><th>Date</th><th>Grand Prix</th><th>Grid</th><th>Finish</th><th>Sprint</th><th>Pts</th><th>Total</th><th>Place</th></tr></thead><tbody>${rows}</tbody></table></div></section>`}

return{JOL,COL,colorOf,norm,build,load,pages,find,after,driver,chart,calendarHTML,tableHTML,driverHTML,finTxt,ord,ptDate,ptTime}})();
if(typeof module!=='undefined')module.exports={F1S};
