// Sports Algo: shared game loader (home page and the lab's Load a Game box).
// Reads ESPN's public scoreboard for a league and day and turns each game into
// {id, t, st, sd, a:{loc,name,abbr,c,alt,rank}, h:{...}, o:{prov,mlH,mlA,spH,spHo,spAo,tot,ov,un}, neutral}.
// Needs teams.js (team colors) and, optionally, slate.js (a saved day used when ESPN can't be reached).
const GL=(()=>{
const LEAGUES=[['cbb','CBB',"Men's College Basketball"],['cfb','CFB','College Football'],['nfl','NFL','NFL'],['nba','NBA','NBA'],['nhl','NHL','NHL']];
const NAME=Object.fromEntries(LEAGUES.map(([k,a])=>[k,a]));
const ESPN='https://site.api.espn.com/apis/site/v2/sports/';
const PATH={nba:'basketball/nba/scoreboard?',nfl:'football/nfl/scoreboard?',nhl:'hockey/nhl/scoreboard?',cbb:'basketball/mens-college-basketball/scoreboard?groups=50&limit=400&',cfb:'football/college-football/scoreboard?groups=80&limit=300&'};
const PROS=['nba','nfl','nhl'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=parseFloat(String(v??'').replace('−','-').replace(/^\+/,''));return isFinite(x)?x:NaN};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>ymd(new Date());
const shiftDay=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const dayLabel=s=>{const[y,m,d]=s.split('-').map(Number);const t=new Date(y,m-1,d),diff=Math.round((t-new Date(new Date().toDateString()))/864e5);
 const w=t.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});return diff===0?`Today, ${w}`:diff===1?`Tomorrow, ${w}`:diff===-1?`Yesterday, ${w}`:w};
// American odds text ("-218", "+180", "EVEN") to a probability; anything else (OFF, blank) is no line
const amP=v=>{const x=String(v??'').trim().toUpperCase();if(x==='EVEN'||x==='EV')return .5;const n=Number(x.replace('−','-'));if(!isFinite(n)||Math.abs(n)<100)return NaN;return n<0?-n/(100-n):100/(n+100)};
const amTxt=v=>{const p=amP(v);if(!isFinite(p))return '';const n=Number(String(v).replace('−','-'));return isFinite(n)?(n>0?'+'+n:'−'+Math.abs(n)):'EVEN'};
function parse(j){return(j.events||[]).map(e=>{const c=(e.competitions&&e.competitions[0])||{};
 const side=w=>{const x=(c.competitors||[]).find(t=>t.homeAway===w)||{},t=x.team||{},rk=x.curatedRank&&x.curatedRank.current;return{loc:t.location||'',name:t.name||t.shortDisplayName||'',abbr:t.abbreviation||'',c:t.color||'',alt:t.alternateColor||'',rank:rk&&rk<26?rk:null,score:x.score!=null&&x.score!==''?Number(x.score):null,win:!!x.winner}};
 const o=(c.odds||[])[0]||null;let L=null;
 if(o){const pick=(p,k,f)=>{const s=p&&p[k];if(!s)return null;const v=(s.close&&s.close[f])??(s.open&&s.open[f]);return v==null?null:String(v)};
  const ml=o.moneyline,ps=o.pointSpread,to=o.total,ho=o.homeTeamOdds||{},ao=o.awayTeamOdds||{},str=v=>v==null?null:String(v);
  L={prov:(o.provider&&o.provider.name)||'',mlH:pick(ml,'home','odds')??str(ho.moneyLine),mlA:pick(ml,'away','odds')??str(ao.moneyLine),
   spH:pick(ps,'home','line')??str(o.spread),spHo:pick(ps,'home','odds')??str(ho.spreadOdds),spAo:pick(ps,'away','odds')??str(ao.spreadOdds),
   tot:(pick(to,'over','line')||'').replace(/^[ou]/i,'')||str(o.overUnder),ov:pick(to,'over','odds')??str(o.overOdds),un:pick(to,'under','odds')??str(o.underOdds)}}
 const s=(e.status&&e.status.type)||{},stt=c.status||e.status||{};
 return{id:e.id,t:e.date,st:s.state||'pre',sd:s.shortDetail||'',clock:stt.displayClock||'',per:+stt.period||0,half:/HALFTIME/.test(String(s.name||'')),a:side('away'),h:side('home'),o:L,neutral:!!c.neutralSite}})}
