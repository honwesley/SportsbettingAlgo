// Sports Algo: a season's playoff bracket, built from ESPN's postseason games (League Standings → Playoff bracket).
// NBA and NHL (four best-of-7 rounds), MLB (Wild Card to World Series), NFL (Wild Card to the Super Bowl), college
// basketball (the NCAA tournament, First Four to the title game) and college football (the College Football Playoff).
// ESPN only answers whole months for past dates (a range of days is refused), so it reads the playoff months of the season
// and keeps the games whose season type is postseason (college football: the playoff's own week). Each pair of teams in a round is one matchup (a series, or one game). The rounds are laid
// out as columns, each matchup lined up next to the ones that fed it, like the CFP bracket page.
const PO=(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SUPPORTED=['nba','nhl','mlb','nfl','cbb','cfb'];
// the months (YYYYMM) a season's playoffs fall in; y is the site's season year (GL.seasonNow): basketball and hockey
// name a season by the year it ends, football and baseball by the year it starts
function months(sp,y){y=+y;const m=(yy,mm)=>`${yy}${String(mm).padStart(2,'0')}`;
 return sp==='nba'||sp==='nhl'?[m(y,4),m(y,5),m(y,6)]:sp==='cbb'?[m(y,3),m(y,4)]:sp==='mlb'?[m(y,9),m(y,10),m(y,11)]:sp==='nfl'?[m(y+1,1),m(y+1,2)]:sp==='cfb'?[m(y,12),m(y+1,1)]:[]}
// which round a game is in, from ESPN's note on it ("East Semifinals - Game 3", "ALDS - Game 2", "AFC Divisional Playoffs"…)
const RULES={
 nba:[[/^(East|West)(?:ern)? (?:Conference )?1st Round/i,0,'First Round'],[/^(East|West)(?:ern)? (?:Conference )?Semifinals/i,1,'Conference Semifinals'],[/^(East|West)(?:ern)? (?:Conference )?Finals?/i,2,'Conference Finals'],[/^NBA Finals/i,3,'NBA Finals']],
 nhl:[[/^(East|West)(?:ern)? (?:Conference )?1st Round/i,0,'First Round'],[/^(East|West)(?:ern)? (?:Conference )?2nd Round/i,1,'Second Round'],[/^(East|West)(?:ern)? (?:Conference )?Finals?/i,2,'Conference Final'],[/^Stanley Cup Final/i,3,'Stanley Cup Final']],
 mlb:[[/^(AL|NL)WC|^(AL|NL) Wild Card/i,0,'Wild Card Series'],[/^(AL|NL)DS|^(AL|NL) Division Series/i,1,'Division Series'],[/^(AL|NL)CS|^(AL|NL) Championship Series/i,2,'Championship Series'],[/^World Series/i,3,'World Series']],
 nfl:[[/^(AFC|NFC) Wild Card/i,0,'Wild Card'],[/^(AFC|NFC) Divisional/i,1,'Divisional'],[/^(AFC|NFC) Championship/i,2,'Conference Championship'],[/^Super Bowl/i,3,'Super Bowl']],
 cbb:[[/NCAA Men's Basketball Championship - (\w+) Region - First Four/i,0,'First Four'],[/NCAA Men's Basketball Championship - (\w+) Region - 1st Round/i,1,'First Round'],[/NCAA Men's Basketball Championship - (\w+) Region - 2nd Round/i,2,'Second Round'],
  [/NCAA Men's Basketball Championship - (\w+) Region - Sweet 16/i,3,'Sweet 16'],[/NCAA Men's Basketball Championship - (\w+) Region - Elite 8/i,4,'Elite Eight'],[/NCAA Men's Basketball Championship - Final Four/i,5,'Final Four'],[/NCAA Men's Basketball Championship - National Championship/i,6,'National Championship']],
 cfb:[[/College Football Playoff First Round/i,0,'First Round'],[/College Football Playoff Quarterfinal/i,1,'Quarterfinals'],[/College Football Playoff Semifinal/i,2,'Semifinals'],[/College Football Playoff National Championship/i,3,'National Championship']]};
function round(sp,note){for(const[re,r,name]of RULES[sp]||[]){const m=re.exec(String(note||''));if(m){const g=(m.slice(1).find(Boolean)||'');return{r,name,grp:g?g.replace(/^(East|West)ern$/i,'$1'):''}}}return null}
// ESPN's scoreboard events → the few fields a bracket needs
function games(j,sp){const out=[];for(const e of(j&&j.events)||[]){if(!e.season||+e.season.type!==3)continue;const c=(e.competitions&&e.competitions[0])||{};
  const note=((c.notes||[])[0]||{}).headline||'',R=round(sp,note);if(!R)continue;
  const tm=x=>{const t=x.team||{},rk=x.curatedRank&&x.curatedRank.current;return{id:String(t.id||x.id||''),abbr:t.abbreviation||'',name:t.shortDisplayName||t.displayName||t.location||'',loc:t.location||'',logo:t.logo||(t.logos&&t.logos[0]&&t.logos[0].href)||'',
   seed:sp==='cbb'&&rk&&rk<99?rk:null,score:x.score!=null&&x.score!==''?+x.score:null,win:!!x.winner}};
  const H=(c.competitors||[]).find(x=>x.homeAway==='home'),A=(c.competitors||[]).find(x=>x.homeAway==='away');if(!H||!A)continue;
  const st=(c.status&&c.status.type)||(e.status&&e.status.type)||{};
  out.push({id:String(e.id),t:e.date,r:R.r,rn:R.name,grp:R.grp,a:tm(A),h:tm(H),done:!!st.completed,state:st.state||'',detail:st.shortDetail||'',sum:(c.series&&c.series.summary)||''})}
 return out}
// games → rounds of matchups, each round ordered so the matchups that fed a later one sit next to each other
function build(list,sp){const by=new Map();
 for(const g of[...list].sort((x,y)=>Date.parse(x.t)-Date.parse(y.t))){const ids=[g.a.id,g.h.id].sort(),k=g.r+':'+ids.join('-');
  let m=by.get(k);if(!m){m={k,r:g.r,rn:g.rn,grp:g.grp,teams:new Map(),games:[],sum:''};by.set(k,m)}
  for(const t of[g.a,g.h]){const x=m.teams.get(t.id)||{...t,wins:0};if(t.seed)x.seed=t.seed;if(g.done&&t.win)x.wins++;m.teams.set(t.id,x)}
  m.games.push(g);if(g.sum)m.sum=g.sum}
 const all=[...by.values()].map(m=>{const T=[...m.teams.values()],one=m.games.length===1&&!m.sum,last=m.games[m.games.length-1];
  // a series is won at more than half of its length; one game by its winner
  const need=sp==='nba'||sp==='nhl'?4:sp==='mlb'?(m.r===0?2:m.r===1?3:4):1;
  let win=T.find(t=>t.wins>=need)||null;if(!win&&/wins? series|won series/i.test(m.sum)){const ab=m.sum.split(' ')[0];win=T.find(t=>t.abbr===ab)||null}
  if(!win&&need===1&&last&&last.done)win=T.find(t=>t.id===(last.a.win?last.a.id:last.h.win?last.h.id:''))||null;
  // the better seed (or the home side of the first game) on top
  const first=m.games[0],top=T.sort((x,y)=>(x.seed||99)-(y.seed||99)||((y.id===first.h.id)-(x.id===first.h.id)));
  return{...m,teams:top,one,win:win&&win.id,live:m.games.some(g=>g.state==='in')}});
 const R=[...new Set(all.map(m=>m.r))].sort((x,y)=>x-y);if(!R.length)return{rounds:[],champ:null};
 const cols=R.map(r=>({r,name:all.find(m=>m.r===r).rn,ms:all.filter(m=>m.r===r)}));
 // order from the last round back: each matchup's teams' earlier matchups, top team's first
 const gOrd=m=>['East','AFC','AL','South','West','NFC','NL','Midwest'].indexOf(m.grp);
 cols[cols.length-1].ms.sort((x,y)=>gOrd(x)-gOrd(y));
 for(let i=cols.length-2;i>=0;i--){const next=cols[i+1].ms,used=new Set(),ord=[];
  for(const m of next)for(const t of m.teams){const f=cols[i].ms.find(x=>!used.has(x)&&x.teams.some(y=>y.id===t.id));if(f){used.add(f);ord.push(f)}}
  const rest=cols[i].ms.filter(x=>!used.has(x)).sort((x,y)=>gOrd(x)-gOrd(y)||String(x.grp).localeCompare(String(y.grp)));
  cols[i].ms=[...ord,...rest]}
 const fin=cols[cols.length-1],top=SUPPORTED.includes(sp)?(sp==='cbb'?6:3):3,done=fin.r===top&&fin.ms.length===1&&fin.ms[0].win;
 const champ=done?fin.ms[0].teams.find(t=>t.id===fin.ms[0].win):null;
 return{rounds:cols,champ}}
// the bracket as HTML; teamUrl(id) links a team to its season page
function html(b,sp,o={}){if(!b||!b.rounds.length)return`<p class="po-none">${esc(o.empty||'No playoff games for this season.')}</p>`;
 const link=(t,inner)=>o.teamUrl&&t.id?`<a href="${esc(o.teamUrl(t.id))}" class="po-tn">${inner}</a>`:`<span class="po-tn">${inner}</span>`;
 const fmt=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric',timeZone:'America/Los_Angeles'});
 const card=m=>{const g0=m.games[0],gl=m.games[m.games.length-1];
  const sub=m.one?(gl.done?`Final${/OT|\//.test(gl.detail)?' '+esc(gl.detail.replace(/^Final\/?/,'')).trim():''} · ${fmt(gl.t)}`:gl.state==='in'?'Live':fmt(gl.t)):(m.sum?esc(m.sum):`${m.games.length} game${m.games.length>1?'s':''}`)+` · ${fmt(g0.t)}–${fmt(gl.t)}`;
  const tip=m.games.map((g,i)=>`${m.one?'':`G${i+1} `}${g.a.abbr} ${g.a.score??''} @ ${g.h.abbr} ${g.h.score??''}${g.done?'':' ('+g.detail+')'}`).join('\n');
  const row=t=>{const sc=m.one?(gl.a.id===t.id?gl.a.score:gl.h.score):t.wins,w=m.win===t.id,l=m.win&&!w;
   return`<div class="po-t${w?' w':''}${l?' l':''}">${t.logo?`<img src="${esc(t.logo)}" alt="" width="20" height="20" loading="lazy" onerror="this.style.visibility='hidden'">`:'<i></i>'}${t.seed?`<b class="po-sd">${t.seed}</b>`:''}${link(t,esc(sp==='cbb'||sp==='cfb'?t.loc||t.name:t.name||t.abbr))}<b class="po-sc">${sc==null?'':esc(sc)}</b></div>`};
  return`<div class="po-m${m.live?' live':''}" title="${esc(tip)}">${m.grp?`<span class="po-g">${esc(m.grp)}</span>`:''}${m.teams.map(row).join('')}<p class="po-s">${sub}</p></div>`};
 const champ=b.champ?`<p class="po-ch">${b.champ.logo?`<img src="${esc(b.champ.logo)}" alt="" width="28" height="28">`:''}<span>Champion</span> <b>${esc(b.champ.loc&&(sp==='cbb'||sp==='cfb')?b.champ.loc:b.champ.name)}</b></p>`:'';
 return`${champ}<div class="po" style="--n:${b.rounds.length}">${b.rounds.map((c,i)=>`<div class="po-col" style="--i:${i}"><h4>${esc(c.name)}</h4><div class="po-ms">${c.ms.map(card).join('')}</div></div>`).join('')}</div>`}
// fetch (cached: a finished postseason never changes, so it's kept in this browser for good)
async function load(sp,y,o={}){if(!SUPPORTED.includes(sp))return{rounds:[],champ:null};
 const K=`sa-po2-${sp}-${y}`,fin=o.final;if(fin){try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Array.isArray(c))return build(c,sp)}catch(e){}}
 const base=`https://site.api.espn.com/apis/site/v2/sports/${o.path}/scoreboard?limit=1000${sp==='cbb'?'&groups=100':sp==='cfb'?'&groups=80':''}&dates=`;
 // college football: ESPN's "week 999" of the postseason is the playoff itself (a month of December leaves games out)
 const qs=sp==='cfb'?[`${y}&seasontype=3&week=999`]:months(sp,y);
 const lists=await Promise.all(qs.map(async m=>{const r=await fetch(base+m);if(!r.ok)throw new Error('HTTP '+r.status);return games(await r.json(),sp)}));
 const seen=new Set(),list=lists.flat().filter(g=>!seen.has(g.id)&&seen.add(g.id));
 const b=build(list,sp);if(fin&&b.champ){try{localStorage.setItem(K,JSON.stringify(list))}catch(e){}}
 return b}
return{SUPPORTED,months,round,games,build,html,load}})();
if(typeof module!=='undefined')module.exports={PO};
