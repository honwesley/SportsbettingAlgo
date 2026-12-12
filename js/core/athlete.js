// Sports Algo: one player's season, recent games and a photo, from ESPN's public player overview, plus a team's roster.
// Used by the lab's player card (Player Stats) and the Roster tab on team pages.
//   ATH.overview(sp, id) -> {season:{label, cols:[{l,d,v}]}, games:[{id,date,atVs,opp,oppName,oppLogo,score,res,cats:[{name,labels,vals}]}], photo}
//   ATH.roster(sp, teamId) -> [{id,name,jersey,pos,head,age,ht,wt,group,inj}]
//   ATH.key(sp, o) -> the stat label charted for the last 5 games ('PTS', 'YDS', 'H', ...)
//   ATH.chart(o, label) -> an SVG bar chart of the last 5 games for that stat, with the season average as a line
const ATH=(()=>{
const PATH={nba:'basketball/nba',cbb:'basketball/mens-college-basketball',nfl:'football/nfl',cfb:'football/college-football',nhl:'hockey/nhl',mlb:'baseball/mlb'};
const ok=sp=>!!PATH[sp];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:NaN};
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,'').replace(/\s+(jr|sr|ii|iii|iv)$/,'').trim();
// fetches are kept for 30 minutes in this tab (sessionStorage) and shared while one is in flight
const MEM=new Map();
async function getJ(url,ttl=30*60e3){const k='sa-ath:'+url;
 try{const c=JSON.parse(sessionStorage.getItem(k)||'null');if(c&&Date.now()-c.at<ttl)return c.j}catch(e){}
 if(MEM.has(url))return MEM.get(url);
 const p=fetch(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{try{sessionStorage.setItem(k,JSON.stringify({at:Date.now(),j}))}catch(e){}MEM.delete(url);return j},e=>{MEM.delete(url);throw e});
 MEM.set(url,p);return p}

// any photo of the player from ESPN's news about them: pictures whose name or caption names the player, newest first
function photoOf(j,name){const full=nrm(name),last=full.split(' ').pop()||'',out=[];
 const named=t=>{const x=' '+nrm(t)+' ';return !!full&&(x.includes(' '+full+' ')||(last.length>=4&&x.includes(' '+last+' ')))};
 for(const n of j.news||[]){for(const im of n.images||[]){const t=[im.name,im.caption,im.alt].filter(Boolean).join(' ');if(im.url&&!/stitcher/.test(im.url)&&named(t))out.push({url:im.url,real:/espncdn\.com\/photo/.test(im.url)})}
  for(const v of n.video||[]){const u=v.thumbnail||(v.posterImages&&v.posterImages.default&&v.posterImages.default.href);if(u&&named(v.headline||v.caption||''))out.push({url:u,real:false})}}
 out.sort((a,b)=>(b.real?1:0)-(a.real?1:0));return out[0]?out[0].url:''}