const name=(t,sp)=>PROS.includes(sp)?(t.name||t.loc):(t.loc||t.name);
const sub=(t,sp)=>PROS.includes(sp)?t.loc:t.name;
// both colors for the chip: the stored team colors first, ESPN's colors from the schedule otherwise
function colors(t,sp){const f=typeof findTeam==='function'?findTeam(name(t,sp),sp)||findTeam(`${t.loc} ${t.name}`,sp):null;
 const hx=v=>v&&/^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():null;return f?[f.p,f.s]:[hx(t.c)||'#6e7581',hx(t.alt)||hx(t.c)||'#6e7581']}
// the color the lab should use for a team (dark colors swapped like teamColor does)
function teamHex(t,sp,other){const tc=typeof teamColor==='function'?(teamColor(name(t,sp),other,sp)||teamColor(`${t.loc} ${t.name}`,other,sp)):null;return tc||colors(t,sp)[0]}
const tm=iso=>{const d=new Date(iso);return isNaN(d)?'':d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const cache=new Map();
// one league and day; falls back to the saved slate for its day; throws when nothing is available
async function fetchDay(sp,date,signal,fresh){const key=sp+date;if(!fresh&&cache.has(key))return cache.get(key);
 let games,src;
 try{const r=await fetch(ESPN+PATH[sp]+'dates='+date.replace(/-/g,''),{signal});if(!r.ok)throw new Error('HTTP '+r.status);games=parse(await r.json());src='live'}
 catch(e){if(signal&&signal.aborted)throw e;
  if(typeof SLATE!=='undefined'&&SLATE.date===date&&SLATE[sp]){games=SLATE[sp];src='saved'}else throw e}
 const rk={in:0,pre:1,post:2};games=[...games].sort((x,y)=>(rk[x.st]??1)-(rk[y.st]??1)||String(x.t).localeCompare(String(y.t)));
 const out={games,src};cache.set(key,out);return out}
const srcText=src=>src==='live'?'Live from ESPN · lines from DraftKings':`Saved copy from ${typeof SLATE!=='undefined'?new Date(SLATE.saved).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'earlier'}: the live schedule can't be reached here`;
const offline=()=>`Couldn't reach ESPN's schedule. The published preview can't go online, so open the site from your folder to load live games${typeof SLATE!=='undefined'?`, or pick ${new Date(SLATE.date+'T12:00').toLocaleDateString([],{month:'short',day:'numeric'})} to see a saved slate`:''}.`;
const REG={nba:4,nfl:4,cfb:4,cbb:2,nhl:3};
// where a game is: pre, live, break (halftime, between periods), ot, final, delay
function phase(g,sp){const sd=String(g.sd||'');if(g.st==='post')return /postpon|cancel/i.test(sd)?'delay':'final';if(g.st!=='in')return /delay|postpon/i.test(sd)?'delay':'pre';
 if(/delay/i.test(sd))return 'delay';if(g.per>(REG[sp]||99)||/\bOT\b|overtime|shootout/i.test(sd))return 'ot';if(g.half||/halftime|^end of|intermission/i.test(sd))return 'break';return 'live'}
// a live game's status: "12:34 · 2nd", "Halftime", "End of 1st\"
function status(g){const sd=String(g.sd||'');if(g.half)return 'Halftime';if(/^end/i.test(sd))return sd;const m=sd.match(/^(.+?) - (.+)$/);return m?`${m[1]} · ${m[2]}`:sd}
// a price in the chosen odds format (prob / am / dec)
function fmtP(p,f){if(!(p>0&&p<1))return '';if(f==='am')return p>=.5?'−'+Math.round(100*p/(1-p)):'+'+Math.round(100*(1-p)/p);if(f==='dec')return(1/p).toFixed(2);return Math.round(p*100)+'¢'}
function card(g,sp,opt={}){const lv=opt.live||null,base=g.o||(opt.pre||null),o=base||{},sel=opt.sel===g.id,ph=phase(g,sp);
 const live=g.st==='in',post=g.st==='post',scored=(live||post)&&g.a.score!=null&&g.h.score!=null;
 // the line shown on each team's row: live moneyline while the game is on (DraftKings live, or Kalshi if it was read), the pregame one before
 const L=live&&lv?lv:o,mlA=amTxt(L.mlA),mlH=amTxt(L.mlH),pA=amP(L.mlA),pH=amP(L.mlH),kx=live&&!lv?opt.kx:null;
 const lab={live:'Live',ot:'OT',break:'Break',final:'Final',delay:'Delayed',pre:''}[ph];
 const when=live?`<span class="st st-${ph}"><i class="ldot" aria-hidden="true"></i>${ph==='live'||ph==='ot'?'Live · ':ph==='delay'?'Delayed · ':''}${esc(status(g))}</span>`:post?`<span class="st st-${ph}">${esc(/final/i.test(g.sd)?g.sd:'Final')}</span>`:`<span>${esc(tm(g.t))}</span>`;
 const row=(t,ml,fav,other,kp)=>{const[c1,c2]=colors(t,sp),lead=scored&&t.score>other.score,lose=post&&scored&&t.score<other.score;
  const price=live?(ml?`<span class="gm-ml gm-lv ${fav?'fav':'dog'}" title="Live moneyline">${esc(ml)}</span>`:kp?`<span class="gm-ml gm-lv ${kp>=.5?'fav':'dog'}" title="Kalshi price to buy now">${esc(fmtP(kp,opt.fmt))}</span>`:'<span class="gm-ml"></span>'):`<span class="gm-ml ${fav?'fav':'dog'}">${esc(ml||'')}</span>`;
  return `<div class="gm-t${scored?' sc':''}${lose?' lose':''}"><span class="chip"><i style="background:${esc(c1)}"></i><i style="background:${esc(c2)}"></i></span><span class="gm-n${opt.comp&&opt.comp(t,sp)?' gm-comp':''}">${t.rank?`<b>${t.rank}</b>`:''}${opt.mine&&opt.mine(t,sp)?'<i class="gm-star" title="One of your teams">★</i>':''}${opt.comp&&opt.comp(t,sp)?`<i class="gm-cup" title="Comp: ranked or top 4 in its conference"><svg class="cup" viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></i>`:''}${esc(name(t,sp))}${opt.tag&&opt.tag(t,sp)?`<em class="gm-seed">${esc(opt.tag(t,sp))}</em>`:''}<small>${esc(sub(t,sp)||'')}</small></span>${post?'':price}${scored?`<span class="gm-sc${lead?' lead':''}">${t.score}</span>`:''}</div>`};
 // spread and total text for a set of odds
 const lines=(x,full)=>{const b=[],sh=num(x.spH);
  if(isFinite(sh)){const fav=sh<0?g.h:sh>0?g.a:null,ln=Math.abs(sh),pr=amTxt(sh<0?x.spHo:x.spAo);b.push(fav?`<span>Spread <b>${esc(fav.abbr||name(fav,sp))} −${ln}</b>${pr&&full?` (${esc(pr)})`:''}</span>`:`<span>Spread <b>pick</b></span>`)}
  if(isFinite(num(x.tot)))b.push(`<span>Total <b>${esc(String(num(x.tot)))}</b>${amTxt(x.ov)&&full?` (o ${esc(amTxt(x.ov))} / u ${esc(amTxt(x.un))})`:''}</span>`);return b};
 const rows=[];const J=b=>b.join('<span aria-hidden="true">·</span>');
 if(live&&lv){rows.push(`<div class="gm-l gm-live"><span class="pre lv">Live</span>${J(lines(lv,true))||'<span>No live spread or total</span>'}<span class="src">${esc(lv.prov||'DraftKings live')}</span></div>`)}
 const pb=[];
 if(scored&&base){pb.push(`<span class="pre">Pregame</span>`);if(amTxt(o.mlA)||amTxt(o.mlH))pb.push(`<span>ML <b>${esc(g.a.abbr||name(g.a,sp))} ${esc(amTxt(o.mlA))}</b> / <b>${esc(g.h.abbr||name(g.h,sp))} ${esc(amTxt(o.mlH))}</b></span>`)}
 pb.push(...lines(o,!scored));
 if(!base)pb.push(`<span>${scored?'No pregame lines':'No lines posted yet'}</span>`);else if(o.prov&&!scored)pb.push(`<span>${esc(String(o.prov).replace('Draft Kings','DraftKings'))}</span>`);
 if(kx)pb.push('<span class="kxs">Live prices: Kalshi</span>');
 if(g.neutral)pb.push('<span>Neutral site</span>');
 rows.push(`<div class="gm-l">${J(pb)}</div>`);
 const act=opt.action||(sel?'Loaded':'Load');
 return `<button type="button" class="gm ph-${ph}${sel?' on':''}${live?' is-live':''}" data-id="${esc(g.id)}" data-s="${sp}" aria-label="Load ${esc(name(g.a,sp))} at ${esc(name(g.h,sp))}${scored?`, ${g.a.score} to ${g.h.score}`:''}${lab?`, ${lab}`:''}"><div class="gm-top">${when}<span>${opt.league?`<em class="lg">${NAME[sp]}</em> `:''}${esc(act)} ›</span></div>${row(g.a,mlA,pA>pH,g.h,kx&&kx.a)}${row(g.h,mlH,pH>pA,g.a,kx&&kx.h)}${rows.join('')}</button>`}
const matches=(g,q)=>!q||[g.a.loc,g.a.name,g.a.abbr,g.h.loc,g.h.name,g.h.abbr].some(x=>String(x).toLowerCase().includes(q));
// hand-off from the home page to the lab: the chosen game waits in localStorage for a few minutes
const PENDING='lll-pending';
const sendToLab=(sp,g,href='lab.html')=>{try{localStorage.setItem(PENDING,JSON.stringify({sp,g,at:Date.now()}))}catch(e){}location.href=href+'#loaded'};
const takePending=()=>{try{const v=JSON.parse(localStorage.getItem(PENDING)||'null');localStorage.removeItem(PENDING);if(v&&v.g&&PATH[v.sp]&&Date.now()-v.at<15*60e3)return v}catch(e){}return null};
const SUMMARY=sp=>ESPN+PATH[sp].split('/scoreboard')[0]+'/summary?event=';
// conference standings for the pro leagues: abbreviation -> {conf, seed}, from ESPN, kept for 6 hours
const ST_PATH={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl'};
function parseStandings(j){const out=new Map();
 const confs=[];const walk=n=>{if(!n)return;if(n.standings&&Array.isArray(n.standings.entries)&&n.standings.entries.length){confs.push(n);return}(n.children||[]).forEach(walk)};walk(j);
 for(const c of confs){const stat=(e,k)=>{const s=(e.stats||[]).find(x=>x.name===k||x.type===k.toLowerCase());return s&&isFinite(+s.value)?+s.value:NaN};
  const conf=String(c.abbreviation||c.shortName||c.name||'').replace(/ Conference$/,'');
  const es=c.standings.entries.slice().sort((a,b)=>{const sa=stat(a,'playoffSeed'),sb=stat(b,'playoffSeed');if(sa>0&&sb>0)return sa-sb;return(stat(b,'winPercent')||0)-(stat(a,'winPercent')||0)||(stat(b,'points')||0)-(stat(a,'points')||0)});
  es.forEach((e,i)=>{const t=e.team||{};if(t.abbreviation)out.set(t.abbreviation,{conf,seed:i+1,name:t.displayName||''})})}
 return out}
async function standings(sp){if(!ST_PATH[sp])return null;const K='sa-standings-'+sp;
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<6*36e5&&c.rows.length)return new Map(c.rows)}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/v2/sports/${ST_PATH[sp]}/standings`);if(!r.ok)throw new Error('HTTP '+r.status);const m=parseStandings(await r.json());
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),rows:[...m]}))}catch(e){}return m}
// ESPN's detailed odds for one game: DraftKings pregame and, once it starts, DraftKings live odds
const CORE={nba:'basketball/leagues/nba',nfl:'football/leagues/nfl',nhl:'hockey/leagues/nhl',cbb:'basketball/leagues/mens-college-basketball',cfb:'football/leagues/college-football'};
function parseOdds(j){const out={live:null,pre:null};const s=v=>v==null||v===''?null:String(v);
 for(const i of(j&&j.items)||[]){const name=String(i.provider&&i.provider.name||''),h=i.homeTeamOdds||{},a=i.awayTeamOdds||{};
  const o={prov:name.replace('Draft Kings','DraftKings').replace(/ - Live Odds$/i,' live'),mlH:s(h.moneyLine),mlA:s(a.moneyLine),spH:i.spread!=null?s(i.spread):null,spHo:s(h.spreadOdds),spAo:s(a.spreadOdds),tot:s(i.overUnder),ov:s(i.overOdds),un:s(i.underOdds)};
  if(/live/i.test(name)){if(!out.live)out.live=o}else if(!out.pre)out.pre=o}
 return out}
async function odds(sp,id,signal){if(!CORE[sp])return null;const r=await fetch(`https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/events/${id}/competitions/${id}/odds`,{cache:'no-store',signal});if(!r.ok)throw new Error('HTTP '+r.status);return parseOdds(await r.json())}
return{phase,parseOdds,odds,status,fmtP,parseStandings,standings,SUMMARY,LEAGUES,NAME,PROS,esc,num,ymd,today,shiftDay,dayLabel,amP,amTxt,parse,name,sub,colors,teamHex,tm,fetchDay,srcText,offline,card,matches,sendToLab,takePending}})();
if(typeof module!=='undefined')module.exports={GL};
