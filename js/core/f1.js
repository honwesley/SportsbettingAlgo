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
const FLAG=r=>r.flag?`<img class="f1-flag" src="${esc(r.flag)}" alt="${esc(r.country)}" title="${esc(r.country)}" width="18" height="12" loading="lazy" onerror="this.remove()">`:'';
function status(s){return s.st==='in'?'<span class="f1-st live"><i aria-hidden="true"></i>Live</span>':s.st==='post'?'<span class="f1-st">Final</span>':`<span class="f1-st">${esc(ptTime(s.t))}</span>`}
// one session: name, time or status, then the order (top 3 large, the rest folded away)
function session(s,ev){const has=s.st!=='pre'&&s.res.length,top=s.res.slice(0,3),rest=s.res.slice(3);
 return `<article class="f1-card${s.st==='in'?' live':s.abbr==='Race'?' race':''}"><header><b>${esc(s.name)}</b>${status(s)}</header>
  ${has?`<ol class="f1-pod">${top.map(r=>`<li><span class="f1-p">P${r.pos}</span>${FLAG(r)}<b>${esc(r.name)}</b></li>`).join('')}</ol>
  ${rest.length?`<details class="f1-more"><summary>${s.st==='in'?'Running order':'Full result'} · ${s.res.length} drivers</summary><ol start="4">${rest.map(r=>`<li>${FLAG(r)}${esc(r.name)}</li>`).join('')}</ol></details>`:''}`
  :`<p class="f1-when">${esc(ptDate(s.t))} · ${esc(ptTime(s.t))} PT</p>`}
  <a class="f1-link" href="${esc(ev.link)}" target="_blank" rel="noopener">ESPN ›</a></article>`}
function head(ev){return `<div class="f1-h"><img src="${LOGO}" alt="" width="34" height="34" loading="lazy" onerror="this.remove()"><div><b>${esc(ev.name)}</b><small>${esc([ev.circuit,ev.city,ev.country].filter(Boolean).join(' · '))}</small></div></div>`}
// the whole weekend's timetable (Pacific)
const sched=ev=>`<ul class="f1-sched">${ev.ses.map(s=>`<li class="${s.st}"><span>${esc(ptDate(s.t))}</span><b>${esc(s.name)}</b><span>${s.st==='post'?'Final':s.st==='in'?'Live now':esc(ptTime(s.t))+' PT'}</span></li>`).join('')}</ul>`;
// a day's sessions, grouped by weekend
function dayHTML(r,q){q=String(q||'').toLowerCase();return r.events.filter(e=>!q||(e.name+' '+e.city+' '+e.country+' '+e.today.map(s=>s.res.map(x=>x.name).join(' ')).join(' ')).toLowerCase().includes(q))
 .map(e=>`<div class="f1-wk">${head(e)}<div class="f1-cards">${e.today.map(s=>session(s,e)).join('')}</div><details class="f1-all"><summary>Weekend schedule</summary>${sched(e)}</details></div>`).join('')}
// no session today: the next weekend
function nextHTML(ev,date){if(!ev)return '';const first=ev.ses[0]||{t:ev.t},days=Math.round((Date.parse(ptDay(first.t)+'T12:00Z')-Date.parse(date+'T12:00Z'))/864e5);
 return `<div class="f1-wk f1-next">${head(ev)}<p class="f1-nx">Next up${days>0?`: starts in ${days} day${days>1?'s':''}`:''} (${esc(ptDate(first.t))})</p>${sched(ev)}<a class="f1-link" href="${esc(ev.link)}" target="_blank" rel="noopener">On ESPN ›</a></div>`}
return{BASE,LOGO,SES,sesName,parse,day,season,next,dayHTML,nextHTML,ptDay}})();
if(typeof module!=='undefined')module.exports={F1};