function parseOverview(j,name){const st=j&&j.statistics,gl=j&&j.gameLog;let season=null;
 if(st&&Array.isArray(st.splits)&&st.labels){const sp=st.splits.find(s=>!/career|projected|last \d/i.test(s.displayName||''))||null;
  if(sp)season={label:sp.displayName||'Season',cols:st.labels.map((l,i)=>({l,d:(st.displayNames||[])[i]||l,v:(sp.stats||[])[i]??''}))}}
 const games=[];
 if(gl&&Array.isArray(gl.statistics)&&gl.statistics.length){const ev=gl.events||{},cats=gl.statistics;
  const ids=[];for(const c of cats)for(const e of c.events||[])if(!ids.includes(String(e.eventId)))ids.push(String(e.eventId));
  for(const id of ids){const e=ev[id]||{},o=e.opponent||{};
   games.push({id,date:e.gameDate||'',atVs:e.atVs||'',opp:o.abbreviation||o.displayName||'',oppName:o.displayName||'',oppLogo:o.logo||'',score:e.score||'',res:e.gameResult||'',
    cats:cats.map(c=>({name:c.displayName||'',labels:c.labels||[],vals:((c.events||[]).find(x=>String(x.eventId)===id)||{}).stats||[]}))})}
  games.sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
 return{season,games,photo:photoOf(j||{},name)}}

async function overview(sp,id,name){if(!ok(sp)||!id)throw new Error('No player');
 const j=await getJ(`https://site.web.api.espn.com/apis/common/v3/sports/${PATH[sp]}/athletes/${encodeURIComponent(id)}/overview`);
 return parseOverview(j,name)}

async function roster(sp,teamId){if(!ok(sp)||!teamId)throw new Error('No team');
 const j=await getJ(`https://site.api.espn.com/apis/site/v2/sports/${PATH[sp]}/teams/${encodeURIComponent(teamId)}/roster`,3*36e5);
 const A=j.athletes||[],grouped=A.length&&Array.isArray(A[0].items);
 const GRP={offense:'Offense',defense:'Defense',specialTeam:'Special teams',injuredReserveOrOut:'Injured reserve / out',suspended:'Suspended',practiceSquad:'Practice squad'};
 const rows=grouped?A.flatMap(g=>(g.items||[]).map(p=>[p,GRP[g.position]||g.position||''])):A.map(p=>[p,'']);
 return rows.map(([p,group])=>({id:String(p.id),name:p.fullName||p.displayName||'',jersey:p.jersey||'',pos:(p.position&&(p.position.abbreviation||p.position.name))||'',
  head:(p.headshot&&p.headshot.href)||'',age:p.age||'',ht:p.displayHeight||'',wt:p.displayWeight||'',group,
  inj:(p.injuries&&p.injuries[0]&&(p.injuries[0].status||p.injuries[0].type&&p.injuries[0].type.description))||''}))}

// ---------- reading the numbers ----------
// the stat a game is judged by: points, yards, hits, saves...
const KEYS=['PTS','YDS','H','K','SV','G','REB','REC','TOT'];
function key(sp,o){const c=o&&o.games[0]&&o.games[0].cats[0];if(!c)return'';
 if(sp==='nhl'&&c.labels.includes('SV'))return'SV';if(sp==='mlb'&&/pitch/i.test(c.name)&&c.labels.includes('K'))return'K';
 return KEYS.find(k=>c.labels.includes(k))||c.labels[c.labels.length-1]||''}
// a game's value for a label (first category that has it)
function gval(g,label){for(const c of g.cats){const i=c.labels.indexOf(label);if(i>=0)return num(c.vals[i])}return NaN}
// the season's per-game number for a label: basketball lists averages already; others are totals over GP
const RATE=/%|AVG|RTG|QBR|\/G|PCT|LNG|ERA|WHIP|OBP|SLG|OPS|PROD/i;
function perGame(sp,o,label){const s=o&&o.season;if(!s)return NaN;const c=s.cols.find(x=>x.l===label);if(!c)return NaN;const v=num(c.v);if(!isFinite(v))return NaN;
 if(sp==='nba'||sp==='cbb'||RATE.test(label))return v;const gp=s.cols.find(x=>x.l==='GP');const n=gp?num(gp.v):NaN;return isFinite(n)&&n>0?v/n:NaN}
// the last game's line, each stat beside the season's per-game number
function lastLine(sp,o){const g=o&&o.games[0];if(!g)return null;const out=[];
 for(const c of g.cats)c.labels.forEach((l,i)=>{if(out.some(x=>x.l===l))return;const v=c.vals[i];if(v==null||v==='')return;const avg=RATE.test(l)?NaN:perGame(sp,o,l);out.push({l,v,avg})});
 return{g,stats:out}}
const d1=v=>Math.abs(v)>=100?Math.round(v):Math.round(v*10)/10;
// last 5 games, oldest to newest, as bars; the season per-game number as a dashed line; momentum from last 5 vs the season
function chart(sp,o,label){const G=(o&&o.games||[]).slice(0,5).reverse();if(!G.length||!label)return'';
 const vals=G.map(g=>gval(g,label)),avg=perGame(sp,o,label),fin=vals.filter(isFinite);if(!fin.length)return'';
 const mx=Math.max(...fin,isFinite(avg)?avg:0,1),W=260,H=120,pl=8,pr=8,pt=16,pb=30,bw=(W-pl-pr)/G.length,y=v=>pt+(H-pt-pb)*(1-v/mx);
 let s='';G.forEach((g,i)=>{const v=vals[i],x=pl+i*bw+bw*.18,w=bw*.64;
  if(isFinite(v)){const up=isFinite(avg)?v>=avg:true;s+=`<rect x="${x.toFixed(1)}" y="${y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1,(H-pb)-y(v)).toFixed(1)}" rx="3" class="${up?'ath-up':'ath-dn'}"/><text x="${(x+w/2).toFixed(1)}" y="${(y(v)-4).toFixed(1)}" text-anchor="middle" class="ath-v">${esc(d1(v))}</text>`}
  s+=`<text x="${(x+w/2).toFixed(1)}" y="${H-16}" text-anchor="middle" class="ath-x">${esc((g.atVs==='@'?'@':'')+(g.opp||''))}</text><text x="${(x+w/2).toFixed(1)}" y="${H-4}" text-anchor="middle" class="ath-x ${g.res==='W'?'w':g.res==='L'?'l':''}">${esc(g.res||'')}</text>`});
 if(isFinite(avg))s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}" class="ath-avg"/><text x="${W-pr}" y="${(y(avg)-3).toFixed(1)}" text-anchor="end" class="ath-al">season ${esc(d1(avg))}</text>`;
 const l5=fin.reduce((a,b)=>a+b,0)/fin.length;let mom='';
 if(isFinite(avg)&&avg>0){const d=(l5-avg)/avg;mom=Math.abs(d)<.08?`<span class="ath-mom flat">Steady · last ${fin.length} avg ${d1(l5)}</span>`:`<span class="ath-mom ${d>0?'up':'dn'}">${d>0?'▲ Hot':'▼ Cold'} · last ${fin.length} avg ${d1(l5)} (${d>0?'+':''}${Math.round(d*100)}% vs season)</span>`}
 else if(fin.length>=3){const a=fin.slice(0,Math.floor(fin.length/2)),b=fin.slice(-Math.floor(fin.length/2)),m=x=>x.reduce((p,q)=>p+q,0)/x.length,d=m(b)-m(a);mom=`<span class="ath-mom ${d>0?'up':d<0?'dn':'flat'}">${d>0?'▲ Trending up':d<0?'▼ Trending down':'Steady'} · last ${fin.length} avg ${d1(l5)}</span>`}
 return `<div class="ath-ch"><div class="ath-ch-h"><b>Last ${G.length} · ${esc(label)}</b>${mom}</div><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)} in the last ${G.length} games">${s}</svg></div>`}
