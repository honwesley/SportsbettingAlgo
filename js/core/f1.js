// Sports Algo: Formula 1, from ESPN's racing feed. Race weekends (practice, qualifying, sprint, race), each session's
// running order or result, and the season schedule. ESPN carries no F1 betting lines, so F1 is schedule and results
// only: no lab, no picks, no bets. Used by the home page (js/pages/home.js).
const F1=(()=>{
const BASE='https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard';
const LOGO='https://a.espncdn.com/i/teamlogos/leagues/500/f1.png';
const TZ='America/Los_Angeles';
const SES={FP1:'Practice 1',FP2:'Practice 2',FP3:'Practice 3',Qual:'Qualifying',SS:'Sprint Qualifying',SQ:'Sprint Qualifying',Sprint:'Sprint',Race:'Race'};
const sesName=a=>SES[a]||a||'Session';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ptDay=t=>{const d=new Date(t);if(isNaN(d))return '';const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`};
const ptTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const ptDate=t=>new Date(t).toLocaleDateString('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric'});
// ESPN's event → {id, name, t, end, st, circuit, city, country, link, ses:[{id, abbr, name, t, st, detail, res:[{pos, name, short, flag, country}]}]}
function parse(j){return(j&&j.events||[]).map(e=>{const c=e.circuit||{},a=c.address||{};
 return{id:String(e.id),name:e.name||'',t:e.date,end:e.endDate||e.date,st:e.status&&e.status.type&&e.status.type.state||'pre',
  circuit:c.fullName||'',city:a.city||'',country:a.country||'',link:(e.links&&e.links[0]&&e.links[0].href)||'https://www.espn.com/f1/',
  ses:(e.competitions||[]).map(x=>{const s=x.status&&x.status.type||{};return{id:String(x.id),abbr:x.type&&x.type.abbreviation||'',name:sesName(x.type&&x.type.abbreviation),t:x.date||x.startDate,
   st:s.state||'pre',detail:s.shortDetail||s.detail||'',
   res:(x.competitors||[]).slice().sort((p,q)=>(p.order||99)-(q.order||99)).map(p=>({pos:p.order,name:p.athlete&&p.athlete.displayName||'',short:p.athlete&&p.athlete.shortName||'',flag:p.athlete&&p.athlete.flag&&p.athlete.flag.href||'',country:p.athlete&&p.athlete.flag&&p.athlete.flag.alt||''}))}}).sort((p,q)=>String(p.t).localeCompare(String(q.t)))}})}
const get=async(url,signal)=>{const r=await fetch(url,{signal});if(!r.ok)throw new Error('HTTP '+r.status);return parse(await r.json())};
// one day (Pacific): the weekends with a session that day, and those sessions
const dayCache=new Map();
async function day(date,signal,fresh){if(!fresh&&dayCache.has(date))return dayCache.get(date);
 // ESPN files a weekend under its days in UTC: read the day and the next, keep sessions on this Pacific day
 const nx=new Date(Date.parse(date+'T12:00Z')+864e5).toISOString().slice(0,10);
 const seen=new Map();for(const d of[date,nx])for(const e of await get(`${BASE}?dates=${d.replace(/-/g,'')}`,signal))if(!seen.has(e.id))seen.set(e.id,e);
 const events=[...seen.values()].map(e=>Object.assign({},e,{today:e.ses.filter(s=>ptDay(s.t)===date)})).filter(e=>e.today.length);
 const out={events,n:events.reduce((s,e)=>s+e.today.length,0),live:events.some(e=>e.today.some(s=>s.st==='in'))};dayCache.set(date,out);return out}
// a season's race weekends (kept 6 hours), and the next weekend that hasn't finished
async function season(year){const K='sa-f1-season-'+year;try{const c=JSON.parse(sessionStorage.getItem(K)||'null');if(c&&Date.now()-c.at<6*36e5)return c.ev}catch(e){}
 const ev=await get(`${BASE}?dates=${year}`);try{sessionStorage.setItem(K,JSON.stringify({at:Date.now(),ev}))}catch(e){}return ev}
async function next(now=Date.now()){const y=new Date(now).getUTCFullYear();for(const yr of[y,y+1]){try{const e=(await season(yr)).find(x=>Date.parse(x.end)+3*36e5>now);if(e)return e}catch(e){}}return null}
// ---------- what the home page shows ----------
const DL=(r,y)=>`<a class="f1-dl" href="f1.html?y=${y}&d=${encodeURIComponent(r.name)}">${esc(r.name)}</a>`;
const FLAG=r=>r.flag?`<img class="f1-flag" src="${esc(r.flag)}" alt="${esc(r.country)}" title="${esc(r.country)}" width="18" height="12" loading="lazy" onerror="this.remove()">`:'';
function status(s){return s.st==='in'?'<span class="f1-st live"><i aria-hidden="true"></i>Live</span>':s.st==='post'?'<span class="f1-st">Final</span>':`<span class="f1-st">${esc(ptTime(s.t))}</span>`}
// one session: name, time or status, then the order (top 3 large, the rest folded away)
function session(s,ev){const yr=new Date(s.t||ev.t).getUTCFullYear()||new Date().getFullYear(),has=s.st!=='pre'&&s.res.length,top=s.res.slice(0,3),rest=s.res.slice(3);
 return `<article class="f1-card${s.st==='in'?' live':s.abbr==='Race'?' race':''}"><header><b>${esc(s.name)}</b>${status(s)}</header>
  ${has?`<ol class="f1-pod">${top.map(r=>`<li><span class="f1-p">P${r.pos}</span>${FLAG(r)}<b>${DL(r,yr)}</b></li>`).join('')}</ol>
  ${rest.length?`<details class="f1-more"><summary>${s.st==='in'?'Running order':'Full result'} · ${s.res.length} drivers</summary><ol start="4">${rest.map(r=>`<li>${FLAG(r)}${DL(r,yr)}</li>`).join('')}</ol></details>`:''}`
  :`<p class="f1-when">${esc(ptDate(s.t))} · ${esc(ptTime(s.t))} PT</p>`}
  <a class="f1-link" href="${esc(ev.link)}" target="_blank" rel="noopener">ESPN ›</a></article>`}
function head(ev){return `<div class="f1-h"><img src="${LOGO}" alt="" width="34" height="34" loading="lazy" onerror="this.remove()"><div><b>${esc(ev.name)}</b><small>${esc([ev.circuit,ev.city,ev.country].filter(Boolean).join(' · '))}</small></div></div>`}
// the F1 page: the season's calendar and championship
const SEASON=t=>{const y=new Date(t).getUTCFullYear();return `<a class="f1-season" href="f1.html${y?'?y='+y:''}">Full ${y||''} calendar and championship by round ›</a>`};
// the whole weekend's timetable (Pacific)
const sched=ev=>`<ul class="f1-sched">${ev.ses.map(s=>`<li class="${s.st}"><span>${esc(ptDate(s.t))}</span><b>${esc(s.name)}</b><span>${s.st==='post'?'Final':s.st==='in'?'Live now':esc(ptTime(s.t))+' PT'}</span></li>`).join('')}</ul>`;
// a day's sessions, grouped by weekend
function dayHTML(r,q){q=String(q||'').toLowerCase();return r.events.filter(e=>!q||(e.name+' '+e.city+' '+e.country+' '+e.today.map(s=>s.res.map(x=>x.name).join(' ')).join(' ')).toLowerCase().includes(q))
 .map(e=>`<div class="f1-wk">${head(e)}<div class="f1-cards">${e.today.map(s=>session(s,e)).join('')}</div><details class="f1-all"><summary>Weekend schedule</summary>${sched(e)}</details>${SEASON(e.t)}</div>`).join('')}
// no session today: the next weekend
function nextHTML(ev,date){if(!ev)return '';const first=ev.ses[0]||{t:ev.t},days=Math.round((Date.parse(ptDay(first.t)+'T12:00Z')-Date.parse(date+'T12:00Z'))/864e5);
 return `<div class="f1-wk f1-next">${head(ev)}<p class="f1-nx">Next up${days>0?`: starts in ${days} day${days>1?'s':''}`:''} (${esc(ptDate(first.t))})</p>${sched(ev)}<a class="f1-link" href="${esc(ev.link)}" target="_blank" rel="noopener">On ESPN ›</a>${SEASON(ev.t)}</div>`}
// ---------- standings: drivers and constructors (the season ESPN is on; in the offseason, the one just finished) ----------
const ST_URL='https://site.api.espn.com/apis/v2/sports/racing/f1/standings';
function parseStandings(j){const kids=j&&j.children||[],pts=e=>{const s=(e.stats||[]).find(x=>x.name==='championshipPts'||x.name==='points');return s?+s.value||0:0};
 const races=e=>(e.stats||[]).filter(x=>x.id&&'played'in x),rank=e=>{const s=(e.stats||[]).find(x=>x.name==='rank');return s?+s.value:99};
 const grab=k=>{const c=kids.find(x=>new RegExp(k,'i').test(x.name||''));return c&&c.standings&&c.standings.entries||[]};
 const rp=e=>races(e).map(x=>({ab:x.abbreviation||x.name||'',v:+x.value||0,on:!!x.played})),best=e=>{const s=(e.stats||[]).find(x=>x.name==='championshipPts');return s&&s.topFinish?+s.topFinish:null};
 const D=grab('driver').map(e=>({rank:rank(e),id:e.athlete&&e.athlete.id||'',ab:e.athlete&&e.athlete.abbreviation||'',best:best(e),rp:rp(e),name:e.athlete&&e.athlete.displayName||'',flag:e.athlete&&e.athlete.flag&&e.athlete.flag.href||'',country:e.athlete&&e.athlete.flag&&e.athlete.flag.alt||'',pts:pts(e)})).sort((a,b)=>a.rank-b.rank);
 const C=grab('constructor').map(e=>({rank:rank(e),rp:rp(e),name:e.team&&(e.team.displayName||e.team.name)||'',color:e.team&&e.team.color||'',pts:pts(e)})).sort((a,b)=>a.rank-b.rank);
 const R=races((grab('driver')[0])||{}),ran=new Set();grab('driver').forEach(e=>races(e).forEach(x=>{if(x.played)ran.add(x.id)}));const done=ran.size;
 const k0=kids[0]&&kids[0].standings,yr=+(k0&&k0.season)||(j.seasons||[]).map(x=>x.year).filter(Boolean).sort().slice(-1)[0]||null;
 return{drivers:D,teams:C,done,total:R.length,year:yr}}
// year: a past season (League Standings' season list); left out, the season ESPN is on
async function standings(year){const K='sa-f1-standings2'+(year?'-'+year:'');try{const c=JSON.parse(sessionStorage.getItem(K)||'null');if(c&&Date.now()-c.at<36e5)return c.s}catch(e){}
 const r=await fetch(ST_URL+(year?'?season='+encodeURIComponent(year):''));if(!r.ok)throw new Error('HTTP '+r.status);const s=parseStandings(await r.json());if(s.year){try{const ev=await season(s.year);s.over=ev.length>0&&!ev.some(x=>Date.parse(x.end)+3*36e5>Date.now())}catch(e){}try{s.ext=await extras(s.year,s.year<new Date().getFullYear()-(new Date().getMonth()<1?1:0))}catch(e){}}try{sessionStorage.setItem(K,JSON.stringify({at:Date.now(),s}))}catch(e){}return s}
// teams, wins, podiums and headshots: ESPN's standings have none of these. Jolpica (the open F1 results database,
// formerly Ergast) has each driver's team, wins and every race's top 3; OpenF1 has driver photos and team colors.
const JOL='https://api.jolpi.ca/ergast/f1/',OF1='https://api.openf1.org/v1/drivers?session_key=latest';
const getJ=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
function parseExtras(ds,cs,pods,of,past){const L=x=>x&&x.MRData&&x.MRData.StandingsTable&&x.MRData.StandingsTable.StandingsLists&&x.MRData.StandingsTable.StandingsLists[0]||{};
 const d={},c=[],cw={},cp={};
 (L(ds).DriverStandings||[]).forEach(x=>{const D=x.Driver||{},T=(x.Constructors||[]).slice(-1)[0]||{};const k=(D.code||D.familyName||'').toUpperCase();
  d[k]={team:T.name||'',tid:T.constructorId||'',num:D.permanentNumber||'',nat:D.nationality||'',wins:+x.wins||0,pod:0,fam:D.familyName||''}});
 (L(cs).ConstructorStandings||[]).forEach(x=>{const T=x.Constructor||{};c.push({id:T.constructorId||'',name:T.name||'',pts:+x.points||0,rank:+x.position||0,wins:+x.wins||0,pod:0})});
 pods.forEach(p=>((p&&p.MRData&&p.MRData.RaceTable&&p.MRData.RaceTable.Races)||[]).forEach(R=>(R.Results||[]).forEach(r=>{const k=((r.Driver||{}).code||(r.Driver||{}).familyName||'').toUpperCase();
  if(d[k])d[k].pod++;const t=c.find(y=>y.id===(r.Constructor||{}).constructorId);if(t)t.pod++})));
 (Array.isArray(of)?of:[]).forEach(x=>{const k=String(x.name_acronym||'').toUpperCase();if(!k)return;d[k]=d[k]||{wins:0,pod:0};
  // a past season: OpenF1 is today's grid, so only the photo
  Object.assign(d[k],past?{head:x.headshot_url||''}:{head:x.headshot_url||'',color:x.team_colour||'',num:d[k].num||String(x.driver_number||''),team:x.team_name||d[k].team||'',ofTeam:x.team_name||''})});
 return{d,c}}
async function extras(year,past){const K='sa-f1-extra-'+year;try{const c=JSON.parse(sessionStorage.getItem(K)||'null');if(c&&Date.now()-c.at<36e5)return c.x}catch(e){}
 const[ds,cs,of]=await Promise.all([getJ(`${JOL}${year}/driverStandings.json`),getJ(`${JOL}${year}/constructorStandings.json`),getJ(OF1)]);
 const pods=await Promise.all([1,2,3].map(n=>getJ(`${JOL}${year}/results/${n}.json?limit=100`)));
 if(!ds&&!of)throw new Error('no extras');const x=parseExtras(ds,cs,pods,of,past);try{sessionStorage.setItem(K,JSON.stringify({at:Date.now(),x}))}catch(e){}return x}
// a strip of points per race (the hover cards)
function spark(rp,col){const R=(rp||[]).filter(x=>x.on);if(!R.length)return '';const mx=Math.max(1,...R.map(x=>x.v)),w=6,g=2,h=34;
 return `<svg class="f1x-sp" viewBox="0 0 ${R.length*(w+g)} ${h}" width="${R.length*(w+g)}" height="${h}" role="img" aria-label="Points each race">${R.map((x,i)=>{const bh=Math.max(1.5,x.v/mx*h);return `<rect x="${i*(w+g)}" y="${h-bh}" width="${w}" height="${bh}" rx="1.5" fill="${x.v?col:'var(--line)'}"><title>${esc(x.ab)}: ${x.v} pts</title></rect>`}).join('')}</svg>`}
const ord=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const tkey=n=>String(n||'').toLowerCase().replace(/f1 team|racing|team|scuderia|formula 1|[^a-z]/g,'');
function standingsHTML(s,o={}){if(!s||!s.drivers||!s.drivers.length)return '';const fin=s.over||(s.total&&s.done>=s.total),lead=k=>s[k][0]?s[k][0].pts:0;
 const X=s.ext||{d:{},c:[]},gap=(x,k)=>x.rank===1?'':`<small>−${lead(k)-x.pts}</small>`,ran=Math.max(1,s.done||0);
 // ESPN's team ↔ Jolpica's: same points, else same place, else the name
 const jt=t=>X.c.find(y=>y.pts===t.pts&&y.rank===t.rank)||X.c.find(y=>y.rank===t.rank)||X.c.find(y=>tkey(y.name)&&(tkey(y.name).includes(tkey(t.name))||tkey(t.name).includes(tkey(y.name))));
 // a driver's team now: OpenF1's (the latest session) by name, else Jolpica's
 const byName=n=>n&&s.teams.find(t=>tkey(t.name)&&(tkey(n)===tkey(t.name)||tkey(n).includes(tkey(t.name))||tkey(t.name).includes(tkey(n))));
 const TM=new Map(),teamOf=x=>{if(TM.has(x))return TM.get(x);const e=X.d[(x.ab||'').toUpperCase()]||{};const t=byName(e.ofTeam)||s.teams.find(t=>{const j=jt(t);return j&&j.id&&j.id===e.tid})||byName(e.team);const r={e,t};TM.set(x,r);return r};
 const hexOf=(e,t)=>'#'+String((e&&e.color)||(t&&t.color)||'888').replace('#','');
 const dl=a=>`<dl class="f1x-d">${a.filter(x=>x[1]!==''&&x[1]!=null).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
 const lastRace=rp=>{const r=(rp||[]).filter(x=>x.on).slice(-1)[0];return r?`${r.v} <small>${esc(r.ab)}</small>`:''};
 const dcard=x=>{const{e,t}=teamOf(x),col=hexOf(e,t),mates=s.drivers.filter(y=>y!==x&&teamOf(y).t===t&&t);
  const above=s.drivers.find(y=>y.rank===x.rank-1);
  return `<div class="f1x-w"><div><div class="f1x" style="--tc:${esc(col)}">${e.head?`<img class="f1x-h" src="${esc(e.head)}" alt="" width="56" height="56" loading="lazy" onerror="this.remove()">`:''}
   <div class="f1x-m"><p class="f1x-t">${e.num?`<b class="f1x-n">${esc(e.num)}</b>`:''}<span>${esc((t&&t.name)||e.team||'')}</span>${x.country?`<span class="f1x-c">· ${esc(x.country)}</span>`:''}</p>
   ${dl([['Place',ord(x.rank)],['Points',x.pts],['Gap',x.rank===1?(s.drivers[1]?`+${x.pts-s.drivers[1].pts} lead`:'Leader'):`−${lead('drivers')-x.pts}${above?` <small>(${above.pts-x.pts} to ${esc(ord(above.rank))})</small>`:''}`],
     ['Wins',e.wins!=null?e.wins:''],['Podiums',s.ext?e.pod||0:''],['Best finish',x.best?ord(x.best):''],['Pts / race',(x.pts/ran).toFixed(1)],['Last race',lastRace(x.rp)],
     ['Teammate',mates.length?mates.map(m=>`${esc(m.name.split(' ').slice(-1)[0])} ${m.pts}`).join(', '):'']])}
   ${spark(x.rp,col)}<a class="f1x-go" href="f1.html?${s.year?'y='+s.year+'&':''}d=${encodeURIComponent(x.ab||x.name)}">${esc(x.name.split(' ').slice(-1)[0])}'s season, race by race ›</a></div></div></div></div>`};
 const tcard=t=>{const j=jt(t)||{},col='#'+String(t.color||'888').replace('#',''),ds=s.drivers.filter(x=>teamOf(x).t===t);
  const bw=(t.rp||[]).filter(x=>x.on).reduce((a,x)=>x.v>a.v?x:a,{v:-1,ab:''});
  return `<div class="f1x-w"><div><div class="f1x" style="--tc:${esc(col)}"><div class="f1x-m">
   ${ds.length?`<div class="f1x-ds">${ds.map(x=>{const e=teamOf(x).e;return `<span>${e.head?`<img src="${esc(e.head)}" alt="" width="34" height="34" loading="lazy" onerror="this.remove()">`:''}<b>${esc(x.name)}</b><small>${ord(x.rank)} · ${x.pts} pts</small></span>`}).join('')}</div>`:''}
   ${dl([['Points',t.pts],['Gap',t.rank===1?(s.teams[1]?`+${t.pts-s.teams[1].pts} lead`:'Leader'):`−${lead('teams')-t.pts}`],['Wins',j.wins!=null?j.wins:''],['Podiums',j.id?j.pod:''],['Pts / race',(t.pts/ran).toFixed(1)],['Best weekend',bw.v>0?`${bw.v} <small>${esc(bw.ab)}</small>`:''],['Last race',lastRace(t.rp)]])}
   ${spark(t.rp,col)}</div></div></div></div>`};
 const drow=x=>`<li tabindex="0" style="--tc:${esc((({e,t})=>hexOf(e,t))(teamOf(x)))}"><div class="f1s-row"><span class="f1s-r">${x.rank}</span>${x.flag?`<img class="f1-flag" src="${esc(x.flag)}" alt="${esc(x.country)}" title="${esc(x.country)}" width="18" height="12" loading="lazy" onerror="this.remove()">`:''}<b>${esc(x.name)}</b><span class="f1s-p">${x.pts}${gap(x,'drivers')}</span></div>${dcard(x)}</li>`;
 const trow=x=>`<li tabindex="0" style="--tc:#${esc(String(x.color||'888').replace('#',''))}"><div class="f1s-row"><span class="f1s-r">${x.rank}</span><i class="f1s-c" style="background:#${esc(x.color||'888')}"></i><b>${esc(x.name)}</b><span class="f1s-p">${x.pts}${gap(x,'teams')}</span></div>${tcard(x)}</li>`;
 return `<section class="f1-stand" aria-label="Formula 1 standings">${o.bare?'':`<h3><span class="lgt">F1 Standings</span><small>${s.year?esc(s.year)+' · ':''}${fin?'final':`after ${s.done} of ${s.total} races`}</small><a class="f1-season" href="f1.html${s.year?'?y='+s.year:''}">Season by round ›</a></h3>`}
  <div class="f1s-g"><div><h4>Drivers</h4><ol class="f1s">${s.drivers.slice(0,10).map(drow).join('')}</ol>${s.drivers.length>10?`<details class="f1-more"><summary>All ${s.drivers.length} drivers</summary><ol class="f1s">${s.drivers.slice(10).map(drow).join('')}</ol></details>`:''}</div>
  <div><h4>Constructors</h4><ol class="f1s">${s.teams.map(trow).join('')}</ol></div></div>${s.ext&&!o.bare?`<p class="cap f1s-src">Teams, wins and podiums from Jolpica; photos from OpenF1.</p>`:''}</section>`}
return{BASE,LOGO,SES,sesName,parse,day,season,next,dayHTML,nextHTML,ptDay,parseStandings,standings,standingsHTML,parseExtras,extras,final:s=>!!(s&&(s.over||(s.total&&s.done>=s.total)))}})();
if(typeof module!=='undefined')module.exports={F1};
