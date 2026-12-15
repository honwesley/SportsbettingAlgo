// Sports Algo: one player's season, recent games and a photo, from ESPN's public player overview, plus a team's roster.
// Used by the lab's player card (Player Stats) and the Roster tab on team pages.
//   ATH.overview(sp, id) -> {season:{label, cols:[{l,d,v}]}, games:[{id,date,atVs,opp,oppName,oppLogo,score,res,cats:[{name,labels,vals}]}], photo}
//   ATH.roster(sp, teamId) -> [{id,name,jersey,pos,head,age,ht,wt,group,inj}]
//   ATH.depth(sp, teamId, year, roster) -> ESPN depth chart; ATH.leaders(sp, teamId, year) -> {athleteId: score}; ATH.rank(sp, roster, depth, leaders) -> roster by importance
//   ATH.key(sp, o) -> the stat label charted for the last 5 games ('PTS', 'YDS', 'H', ...)
//   ATH.chart(o, label) -> an SVG bar chart of the last 5 games for that stat, with the season average as a line
const ATH=(()=>{
const PATH={nba:'basketball/nba',cbb:'basketball/mens-college-basketball',nfl:'football/nfl',cfb:'football/college-football',nhl:'hockey/nhl',mlb:'baseball/mlb'};
const ok=sp=>!!PATH[sp];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:NaN};

// ---------- headshots: ESPN often omits headshot.href for CBB (and some CFB) roster rows, and the derived
// full-size PNG 404s for players ESPN has no photo of. Try, in order: ESPN's own href, the derived
// /i/headshots/<league>/players/full/<id>.png, the same through ESPN's combiner CDN, then .jpg.
// avatarHTML puts initials behind the <img>; imgFallback walks the list on error and finally removes
// the <img> so the initials show — never a broken-image icon.
const HS={nba:'nba',cbb:'mens-college-basketball',nfl:'nfl',cfb:'college-football',nhl:'nhl',mlb:'mlb'};
const initials=name=>{const w=String(name||'').replace(/\b(jr|sr|ii|iii|iv)\.?$/i,'').trim().split(/\s+/).filter(Boolean);return ((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};
function headshots(sp,pl){const id=pl&&pl.id!=null?String(pl.id):'',lg=HS[sp],out=[];
 const add=u=>{u=String(u||'').trim();if(u&&!/nophoto|silhouette|default[-_]?headshot/i.test(u)&&!out.includes(u))out.push(u)};
 add(pl&&(pl.head||pl.headshot));if(lg&&/^\d+$/.test(id)){const base=`https://a.espncdn.com/i/headshots/${lg}/players/full/${id}`;
  add(base+'.png');add(`https://a.espncdn.com/combiner/i?img=/i/headshots/${lg}/players/full/${id}.png&w=200&h=145`);add(base+'.jpg')}
 return out}
function imgFallback(img){const next=String(img.dataset.next||'').split('|').filter(Boolean);
 if(next.length){img.dataset.next=next.slice(1).join('|');img.src=next[0]}else{const f=img.closest('figure,span');if(f)f.classList.add('none');img.remove()}}
function avatarHTML(sp,pl,cls='ath-av',iniCls='ath-ini'){const urls=headshots(sp,pl),name=(pl&&pl.name)||'';
 return `<figure class="${cls}${urls.length?'':' none'}"><span class="${iniCls}" aria-hidden="true">${esc(initials(name))}</span>${urls.length?`<img src="${esc(urls[0])}" data-next="${esc(urls.slice(1).join('|'))}" alt="" loading="lazy" onerror="ATH.imgFallback(this)">`:''}</figure>`}

const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,'').replace(/\s+(jr|sr|ii|iii|iv)$/,'').trim();
// fetches are kept for 30 minutes in this tab (sessionStorage) and shared while one is in flight
const MEM=new Map();
async function getJ(url,ttl=30*60e3,map){const k='sa-ath:'+url;
 try{const c=JSON.parse(sessionStorage.getItem(k)||'null');if(c&&Date.now()-c.at<ttl)return c.j}catch(e){}
 if(MEM.has(url))return MEM.get(url);
 const p=fetch(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{if(map)j=map(j);try{sessionStorage.setItem(k,JSON.stringify({at:Date.now(),j}))}catch(e){}MEM.delete(url);return j},e=>{MEM.delete(url);throw e});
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
 const out=rows.map(([p,group])=>({id:String(p.id),name:p.fullName||p.displayName||'',jersey:p.jersey||'',pos:(p.position&&(p.position.abbreviation||p.position.name))||'',
  head:(p.headshot&&p.headshot.href)||'',age:p.age||'',ht:p.displayHeight||'',wt:p.displayWeight||'',group,
  inj:(p.injuries&&p.injuries[0]&&(p.injuries[0].status||p.injuries[0].type&&p.injuries[0].type.description))||''}));out.season=(j.season&&j.season.year)||0;return out}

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
// ---------- who matters most: ESPN's depth chart (NFL, NBA, NHL, MLB) and the team's season leaders (every league) ----------
const CORE={nba:'basketball/leagues/nba',cbb:'basketball/leagues/mens-college-basketball',nfl:'football/leagues/nfl',cfb:'football/leagues/college-football',nhl:'hockey/leagues/nhl',mlb:'baseball/leagues/mlb'};
// depth chart as [{name, special, slots:[{key, abbr, name, players:[{id,name,inj}]}]}]; [] where ESPN has none (college).
// ESPN's core API (the one that allows calls from other sites) lists players by id only, so names and injuries come from the roster.
function parseDepth(j,roster){const by=new Map((roster||[]).map(p=>[String(p.id),p]));
 return((j&&(j.items||j.depthchart))||[]).map(f=>({name:f.name||'',special:/special|power play|penalty kill/i.test(f.name||''),
 slots:Object.entries(f.positions||{}).map(([key,v])=>{const p=v.position||{};
  const A=(v.athletes||[]).slice().sort((a,b)=>(a.rank||0)-(b.rank||0)).map(a=>{const id=String(a.id||(String((a.athlete&&a.athlete.$ref)||'').match(/athletes\/(\d+)/)||[])[1]||''),r=by.get(id);
   return{id,name:a.displayName||(r&&r.name)||'',inj:(a.injuries&&a.injuries[0]&&((a.injuries[0].type&&a.injuries[0].type.abbreviation)||a.injuries[0].status))||(r&&r.inj)||''}}).filter(a=>a.id&&a.name);
  return{key,abbr:p.abbreviation||key.toUpperCase(),name:p.displayName||p.name||'',players:A}}).filter(s=>s.players.length)})).filter(f=>f.slots.length)}
async function depth(sp,teamId,year,roster){if(!ok(sp)||!teamId||!year||sp==='cbb'||sp==='cfb')return[];
 try{return parseDepth(await getJ(`https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/seasons/${year}/teams/${encodeURIComponent(teamId)}/depthcharts`,3*36e5,slimDepth),roster)}catch(e){return[]}}
// what's kept in the cache: positions and player ids in order
const slimDepth=j=>({items:((j&&(j.items||j.depthchart))||[]).map(f=>({name:f.name,positions:Object.fromEntries(Object.entries(f.positions||{}).map(([k,v])=>[k,{position:{abbreviation:v.position&&v.position.abbreviation,displayName:v.position&&v.position.displayName},
 athletes:(v.athletes||[]).map(a=>({id:a.id||(String((a.athlete&&a.athlete.$ref)||'').match(/athletes\/(\d+)/)||[])[1],rank:a.rank,displayName:a.displayName}))}]))}))});
// season leaders as {athleteId: score}: each category's value over the team's best, weighted (QBs' passing counts double, minutes and WAR lead)
const LW={passingYards:2,rushingYards:1,receivingYards:1,totalTackles:.8,sacks:.6,interceptions:.4,
 minutesPerGame:2,pointsPerGame:1,reboundsPerGame:.5,assistsPerGame:.5,
 points:1.5,goals:.5,wins:1.5,
 WARBR:2,hits:.5,homeRuns:.5,qualityStarts:1,saves:1,holds:.5};
function parseLeaders(j){const out={};for(const c of(j&&j.categories)||[]){const w=LW[c.name];if(!w)continue;const L=c.leaders||[],mx=Math.max(0,...L.map(x=>+x.value||0));if(!(mx>0))continue;
 for(const x of L){const m=String((x.athlete&&x.athlete.$ref)||'').match(/athletes\/(\d+)/);if(m)out[m[1]]=(out[m[1]]||0)+w*Math.max(0,+x.value||0)/mx}}return out}
async function leaders(sp,teamId,year){if(!ok(sp)||!teamId||!year)return{};
 try{return await getJ(`https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/seasons/${year}/types/2/teams/${encodeURIComponent(teamId)}/leaders`,6*36e5,parseLeaders)}catch(e){return{}}}

// units (offense/defense, guards/forwards...) and each league's positions, most important first
const UNITS={nfl:[['off','Offense'],['def','Defense'],['st','Special teams']],nba:[['g','Guards'],['f','Forwards'],['c','Centers']],nhl:[['f','Forwards'],['d','Defense'],['g','Goalies']],mlb:[['h','Hitters'],['p','Pitchers']]};
UNITS.cfb=UNITS.nfl;UNITS.cbb=UNITS.nba;
const POS={nfl:'QB RB HB FB WR TE OT T LT RT OL OG G LG RG C DE EDGE LDE RDE DL DT NT LDT RDT LB OLB ILB MLB WLB SLB LILB RILB CB LCB RCB DB NB S FS SS PK K P LS H KR PR ATH'.split(' '),
 nba:'PG G SG GF SF F PF FC C'.split(' '),nhl:'C LW RW F D LD RD G'.split(' '),mlb:'SP P RP CL C 1B 2B 3B SS IF LF CF RF OF DH TWP'.split(' ')};
POS.cfb=POS.nfl;POS.cbb=POS.nba;
const FOOT={off:/^(QB|RB|HB|FB|WR|TE|OT|T|LT|RT|OL|OG|G|LG|RG|C|ATH)$/,def:/^(DE|EDGE|LDE|RDE|DL|DT|NT|LDT|RDT|LB|OLB|ILB|MLB|WLB|SLB|LILB|RILB|CB|LCB|RCB|DB|NB|S|FS|SS)$/,st:/^(PK|K|P|LS|H|KR|PR)$/};
function unitOf(sp,p){const pos=String(p.pos||'').toUpperCase();
 if(sp==='nfl'||sp==='cfb'){if(/^offense$/i.test(p.group))return'off';if(/^defense$/i.test(p.group))return'def';if(/^special/i.test(p.group))return'st';
  for(const u of['off','def','st'])if(FOOT[u].test(pos))return u;return'off'}
 if(sp==='nba'||sp==='cbb')return /^C/.test(pos)?'c':/^(PG|SG|G)/.test(pos)?'g':'f';
 if(sp==='nhl')return pos==='G'?'g':/^(D|LD|RD)$/.test(pos)?'d':'f';
 if(sp==='mlb')return /^(P|SP|RP|CL)$/.test(pos)?'p':'h';return''}
const posRank=(sp,pos)=>{const L=POS[sp]||[],i=L.indexOf(String(pos||'').toUpperCase());return i<0?L.length:i};
const ORD=['Starter','2nd','3rd','4th','5th'];
// order a roster by importance. Each player gets:
//   unit, tier (0 starter, 1 second string... 90 off the depth chart, 98 practice squad, 99 out for the season), slot ('QB', 'LT'...), depthTxt ('Starter · QB'), lead (season leader score)
// Starters come first (by position: QB before RB before WR...), then the second string, and so on; then everyone off the chart by
// their season numbers. Without a depth chart (college) it's season numbers first, then position.
function rank(sp,list,dc,lead){dc=dc||[];lead=lead||{};const best=new Map();
 const note=(id,d,s,si,f,special)=>{const b=best.get(id),t=sp==='mlb'?(s.key==='p'?(d<5?0:1):s.key==='rp'?1:d):d;
  if(!b||(b.special&&!special)||(b.special===special&&(t<b.tier||(t===b.tier&&si<b.si))))best.set(id,{tier:t,d,slot:s.abbr,key:s.key,si,f,special})};
 dc.forEach((f,fi)=>f.slots.forEach((s,si)=>s.players.forEach((p,d)=>note(p.id,d,s,fi*100+si,fi,f.special))));
 const hasDc=dc.length>0;
 const out=list.map(p=>{const b=best.get(p.id),q=Object.assign({},p);q.unit=unitOf(sp,p);q.lead=lead[p.id]||0;
  const gone=/injured reserve|suspended/i.test(p.group||'')||/^(IR|IR-R|Out for season)$/i.test(p.inj||''),ps=/practice squad/i.test(p.group||'');
  if(b){q.tier=b.tier;q.slot=b.slot;q.depthTxt=b.tier===0&&sp==='mlb'&&b.key==='p'?'Rotation '+(b.d+1):`${b.d<ORD.length?ORD[b.d]:(b.d+1)+'th'} · ${b.slot}`;q.si=b.si;q.d=b.d}
  else{q.tier=gone?99:ps?98:90;q.slot='';q.depthTxt='';q.si=9999;q.d=0}
  if(b&&gone)q.tier=Math.max(q.tier,1);return q});
 out.sort((a,b)=>a.tier-b.tier||(hasDc&&a.tier<90?posRank(sp,a.pos)-posRank(sp,b.pos)||a.si-b.si||a.d-b.d:b.lead-a.lead||posRank(sp,a.pos)-posRank(sp,b.pos))||String(a.name).localeCompare(String(b.name)));
 return out}
// a depth chart built from the roster when ESPN has none (college): each position, its players by importance
function pseudoDepth(sp,ranked){const by=new Map();for(const p of ranked){if(p.tier>=98||!p.pos)continue;const k=p.unit+'|'+p.pos;if(!by.has(k))by.set(k,[]);by.get(k).push(p)}
 return(UNITS[sp]||[]).map(([u,label])=>({name:label,special:false,built:true,slots:[...by.entries()].filter(([k])=>k.startsWith(u+'|')).sort((a,b)=>posRank(sp,a[1][0].pos)-posRank(sp,b[1][0].pos))
  .map(([k,P])=>({key:k,abbr:P[0].pos,name:'',unit:u,players:P.slice(0,4).map(p=>({id:p.id,name:p.name,inj:p.inj?String(p.inj).slice(0,3):''}))}))})).filter(f=>f.slots.length)}
return{PATH,ok,overview,roster,depth,leaders,parseDepth,parseLeaders,rank,pseudoDepth,unitOf,UNITS,POS,key,gval,perGame,lastLine,chart,seasonHTML,lastHTML,parseOverview,photoOf,headshots,avatarHTML,imgFallback,initials}})();
if(typeof module!=='undefined')module.exports=ATH;