const when=g=>{try{return new Date(g.date).toLocaleDateString([],{month:'short',day:'numeric'})}catch(e){return''}};
// season numbers as a compact grid (all of them; the first few are the ones people read)
const seasonHTML=(o,max=14)=>o&&o.season?`<div class="ath-sea"><small>${esc(o.season.label)}</small><div class="ath-grid">${o.season.cols.slice(0,max).map(c=>`<span title="${esc(c.d)}"><i>${esc(c.l)}</i><b>${esc(c.v)}</b></span>`).join('')}</div></div>`:'';
// the last game: result, opponent and the stat line, each number marked against the season per game
function lastHTML(sp,o,max=8){const L=lastLine(sp,o);if(!L)return'';const g=L.g;
 const st=L.stats.slice(0,max).map(x=>{const v=num(x.v),cmp=isFinite(x.avg)&&isFinite(v)?(v>x.avg*1.1?'up':v<x.avg*.9?'dn':''):'';return`<span class="${cmp}" title="${isFinite(x.avg)?`Season: ${d1(x.avg)} per game`:''}"><i>${esc(x.l)}</i><b>${esc(x.v)}</b></span>`}).join('');
 return `<div class="ath-last"><small>Last game · ${esc(when(g))} ${esc(g.atVs||'')} ${esc(g.opp)} · <em class="${g.res==='W'?'w':g.res==='L'?'l':''}">${esc(g.res)} ${esc(g.score)}</em></small><div class="ath-grid">${st}</div></div>`}
return{PATH,ok,overview,roster,key,gval,perGame,lastLine,chart,seasonHTML,lastHTML,parseOverview,photoOf}})();
if(typeof module!=='undefined')module.exports=ATH;
