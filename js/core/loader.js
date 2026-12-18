// Sports Algo: shared game loader (home page and the lab's Load a Game box).
// Reads ESPN's public scoreboard for a league and day and turns each game into
// {id, t, st, sd, a:{loc,name,abbr,c,alt,rank}, h:{...}, o:{prov,mlH,mlA,spH,spHo,spAo,tot,ov,un}, neutral}.
// Needs teams.js (team colors) and, optionally, slate.js (a saved day used when ESPN can't be reached).
const GL=(()=>{
const LEAGUES=[['cbb','CBB',"Men's College Basketball"],['cfb','CFB','College Football'],['nfl','NFL','NFL'],['nba','NBA','NBA'],['nhl','NHL','NHL'],['mlb','MLB','MLB'],['mma','MMA','MMA: UFC, PFL and more']];
const NAME=Object.fromEntries(LEAGUES.map(([k,a])=>[k,a]));
const ESPN='https://site.api.espn.com/apis/site/v2/sports/';
const PATH={nba:'basketball/nba/scoreboard?',nfl:'football/nfl/scoreboard?',nhl:'hockey/nhl/scoreboard?',mlb:'baseball/mlb/scoreboard?',cbb:'basketball/mens-college-basketball/scoreboard?groups=50&limit=400&',cfb:'football/college-football/scoreboard?groups=80&limit=300&',mma:'mma/ufc/scoreboard?'}; // MMA reads three feeds (MMA_LG), see fetchMMA
const PROS=['nba','nfl','nhl','mlb'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=parseFloat(String(v??'').replace('−','-').replace(/^\+/,''));return isFinite(x)?x:NaN};
// NBA totals trade only at Kalshi strikes (Wesley 2026-12-18): even + .5 (218.5, 220.5), or the game's own ladder when given.
// With a side, the harder strike (Over 219.5 -> 220.5, Under 219.5 -> 218.5); with none, [below, above] ([x] if x is one).
// Same function as strikeOf in tools/mod-paper.js.
function strikeOf(x,side,ladder){x=+x;if(!isFinite(x))return NaN;const L=(ladder||[]).map(Number).filter(isFinite).sort((a,b)=>a-b);
 const up=L.length?L.find(s=>s>=x-1e-9):Math.ceil((x-.5)/2-1e-9)*2+.5,dn=L.length?[...L].reverse().find(s=>s<=x+1e-9):Math.floor((x-.5)/2+1e-9)*2+.5;
 if(/^o/i.test(side||''))return up!=null?up:NaN;if(/^u/i.test(side||''))return dn!=null?dn:NaN;return up===dn?[up]:[dn,up].filter(v=>v!=null)}
// an NBA total as it can be bought: "222.5", or "218.5/220.5" when the sportsbook line sits between two strikes
// (the game's Kalshi ladder when given, js/core/kalshi.js totalLadders; even + .5 until Kalshi lists the game)
const totTxt=(x,d=1,ladder)=>{const v=strikeOf(x,null,ladder);return Array.isArray(v)&&v.length?v.map(y=>y.toFixed(d)).join('/'):'—'};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>typeof ptKey==='function'?ptKey(Date.now()):ymd(new Date());
const shiftDay=(s,n)=>typeof ptShift==='function'?ptShift(s,n):(([y,m,d])=>ymd(new Date(y,m-1,d+n)))(s.split('-').map(Number));
const dayLabel=s=>{const[y,m,d]=s.split('-').map(Number);const t=new Date(y,m-1,d),diff=Math.round((t-new Date(new Date().toDateString()))/864e5);
 const w=t.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});return diff===0?`Today, ${w}`:diff===1?`Tomorrow, ${w}`:diff===-1?`Yesterday, ${w}`:w};
// American odds text ("-218", "+180", "EVEN") to a probability; anything else (OFF, blank) is no line
const amP=v=>{const x=String(v??'').trim().toUpperCase();if(x==='EVEN'||x==='EV')return .5;const n=Number(x.replace('−','-'));if(!isFinite(n)||Math.abs(n)<100)return NaN;return n<0?-n/(100-n):100/(n+100)};
const amTxt=v=>{const p=amP(v);if(!isFinite(p))return '';const n=Number(String(v).replace('−','-'));return isFinite(n)?(n>0?'+'+n:'−'+Math.abs(n)):'EVEN'};
// a team's overall record ("10-2", "23-4-3") from a scoreboard or summary competitor
const recOf=x=>{const L=(x&&(x.records||x.record))||[];const r=(Array.isArray(L)?L:[]).find(r=>r.type==='total'||r.name==='overall'||r.name==='All Splits')||L[0];return r?String(r.summary||r.displayValue||''):''};
function parse(j){return(j.events||[]).map(e=>{const c=(e.competitions&&e.competitions[0])||{};
 const side=w=>{const x=(c.competitors||[]).find(t=>t.homeAway===w)||{},t=x.team||{},rk=x.curatedRank&&x.curatedRank.current;return{id:t.id!=null?String(t.id):'',loc:t.location||'',name:t.name||t.shortDisplayName||'',abbr:t.abbreviation||'',c:t.color||'',alt:t.alternateColor||'',rank:rk&&rk<26?rk:null,score:x.score!=null&&x.score!==''?Number(x.score):null,win:!!x.winner,rec:recOf(x),logo:t.logo||''}};
 const o=(c.odds||[])[0]||null;let L=null;
 if(o){const pick=(p,k,f)=>{const s=p&&p[k];if(!s)return null;const v=(s.close&&s.close[f])??(s.open&&s.open[f]);return v==null?null:String(v)};
  const ml=o.moneyline,ps=o.pointSpread,to=o.total,ho=o.homeTeamOdds||{},ao=o.awayTeamOdds||{},str=v=>v==null?null:String(v);
  L={prov:(o.provider&&o.provider.name)||'',mlH:pick(ml,'home','odds')??str(ho.moneyLine),mlA:pick(ml,'away','odds')??str(ao.moneyLine),
   spH:pick(ps,'home','line')??str(o.spread),spHo:pick(ps,'home','odds')??str(ho.spreadOdds),spAo:pick(ps,'away','odds')??str(ao.spreadOdds),
   tot:(pick(to,'over','line')||'').replace(/^[ou]/i,'')||str(o.overUnder),ov:pick(to,'over','odds')??str(o.overOdds),un:pick(to,'under','odds')??str(o.underOdds)}}
 const s=(e.status&&e.status.type)||{},stt=c.status||e.status||{};
 // ESPN's note on the game ("CFP Quarterfinal - Rose Bowl Game", "Emirates NBA Cup - West Group B") and the season type (3 = postseason)
 const nt=[...(c.notes||[]),...(e.notes||[])].find(n=>n&&n.headline&&(!n.type||n.type==='event'))||[...(c.notes||[])].find(n=>n&&n.headline);
 const si=c.situation;
 return{id:e.id,t:e.date,st:s.state||'pre',sd:s.shortDetail||'',sit:si&&si.outs!=null?{outs:+si.outs||0,b:(si.onFirst?1:0)|(si.onSecond?2:0)|(si.onThird?4:0),balls:+si.balls||0,strikes:+si.strikes||0}:null,clock:stt.displayClock||'',per:+stt.period||0,half:/HALFTIME/.test(String(s.name||'')),a:side('away'),h:side('home'),o:L,neutral:!!c.neutralSite,note:nt?String(nt.headline):'',ssn:+((e.season&&e.season.type)||(c.season&&c.season.type)||0)||0,venue:(c.venue&&c.venue.fullName)||''}})}
// special games: the playoff, bowls, the NBA Cup, other playoffs and named events (tournaments, outdoor games)
// returns {k: cfp | bowl | cup | post | ev, full, short} or null for an ordinary game
function special(g,sp){const n=String(g&&g.note||'').trim(),post=g&&g.ssn===3;if(!n&&!post)return null;
 let k='ev';
 if(/college football playoff|\bCFP\b|national championship/i.test(n))k='cfp';
 else if(/\bbowl\b/i.test(n)&&(sp==='cfb'||sp==='nfl'&&/super bowl/i.test(n)))k=sp==='nfl'?'post':'bowl';
 else if(/\bNBA Cup\b|in-season tournament/i.test(n))k='cup';
 else if(post)k=sp==='cfb'?'bowl':'post';
 const full=n||{bowl:'Bowl game',post:sp==='cbb'?'Postseason':'Playoffs'}[k]||'Special game';
 const short=full.replace(/\s+(presented|powered|sponsored)\s+by\s+.*$/i,'').replace(/^.*?\b(NBA Cup)\b/i,'$1').replace(/College Football Playoff/i,'CFP').replace(/\s+-\s+/g,' · ').trim();
 return{k,full,short}}
const EV_IC={cfp:'<path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 bowl:'<ellipse cx="10" cy="10" rx="8" ry="5" transform="rotate(-35 10 10)" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.6 12.4l4.8-4.8M8.6 9.2l1.6 1.6M10 7.8l1.6 1.6M7.2 10.6l1.6 1.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
 cup:'<path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 post:'<path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 ev:'<path d="M4 18V2.5M4 3h11l-2.5 4L15 11H4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>'};
const evIcon=k=>`<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true">${EV_IC[k]||EV_IC.ev}</svg>`;
const evTag=(g,sp,cls='')=>{const x=special(g,sp);return x?`<em class="gm-ev ev-${x.k}${cls?' '+cls:''}" title="${esc(x.full)}">${evIcon(x.k)}<span>${esc(x.short)}</span></em>`:''};
// ---------- Game of the Day: the most competitive game in each league ----------
// A game counts only if at least one team is Comp (ranked in college, top 4 in its conference in the pros).
// Score: how strong the two teams are (rank or conference place; record otherwise) plus how close the line is.
// Each league gets 1 (college: up to 2). A game with two Comp teams is always one, past that limit.
const GOTD_MAX={cbb:2,cfb:2};
function wpct(rec){const p=String(rec||'').split('-').map(Number);if(p.length<2||p.some(x=>!isFinite(x)))return NaN;const g=p.reduce((a,b)=>a+b,0);return g?p[0]/g:NaN}
function gotd(games,sp,o={}){const comp=o.comp||(()=>false),place=o.place||(()=>null);
 const str=t=>{if(comp(t,sp)){if(t.rank)return 1+(26-t.rank)/25;const s=place(t,sp);return 1+(isFinite(s)?Math.max(0,1-(s-1)/8):.5)}const w=wpct(t.rec);return isFinite(w)?w*.8:.3};
 const close=g=>{const L=g.o||{},a=amP(L.mlA),h=amP(L.mlH);if(isFinite(a)&&isFinite(h)&&a+h>0)return 1-Math.abs(a-h)/(a+h);const s=Math.abs(num(L.spH));return isFinite(s)?Math.max(0,1-s/20):.5};
 const rows=(games||[]).filter(g=>g&&g.a&&g.h&&!/postpon|cancel/i.test(String(g.sd||''))).map(g=>{const n=(comp(g.a,sp)?1:0)+(comp(g.h,sp)?1:0);return{g,n,v:str(g.a)+str(g.h)+.8*close(g)}}).filter(x=>x.n>0);
 rows.sort((x,y)=>y.n-x.n||y.v-x.v||String(x.g.t).localeCompare(String(y.g.t)));
 const lim=GOTD_MAX[sp]||1,out=rows.filter(x=>x.n===2);for(const x of rows){if(out.length>=lim)break;if(!out.includes(x))out.push(x)}
 return out.map(x=>({g:x.g,both:x.n===2,v:x.v}))}
const name=(t,sp)=>PROS.includes(sp)?(t.name||t.loc):(t.loc||t.name);
const sub=(t,sp)=>PROS.includes(sp)?t.loc:t.name;
// both colors for the chip: the stored team colors first, ESPN's colors from the schedule otherwise
function colors(t,sp){if(sp==='mma'){const hx=v=>v&&/^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():'#6e7581';return[hx(t.c),hx(t.alt)]}const f=typeof findTeam==='function'?findTeam(name(t,sp),sp)||findTeam(`${t.loc} ${t.name}`,sp):null;
 const hx=v=>v&&/^[0-9a-f]{6}$/i.test(v)?'#'+v.toLowerCase():null;return f?[f.p,f.s]:[hx(t.c)||'#6e7581',hx(t.alt)||hx(t.c)||'#6e7581']}
// the color the lab should use for a team (dark colors swapped like teamColor does)
function teamHex(t,sp,other){const tc=typeof teamColor==='function'?(teamColor(name(t,sp),other,sp)||teamColor(`${t.loc} ${t.name}`,other,sp)):null;return tc||colors(t,sp)[0]}
const tm=iso=>{const d=new Date(iso);return isNaN(d)?'':d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};

// ---------- MMA ----------
// ESPN files fights under ufc, pfl and other (Cage Warriors, PFL's regional shows…). Each event is a card of fights;
// each fight becomes one "game": id "<feed>-<event id>-<fight id>", h = the red corner (ESPN's order 1), a = blue.
// A fighter is {loc: full name, name: country, abbr: last-name code}. score is 1 for the winner once it's over
// (0 and 0 for a draw or no contest); x says how it ended: {end: rounds elapsed (2.37 = 1:51 into round 3),
// dec: went to the judges, nc: no contest, how: "KO/TKO · R2 1:51"}. ESPN's clock is time elapsed in the round.
const MMA_LG=['ufc','pfl','other'],MMA_RED='c8102e',MMA_BLUE='1f4fd8';
const strip=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'');
const mmaCode=n=>{const w=strip(n).toUpperCase().replace(/[^A-Z ]/g,'').trim().split(/\s+/);return(w[w.length-1]||'').slice(0,3)};
const mmaLeft=sec=>{const l=Math.max(0,300-(+sec||0));return`${Math.floor(l/60)}:${String(Math.round(l%60)).padStart(2,'0')}`};
function mmaHow(c,R){const st=(c.status&&c.status.type)||{},per=+(c.status&&c.status.period)||0,sec=+(c.status&&c.status.clock)||0,dc=String(c.status&&c.status.displayClock||'');
 const T=(c.details||[]).map(d=>String(d.type&&d.type.text||'')),w=T.find(t=>/winner/i.test(t))||'',txt=`${w} ${st.description||''} ${st.detail||''}`;
 const nc=/no contest|overturned/i.test(txt),draw=/\bdraw\b/i.test(txt);
 const m=/kotko|ko\/tko|\bko\b|\btko\b/i.test(w)?'KO/TKO':/submission/i.test(w)?'Submission':/decision/i.test(w)?'Decision':/disqualif|\bdq\b/i.test(w)?'DQ':nc?'No contest':draw?'Draw':'';
 const dec=m==='Decision'||(m===''||m==='Draw')&&per>=R&&sec>=299,end=dec?R:Math.max(0,per-1)+Math.min(300,sec)/300;
 return{end,dec,nc,draw,method:m||(dec?'Decision':''),how:dec?'Decision':`${m||'Finish'} · R${per} ${dc}`}}
function parseMMA(j,feed){const out=[];
 for(const e of j.events||[]){const comps=e.competitions||[];
  comps.forEach((c,i)=>{const st=(c.status&&c.status.type)||{},R=+(c.format&&c.format.regulation&&c.format.regulation.periods)||3,post=st.state==='post';
   const f=o=>{const x=(c.competitors||[]).find(k=>+k.order===o)||(c.competitors||[])[o-1]||{},a=x.athlete||{};
    return{id:x.id!=null?String(x.id):'',loc:a.displayName||a.fullName||'',name:(a.flag&&a.flag.alt)||'',abbr:mmaCode(a.displayName||a.fullName),short:a.shortName||'',c:o===1?MMA_RED:MMA_BLUE,alt:o===1?MMA_RED:MMA_BLUE,rank:null,score:post?(x.winner?1:0):null,win:!!x.winner,rec:recOf(x),logo:(a.headshot&&a.headshot.href)||(x.id?`https://a.espncdn.com/i/headshots/mma/players/full/${x.id}.png`:'')}};
   const lg=feed==='ufc'?'UFC':feed==='pfl'||/^pfl\b/i.test(e.name||'')?'PFL':/^cage warriors/i.test(e.name||'')?'Cage Warriors':'MMA';
   const per=+(c.status&&c.status.period)||0,sec=+(c.status&&c.status.clock)||0,x=post?mmaHow(c,R):null,live=st.state==='in';
   out.push({id:`${feed}-${e.id}-${c.id}`,t:c.date||c.startDate||e.date,st:st.state||'pre',sd:live?`R${per} · ${mmaLeft(sec)} left`:post?(x&&x.how?`Final · ${x.how}`:'Final'):st.shortDetail||'',
    clock:live?mmaLeft(sec):'',per,half:/end of round|between rounds/i.test(String(st.detail||st.description||'')),a:f(2),h:f(1),o:null,neutral:false,
    note:e.name||'',ssn:0,venue:(c.venue&&c.venue.fullName)||'',mma:{feed,ev:String(e.id),cid:String(c.id),lg,R,wc:(c.type&&c.type.abbreviation)||'',slot:i,n:comps.length,main:i===comps.length-1,co:i===comps.length-2,x}})})}
 return out}
// DraftKings' fight odds from ESPN: moneylines, the rounds total and how each fighter wins
const MO=new Map();
async function mmaOdds(g,signal){const m=g&&g.mma;if(!m)return null;const k=m.cid,c=MO.get(k);if(c&&Date.now()-c.at<10*60e3)return c.o;
 const r=await fetch(`https://sports.core.api.espn.com/v2/sports/mma/leagues/${m.feed}/events/${m.ev}/competitions/${m.cid}/odds`,{signal});if(!r.ok)throw new Error('HTTP '+r.status);
 const j=await r.json(),i=((j&&j.items)||[]).find(x=>!/live/i.test(String(x.provider&&x.provider.name||'')))||((j&&j.items)||[])[0];let o=null;
 if(i){const idOf=x=>String((x&&x.athlete&&x.athlete.$ref||'').match(/athletes\/(\d+)/)?.[1]||''),H=i.homeAthleteOdds||{},A=i.awayAthleteOdds||{},s=v=>v==null||v===''?null:String(v);
  // ESPN's home and away don't always follow the corners: line them up by fighter id
  const flip=idOf(H)&&idOf(H)===g.a.id,hh=flip?A:H,aa=flip?H:A,vm=x=>{const v=(x.current||x.close||x.open||{}).victoryMethod||{},am=k=>v[k]&&s(v[k].american);return{ko:am('koTkoDq'),sub:am('submission'),dec:am('points')}};
  o={prov:String(i.provider&&i.provider.name||'DraftKings').replace('Draft Kings','DraftKings'),mlH:s(hh.moneyLine),mlA:s(aa.moneyLine),tot:s(i.overUnder),ov:s(i.overOdds),un:s(i.underOdds),vmH:vm(hh),vmA:vm(aa)}}
 MO.set(k,{at:Date.now(),o});return o}
async function fetchMMA(date,signal){const[y,mo,d]=date.split('-').map(Number),D=n=>{const t=new Date(Date.UTC(y,mo-1,d+n));return`${t.getUTCFullYear()}${String(t.getUTCMonth()+1).padStart(2,'0')}${String(t.getUTCDate()).padStart(2,'0')}`};
 const day=iso=>typeof ptKey==='function'?ptKey(iso):ymd(new Date(iso));let ok=0;
 const lists=await Promise.all(MMA_LG.map(async f=>{try{const r=await fetch(`${ESPN}mma/${f}/scoreboard?dates=${D(-1)}-${D(1)}`,{signal});if(!r.ok)return[];ok++;return parseMMA(await r.json(),f)}catch(e){if(signal&&signal.aborted)throw e;return[]}}));
 if(!ok)throw new Error('ESPN MMA feeds unreachable');
 const seen=new Set(),games=lists.flat().filter(g=>day(g.t)===date&&!seen.has(g.mma.cid)&&seen.add(g.mma.cid));
 // odds for each fight, a few at a time
 let k=0;await Promise.all(Array.from({length:6},async()=>{while(k<games.length){const g=games[k++];try{g.o=await mmaOdds(g,signal)}catch(e){if(signal&&signal.aborted)throw e}}}));
 return games}
// one fight's state now: {state, final, period, clock (left in the round), as, hs, x, rounds, teams}; null if not found
async function mmaFight(id,t){const[feed,ev,cid]=String(id).split('-');if(!cid)return null;const base=Date.parse(t)||Date.now();
 const d=n=>{const x=new Date(base+n*864e5);return`${x.getUTCFullYear()}${String(x.getUTCMonth()+1).padStart(2,'0')}${String(x.getUTCDate()).padStart(2,'0')}`};
 const r=await fetch(`${ESPN}mma/${feed}/scoreboard?dates=${d(-1)}-${d(1)}`,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
 const g=parseMMA(await r.json(),feed).find(x=>x.mma.cid===cid);if(!g)return null;const fin=g.st==='post'&&!/postpon|cancel/i.test(g.sd);
 return{g,state:g.st,final:fin,period:g.per,clock:g.clock,as:fin?(g.a.win?1:0):NaN,hs:fin?(g.h.win?1:0):NaN,x:fin?g.mma.x:null,rounds:g.mma.R,between:g.half,teams:{a:g.a,h:g.h}}}
// ---------- Kalshi fight markets (Robinhood lists the same ones) ----------
// Kalshi names fights by its own spelling of the fighters (often longer: "Alex Sandro Silva Pereira"), so a fight is
// matched by last names, within a day of the fight. The event's title gives Robinhood's page name.
const KXF={at:0,list:null,busy:null},KAPI='https://api.elections.kalshi.com/trade-api/v2';
const toks=n=>strip(n).toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>1);
const fScore=(espn,kal)=>{const a=toks(espn),b=new Set(toks(kal));if(!a.length)return 0;return(b.has(a[a.length-1])?2:0)+(a.length>1&&b.has(a[0])?1:0)};
async function kxFights(fresh){if(!fresh&&KXF.list&&Date.now()-KXF.at<5*60e3)return KXF.list;if(KXF.busy)return KXF.busy;
 KXF.busy=(async()=>{const all=[],dist=new Map();for(const ser of['KXUFCFIGHT','KXMMAFIGHT','KXUFCDISTANCE','KXMMADISTANCE']){const isD=/DISTANCE/.test(ser);let cur='';for(let i=0;i<4;i++){try{const r=await fetch(`${KAPI}/events?series_ticker=${ser}&status=open&with_nested_markets=true&limit=200${cur?'&cursor='+encodeURIComponent(cur):''}`);if(!r.ok)break;const j=await r.json();
   for(const e of j.events||[]){const mk=(e.markets||[]).map(m=>({ticker:m.ticker,name:m.yes_sub_title||'',ask:+m.yes_ask_dollars||(+m.yes_ask>0?m.yes_ask/100:NaN),bid:+m.yes_bid_dollars||(+m.yes_bid>0?m.yes_bid/100:NaN),no:+m.no_ask_dollars||(+m.no_ask>0?m.no_ask/100:NaN)}));
    // go-the-distance events share the fight's code: KXUFCDISTANCE-26DEC12OLILOP ↔ KXUFCFIGHT-26DEC12OLILOP
    if(isD){if(mk[0])dist.set(e.event_ticker.split('-').slice(1).join('-'),mk[0])}else all.push({ser,ev:e.event_ticker,title:e.title||'',sub:e.sub_title||'',markets:mk})}cur=j.cursor;if(!cur)break}catch(e){break}}}
  for(const f of all)f.dist=dist.get(f.ev.split('-').slice(1).join('-'))||null;
  KXF.list=all;KXF.at=Date.now();KXF.busy=null;return all})();return KXF.busy}
const MON3=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const kxDay=(iso,n)=>{const p=etParts(Date.parse(iso)+n*864e5);return String(p.year).slice(2)+String(p.month).toUpperCase().slice(0,3)+p.day};
// {ser, ev, title, h:{ticker,name,ask,bid}, a:{...}} for a fight, or null
function kxMatch(list,g){if(!list||!g||!g.t)return null;const days=[0,-1,1].map(n=>kxDay(g.t,n));let best=null,bs=0;
 for(const e of list){const d=e.ev.split('-')[1]||'';if(!days.some(x=>d.startsWith(x)))continue;let hm=null,am=null,hs=0,as=0;
  for(const m of e.markets){const h=fScore(g.h.loc,m.name),a=fScore(g.a.loc,m.name);if(h>hs){hs=h;hm=m}if(a>as){as=a;am=m}}
  if(hm&&am&&hm!==am&&hs>=2&&as>=2&&hs+as>bs){bs=hs+as;best={ser:e.ser,ev:e.ev,title:e.title,h:hm,a:am,dist:e.dist||null}}}
 return best}
async function mmaKalshi(g,fresh){try{return kxMatch(await kxFights(fresh),g)}catch(e){return null}}
const mmaKxCached=g=>KXF.list?kxMatch(KXF.list,g):null;
// a live fight for Live Picks and the recorder: its state the way SCAN reads it, and Kalshi's prices to buy now
// (each fighter's YES, go the distance YES and NO) as the live lines; pre = DraftKings' pregame odds from ESPN
async function mmaLive(g,fresh){const r={state:g.st,final:g.st==='post',period:g.per,clock:g.clock,between:g.half,rounds:g.mma&&g.mma.R||3,hs:0,as:0,mma:true};
 const k=await mmaKalshi(g,fresh),ok=p=>p>0&&p<1?p:NaN;if(!k)return{r,lo:null};
 const live={prov:'Kalshi',mlH:ok(k.h.ask),mlA:ok(k.a.ask),dsY:k.dist?ok(k.dist.ask):NaN,dsN:k.dist?ok(k.dist.no):NaN};
 return{r,lo:{pre:g.o||null,live:isFinite(live.mlH)||isFinite(live.mlA)?live:null},k}}
function mmaLinks(g){const k=mmaKxCached(g);if(!k)return{robinhood:null,polymarket:null,kalshi:{url:`https://kalshi.com/markets/${String(g.mma&&g.mma.feed==='ufc'?'KXUFCFIGHT':'KXMMAFIGHT').toLowerCase()}`,sure:false}};
 const p=etParts(g.t),slug=slugRH(k.title);
 return{robinhood:{url:`https://robinhood.com/us/en/prediction-markets/mma/events/${slug}-${String(p.month).toLowerCase()}-${p.day}-${p.year}/`,sure:true},polymarket:null,
  kalshi:{url:`https://kalshi.com/markets/${k.ser.toLowerCase()}/${slug||'fight'}/${k.ev.toLowerCase()}`,sure:true}}}
const cache=new Map();
// one league and day; falls back to the saved slate for its day; throws when nothing is available.
// College football's scoreboard answers with the whole week (bowl season: games days away), so it keeps only that day's games (Pacific) and any live one.
async function fetchDay(sp,date,signal,fresh){const key=sp+date;if(!fresh&&cache.has(key))return cache.get(key);
 let games,src;
 try{if(sp==='mma')games=await fetchMMA(date,signal);else{const r=await fetch(ESPN+PATH[sp]+'dates='+date.replace(/-/g,''),{signal});if(!r.ok)throw new Error('HTTP '+r.status);games=parse(await r.json());if(sp==='cfb')games=games.filter(g=>g.st==='in'||!g.t||(typeof ptKey==='function'?ptKey(g.t):ymd(new Date(g.t)))===date)}src='live'}
 catch(e){if(signal&&signal.aborted)throw e;
  if(typeof SLATE!=='undefined'&&SLATE.date===date&&SLATE[sp]){games=SLATE[sp];src='saved'}else throw e}
 const rk={in:0,pre:1,post:2};games=[...games].sort((x,y)=>(rk[x.st]??1)-(rk[y.st]??1)||String(x.t).localeCompare(String(y.t))||(y.mma?y.mma.slot:0)-(x.mma?x.mma.slot:0));
 const out={games,src};cache.set(key,out);return out}
const srcText=src=>src==='live'?'Live from ESPN · lines from DraftKings':`Saved copy from ${typeof SLATE!=='undefined'?new Date(SLATE.saved).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'earlier'}: the live schedule can't be reached here`;
const offline=()=>`Couldn't reach ESPN's schedule. The published preview can't go online, so open the site from your folder to load live games${typeof SLATE!=='undefined'?`, or pick ${new Date(SLATE.date+'T20:00Z').toLocaleDateString([],{month:'short',day:'numeric'})} to see a saved slate`:''}.`;
const REG={nba:4,nfl:4,cfb:4,cbb:2,nhl:3,mlb:9};
// where a game is: pre, live, break (halftime, between periods), ot, final, delay
function phase(g,sp){const sd=String(g.sd||'');if(g.st==='post')return /postpon|cancel/i.test(sd)?'delay':'final';if(g.st!=='in')return /delay|postpon/i.test(sd)?'delay':'pre';
 if(/delay/i.test(sd))return 'delay';if(g.per>(REG[sp]||99)||/\bOT\b|overtime|shootout/i.test(sd)){if(sp==='mlb'&&/^(mid|end)\s+\d/i.test(sd))return 'break';return 'ot'}if(g.half||/halftime|^end of|intermission|^(mid|end)\s+\d/i.test(sd))return 'break';return 'live'}
// a live game's status: "12:34 · 2nd", "Halftime", "End of 1st\"
function status(g){const sd=String(g.sd||'');if(g.half)return 'Halftime';if(/^end/i.test(sd))return sd;const m=sd.match(/^(.+?) - (.+)$/);return m?`${m[1]} · ${m[2]}`:sd}
// a price in the chosen odds format (prob / am / dec)
function fmtP(p,f){if(!(p>0&&p<1))return '';if(f==='am')return p>=.5?'−'+Math.round(100*p/(1-p)):'+'+Math.round(100*(1-p)/p);if(f==='dec')return(1/p).toFixed(2);return Math.round(p*100)+'¢'}
// a flame: Game of the Day
const GOTD_IC='<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M10 18c3.6 0 6-2.4 6-5.6 0-3.3-2.4-5.2-3.4-8.4-.3 2-1.3 3.2-2.3 3.8C10 5.5 8.6 3.3 6.6 2c.4 3-1 4.6-2 6.3A6 6 0 0 0 4 12.4C4 15.6 6.4 18 10 18z" fill="currentColor"/></svg>';
// baseball: the runners (a diamond of bases, filled when occupied) and the outs (dots)
function bbSit(t){if(!t)return'';const b=t.b|0,base=(x,y,on)=>`<rect x="${x}" y="${y}" width="6.4" height="6.4" rx="1" transform="rotate(45 ${x+3.2} ${y+3.2})" class="${on?'on':''}"/>`;
 return `<span class="bb-sit" title="${[b&1?'1st':'',b&2?'2nd':'',b&4?'3rd':''].filter(Boolean).join(', ')||'Bases empty'} · ${t.outs} out${t.outs===1?'':'s'}"><svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">${base(8.8,1,b&2)}${base(15.6,7.6,b&1)}${base(2,7.6,b&4)}</svg><i class="bb-outs" aria-hidden="true">${[0,1,2].map(i=>`<b class="${i<t.outs?'on':''}"></b>`).join('')}</i></span>`}
function card(g,sp,opt={}){if(sp==='mma')return cardMMA(g,opt);
 // comp mark on every page: the page's own test, else the shared one (js/shared/comp.js)
 if(!opt.comp&&typeof COMP!=='undefined')opt=Object.assign({},opt,{comp:(t,s)=>COMP.is(s,t)});const lv=opt.live||null,base=g.o||(opt.pre||null),o=base||{},sel=opt.sel===g.id,ph=phase(g,sp);
 const live=g.st==='in',post=g.st==='post',scored=(live||post)&&g.a.score!=null&&g.h.score!=null;
 // the line shown on each team's row: live moneyline while the game is on (DraftKings live, or Kalshi if it was read), the pregame one before
 // a moneyline of −1000 or longer says the game is over: both sides show a dash
 const L=live&&lv?lv:o,gone=num(L.mlA)<=-1000||num(L.mlH)<=-1000,mlA=gone?'—':amTxt(L.mlA),mlH=gone?'—':amTxt(L.mlH),pA=amP(L.mlA),pH=amP(L.mlH),kx=live&&!lv?opt.kx:null;
 const lab={live:'Live',ot:'OT',break:'Break',final:'Final',delay:'Delayed',pre:''}[ph];
 const when=live?`<span class="st st-${ph}"><i class="ldot" aria-hidden="true"></i>${ph==='live'||ph==='ot'?'Live · ':ph==='delay'?'Delayed · ':''}${esc(status(g))}${sp==='mlb'&&ph!=='break'?bbSit(g.sit):''}</span>`:post?`<span class="st st-${ph}">${esc(/final/i.test(g.sd)?g.sd:'Final')}</span>`:`<span>${esc(tm(g.t))}</span>`;
 const row=(t,ml,fav,other,kp)=>{const[c1,c2]=colors(t,sp),lead=scored&&t.score>other.score,lose=post&&scored&&t.score<other.score;
  const price=live?(ml?`<span class="gm-ml gm-lv ${fav?'fav':'dog'}" title="Live moneyline">${esc(ml)}</span>`:kp?`<span class="gm-ml gm-lv ${kp>=.5?'fav':'dog'}" title="Kalshi price to buy now">${esc(fmtP(kp,opt.fmt))}</span>`:'<span class="gm-ml"></span>'):`<span class="gm-ml ${fav?'fav':'dog'}">${esc(ml||'')}</span>`;
  return `<div class="gm-t${scored?' sc':''}${lose?' lose':''}"><span class="chip"><i style="background:${esc(c1)}"></i><i style="background:${esc(c2)}"></i></span><span class="gm-n${opt.comp&&opt.comp(t,sp)?' gm-comp':''}">${t.rank?`<b>${t.rank}</b>`:''}${opt.mine&&opt.mine(t,sp)?'<i class="gm-star" title="One of your teams">★</i>':''}${esc(name(t,sp))}${opt.comp&&opt.comp(t,sp)?'<em class="c2c" title="Comp: ranked or top 4 in its conference">C</em>':''}${t.rec?`<span class="gm-rec">${esc(t.rec)}</span>`:''}${opt.tag&&opt.tag(t,sp)?`<em class="gm-seed">${esc(opt.tag(t,sp))}</em>`:''}<small>${esc(sub(t,sp)||'')}</small></span>${post?'':price}${scored?`<span class="gm-sc${lead?' lead':''}">${t.score}</span>`:''}</div>`};
 // spread and total text for a set of odds
 const lines=(x,full)=>{const b=[],sh=num(x.spH);
  if(isFinite(sh)){const fav=sh<0?g.h:sh>0?g.a:null,ln=Math.abs(sh),pr=amTxt(sh<0?x.spHo:x.spAo);b.push(fav?`<span>Spread <b>${esc(fav.abbr||name(fav,sp))} −${ln}</b>${pr&&full?` (${esc(pr)})`:''}</span>`:`<span>Spread <b>pick</b></span>`)}
  // NBA: only Kalshi strikes (a sportsbook 219.5 shows as 218.5/220.5, without the book's prices, which are for 219.5)
  if(isFinite(num(x.tot))){const nba=sp==='nba',T=nba?totTxt(num(x.tot)):String(num(x.tot)),own=!nba||strikeOf(num(x.tot)).length===1;
   b.push(`<span>Total <b>${esc(T)}</b>${own&&amTxt(x.ov)&&full?` (o ${esc(amTxt(x.ov))} / u ${esc(amTxt(x.un))})`:''}</span>`)}return b};
 const rows=[];const J=b=>b.join('<span aria-hidden="true">·</span>');
 if(live&&lv){rows.push(`<div class="gm-l gm-live"><span class="pre lv">Live</span>${J(lines(lv,true))||'<span>No live spread or total</span>'}<span class="src">${esc(lv.prov||'DraftKings live')}</span></div>`)}
 const pb=[];
 if(scored&&base){pb.push(`<span class="pre">Pregame</span>`);if(amTxt(o.mlA)||amTxt(o.mlH))pb.push(`<span>ML <b>${esc(g.a.abbr||name(g.a,sp))} ${esc(amTxt(o.mlA))}</b> / <b>${esc(g.h.abbr||name(g.h,sp))} ${esc(amTxt(o.mlH))}</b></span>`)}
 pb.push(...lines(o,!scored));
 if(!base)pb.push(`<span>${scored?'No pregame lines':'No lines posted yet'}</span>`);else if(o.prov&&!scored)pb.push(`<span>${esc(String(o.prov).replace('Draft Kings','DraftKings'))}</span>`);
 if(kx)pb.push('<span class="kxs">Live prices: Kalshi</span>');
 if(g.neutral)pb.push('<span>Neutral site</span>');
 const bet=opt.bet&&opt.bet(sp,g.id);if(bet)pb.push(`<em class="gm-betn" title="You have ${bet} bet${bet>1?'s':''} on this game">${bet} bet${bet>1?'s':''}</em>`);
 rows.push(`<div class="gm-l">${J(pb)}</div>`);
 const act=opt.action||(sel?'Loaded':'Load');
 const fol=isFollowed(sp,g.id);
 return `<div class="gm-w"><button type="button" class="gm ph-${ph}${opt.gotd?' gotd':''}${sel?' on':''}${live?' is-live':''}${fol?' fol':''}" data-id="${esc(g.id)}" data-s="${sp}" aria-label="Load ${esc(name(g.a,sp))} at ${esc(name(g.h,sp))}${scored?`, ${g.a.score} to ${g.h.score}`:''}${lab?`, ${lab}`:''}"><div class="gm-top"><span class="gm-tl">${when}${opt.gotd?`<em class="gm-gotd" title="Game of the Day: the most competitive ${NAME[sp]} game${opt.gotd==='both'?' (both teams are Comp)':''}. Followed for you; tap the star to unfollow.">${GOTD_IC}<span>Game of the Day</span></em>`:''}${evTag(g,sp)}</span><span class="gm-act">${opt.league?`<em class="lg">${NAME[sp]}</em> `:''}${esc(act)} ›</span></div>${row(g.a,mlA,pA>pH,g.h,kx&&kx.a)}${row(g.h,mlH,pH>pA,g.a,kx&&kx.h)}${rows.join('')}</button><button type="button" class="gm-fol" data-fol="${sp}:${esc(g.id)}" aria-pressed="${fol}" aria-label="${fol?'Unfollow':'Follow'} ${esc(name(g.a,sp))} at ${esc(name(g.h,sp))}" title="${fol?'Following: click to unfollow':'Follow this game'}">${fol?'★':'☆'}</button></div>`}

// a fight's card: the two fighters (red corner below, like a home team), the round and clock while it's on, how it
// ended once it's over, and DraftKings' moneylines, rounds total and method prices before it
function cardMMA(g,opt={}){const sp='mma',m=g.mma||{},o=g.o||{},sel=opt.sel===g.id,ph=phase(g,sp),live=g.st==='in',post=g.st==='post',lv=opt.live||null;
 const L=live&&lv?lv:o,gone=num(L.mlA)<=-1000||num(L.mlH)<=-1000,mlA=gone?'—':amTxt(L.mlA),mlH=gone?'—':amTxt(L.mlH),pA=amP(L.mlA),pH=amP(L.mlH),kx=live&&!lv?opt.kx:null;
 const lab={live:'Live',ot:'Live',break:'Between rounds',final:'Final',delay:'Delayed',pre:''}[ph];
 const when=live?`<span class="st st-${ph}"><i class="ldot" aria-hidden="true"></i>${g.half?'Between rounds':`Live · ${esc(g.sd)}`}</span>`:post?`<span class="st st-final">Final</span>`:`<span>${esc(tm(g.t))}</span>`;
 const slot=m.main?'Main event':m.co?'Co-main':'';
 const row=(t,ml,fav,kp)=>{const won=post&&t.win,lost=post&&!t.win&&(g.a.win||g.h.win);
  const price=post?'':live?(ml?`<span class="gm-ml gm-lv ${fav?'fav':'dog'}" title="Live moneyline">${esc(ml)}</span>`:kp?`<span class="gm-ml gm-lv ${kp>=.5?'fav':'dog'}" title="Kalshi price to buy now">${esc(fmtP(kp,opt.fmt))}</span>`:'<span class="gm-ml"></span>'):`<span class="gm-ml ${fav?'fav':'dog'}">${esc(ml||'')}</span>`;
  return `<div class="gm-t${post?' sc':''}${lost?' lose':''}"><span class="chip mma-c"><i style="background:#${t.c}"></i><i style="background:#${t.c}"></i></span><span class="gm-n">${opt.mine&&opt.mine(t,sp)?'<i class="gm-star" title="One of your fighters">★</i>':''}${esc(t.loc)}${t.rec?`<span class="gm-rec">${esc(t.rec)}</span>`:''}<small>${esc(t.name||'')}</small></span>${price}${post?`<span class="gm-sc${won?' lead':''}">${won?'W':g.a.win||g.h.win?'L':'—'}</span>`:''}</div>`};
 const J=b=>b.join('<span aria-hidden="true">·</span>'),pb=[];
 if(post&&m.x)pb.push(`<span class="pre">Result</span><span><b>${esc(g.h.win?g.h.loc:g.a.win?g.a.loc:m.x.method||'No winner')}</b>${g.h.win||g.a.win?` by ${esc(m.x.method==='Decision'?'decision':m.x.how)}`:''}</span>`);
 if(!post||!m.x){if(post&&(amTxt(o.mlA)||amTxt(o.mlH)))pb.push(`<span class="pre">Pregame</span>`);
  if(isFinite(num(o.tot)))pb.push(`<span>Rounds <b>${esc(String(num(o.tot)))}</b>${amTxt(o.ov)&&!live?` (o ${esc(amTxt(o.ov))} / u ${esc(amTxt(o.un))})`:''}</span>`);
  const vm=(t,v)=>v&&(v.ko||v.sub||v.dec)?`<span>${esc(t.short||t.loc)}: ${[['KO',v.ko],['Sub',v.sub],['Dec',v.dec]].filter(x=>x[1]).map(([k,x])=>`${k} <b>${esc(amTxt(x)||x)}</b>`).join(' ')}</span>`:'';
  if(!live&&!post){const a=vm(g.h,o.vmH),b=vm(g.a,o.vmA);if(a)pb.push(a);if(b)pb.push(b)}
  if(!g.o)pb.push(`<span>No lines posted yet</span>`);else if(o.prov&&!live&&!post)pb.push(`<span>${esc(o.prov)}</span>`)}
 if(kx)pb.push('<span class="kxs">Live prices: Kalshi</span>');
 const bet=opt.bet&&opt.bet('mma',g.id);if(bet)pb.push(`<em class="gm-betn" title="You have ${bet} bet${bet>1?'s':''} on this fight">${bet} bet${bet>1?'s':''}</em>`);
 const info=[m.lg,slot,m.wc,m.R?`${m.R} rounds`:''].filter(Boolean);
 const act=opt.action||(sel?'Loaded':'Load'),fol=isFollowed(sp,g.id);
 return `<div class="gm-w"><button type="button" class="gm mma ph-${ph}${opt.gotd?' gotd':''}${sel?' on':''}${live?' is-live':''}${fol?' fol':''}" data-id="${esc(g.id)}" data-s="${sp}" aria-label="Load ${esc(g.a.loc)} vs ${esc(g.h.loc)}${lab?`, ${lab}`:''}"><div class="gm-top"><span class="gm-tl">${when}${opt.gotd?`<em class="gm-gotd" title="Fight of the Day: the main event. Followed for you; tap the star to unfollow.">${GOTD_IC}<span>Fight of the Day</span></em>`:''}</span><span class="gm-act">${opt.league?`<em class="lg">${esc(m.lg||'MMA')}</em> `:''}${esc(act)} ›</span></div><div class="gm-l mma-info">${J(info.map(x=>`<span>${esc(x)}</span>`))}</div>${row(g.a,mlA,pA>pH,kx&&kx.a)}${row(g.h,mlH,pH>pA,kx&&kx.h)}<div class="gm-l">${J(pb)}</div></button><button type="button" class="gm-fol" data-fol="${sp}:${esc(g.id)}" aria-pressed="${fol}" aria-label="${fol?'Unfollow':'Follow'} ${esc(g.a.loc)} vs ${esc(g.h.loc)}" title="${fol?'Following: click to unfollow':'Follow this fight'}">${fol?'★':'☆'}</button></div>`}
// ---------- following games: a star next to the time, kept in this browser ----------
const FKEY='sa-follow';
const followed=()=>{try{const v=JSON.parse(localStorage.getItem(FKEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
const isFollowed=(sp,id)=>followed().some(f=>f.k===sp+':'+id);
function toggleFollow(k,g){let L=followed();const on=L.some(f=>f.k===k);L=on?L.filter(f=>f.k!==k):[...L,{k,t:g&&g.t||null,at:Date.now(),a:g&&g.a&&g.a.loc||'',h:g&&g.h&&g.h.loc||''}];
 L=L.filter(f=>!f.t||Date.now()-Date.parse(f.t)<10*864e5);try{localStorage.setItem(FKEY,JSON.stringify(L))}catch(e){}try{window.dispatchEvent(new CustomEvent('sa-follow'))}catch(e){}return!on}
// one click handler for every follow star on a page; onChange redraws
function wireFollow(root,find,onChange){root.addEventListener('click',e=>{const b=e.target.closest('.gm-fol');if(!b)return;e.preventDefault();e.stopPropagation();const[sp,id]=b.dataset.fol.split(':');toggleFollow(b.dataset.fol,find&&find(sp,id));onChange&&onChange()})}
const matches=(g,q)=>!q||[g.a.loc,g.a.name,g.a.abbr,g.h.loc,g.h.name,g.h.abbr].some(x=>String(x).toLowerCase().includes(q));
// hand-off from the home page to the lab: the chosen game waits in localStorage for a few minutes
const PENDING='lll-pending';
// (from the lab itself the address only changes its #, which doesn't reload the page: reload it)
const sendToLab=(sp,g,href='lab.html')=>{try{localStorage.setItem(PENDING,JSON.stringify({sp,g,at:Date.now()}))}catch(e){}
 let u;try{u=new URL(href+'#loaded',location.href)}catch(e){location.href=href+'#loaded';return}
 if(u.pathname===location.pathname){if(location.hash!=='#loaded')history.replaceState(null,'',u.href);location.reload()}else location.href=u.href};
// a logged bet (or parlay leg) → its game in the lab: found on ESPN's schedule for its day (or the day either side),
// else opened with the teams the bet names. Needs the bet's league and ESPN game id (sp, gid).
async function openBet(b,href='lab.html'){if(!b||!b.sp||!b.gid)return false;const base=b.gt||b.at,day=typeof ptKey==='function'?ptKey(base):ymd(new Date(base));
 for(const d of[day,shiftDay(day,-1),shiftDay(day,1)]){try{const r=await fetchDay(b.sp,d);const g=(r.games||[]).find(x=>String(x.id)===String(b.gid));if(g){sendToLab(b.sp,g,href);return true}}catch(e){}}
 const T=n=>({id:'',loc:n||'',name:n||'',abbr:'',c:'',alt:'',rank:null,score:null,win:false,rec:''});
 sendToLab(b.sp,{id:String(b.gid),t:b.gt||b.at,st:'pre',sd:'',clock:'',per:0,half:false,a:T(b.away),h:T(b.home),o:null},href);return true}
// not logged in yet: leave it there, so the lab opens the game again after the login reloads the page
const takePending=()=>{try{const v=JSON.parse(localStorage.getItem(PENDING)||'null');let li=true;try{li=!!sessionStorage.getItem('sa-login')}catch(e){}if(li)localStorage.removeItem(PENDING);if(v&&v.g&&PATH[v.sp]&&Date.now()-v.at<15*60e3)return v}catch(e){}return null};
const SUMMARY=sp=>ESPN+PATH[sp].split('/scoreboard')[0]+'/summary?event=';
// conference standings for the pro leagues: abbreviation -> {conf, seed}, from ESPN, kept for 6 hours
const ST_PATH={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl',mlb:'baseball/mlb'};
// rank a conference by record: win % (a tie counts as half a win) in the NBA, NFL and college; points in the NHL.
// Comp = the top 4, plus anyone tied with the 4th team.
const stOf=(e,k)=>{const s=(e.stats||[]).find(x=>x.name===k&&!/_/.test(x.type||''))||(e.stats||[]).find(x=>x.type===k.toLowerCase());return s&&isFinite(+s.value)?+s.value:NaN};
function byRecord(entries,sp){const hk=sp==='nhl';
 const m=entries.map(e=>{const tot=(e.stats||[]).find(x=>x.type==='total'),rx=tot?String(tot.displayValue||'').split(',')[0].split('-').map(Number):[],num=(k,i)=>{const v=stOf(e,k);return isFinite(v)?v:isFinite(rx[i])?rx[i]:0};
  const w=num('wins',0),l=num('losses',1),t=hk?(isFinite(stOf(e,'otLosses'))?stOf(e,'otLosses'):num('overtimeLosses',2)):num('ties',2),gp=w+l+t,pts=hk?(isFinite(stOf(e,'points'))?stOf(e,'points'):2*w+t):NaN;
  return{e,w,l,t,gp,v:hk?pts:gp?(w+t/2)/gp:0}});
 m.sort((a,b)=>b.v-a.v||b.w-a.w||a.gp-b.gp);
 const cut=m.length>=4?m[3].v:-Infinity;m.forEach((x,i)=>{x.rank=i+1;x.comp=x.v>=cut-1e-9});return m}
function parseStandings(j,sp){const out=new Map();
 const confs=[];const walk=n=>{if(!n)return;if(n.standings&&Array.isArray(n.standings.entries)&&n.standings.entries.length){confs.push(n);return}(n.children||[]).forEach(walk)};walk(j);
 for(const c of confs){const stat=(e,k)=>{const s=(e.stats||[]).find(x=>x.name===k||x.type===k.toLowerCase());return s&&isFinite(+s.value)?+s.value:NaN};
  const conf=String(c.abbreviation||c.shortName||c.name||'').replace(/ Conference$/,'');
  byRecord(c.standings.entries,sp).forEach(x=>{const t=x.e.team||{};if(t.abbreviation)out.set(t.abbreviation,{conf,seed:x.rank,comp:x.comp,name:t.displayName||''})})}
 return out}
// every team by conference with its record, for the standings section (all five leagues)
const STF={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl',mlb:'baseball/mlb',cbb:'basketball/mens-college-basketball',cfb:'football/college-football'};
function parseStandingsFull(j,sp){const confs=[];const walk=n=>{if(!n)return;if(n.standings&&Array.isArray(n.standings.entries)&&n.standings.entries.length){confs.push(n);return}(n.children||[]).forEach(walk)};walk(j);
 return confs.map(c=>{const rows=byRecord(c.standings.entries,sp).map(x=>{const e=x.e,t=e.team||{},st=e.stats||[],v=k=>{const s=st.find(x=>x.name===k&&!/_/.test(x.type||''));return s?s:null},num=k=>{const s=v(k);return s&&isFinite(+s.value)?+s.value:NaN};
   const ty=(...k)=>{const s=st.find(x=>k.includes(x.type));return s?String(s.displayValue||'').replace(/,.*$/,''):''};const tot=st.find(x=>x.type==='total'),rec=tot?String(tot.displayValue||'').replace(/,.*$/,''):`${num('wins')||0}-${num('losses')||0}`;
   return{id:String(t.id||''),abbr:t.abbreviation||'',loc:t.location||'',name:t.name||'',disp:t.displayName||'',c:t.color||'',rec,seed:num('playoffSeed'),pct:num('winPercent'),pts:num('points'),gb:(v('gamesBehind')||{}).displayValue||'',conf:(()=>{const s=v('vs. Conf.')||st.find(x=>x.type==='vsconf');return s?s.displayValue:''})(),strk:(v('streak')||{}).displayValue||'',rank:x.rank,comp:x.comp,
    // for the hover card: logo, splits, last 10, scoring
    logo:(t.logos&&t.logos[0]&&t.logos[0].href)||'',home:ty('home','homerecord'),road:ty('road','awayrecord'),l10:ty('lasttengames'),div:ty('vsdiv','vsdivision','intradivision'),
    pf:num('pointsFor'),pa:num('pointsAgainst'),apf:num('avgPointsFor'),apa:num('avgPointsAgainst'),diff:(v('pointDifferential')||v('pointsDiff')||{}).displayValue||'',gp:num('gamesPlayed'),clinch:(v('clincher')||{}).displayValue||''}});
  const nm=String(c.name||'');return{name:/Football Conference$/.test(nm)&&c.abbreviation?c.abbreviation:nm.replace(/ Conference$/,''),abbr:c.abbreviation||'',rows}})}
// AP Top 25 for college: team id → rank (cached 6 hours)
// seasons as ESPN numbers them: football by the year it starts (2026), basketball and hockey by the year it ends (2027 = 2026-27)
const FBALL=sp=>sp==='nfl'||sp==='cfb';
// baseball: the calendar year (the 2027 season starts with spring training in February)
function seasonNow(sp,d=new Date()){const[y,m]=(typeof ptKey==='function'?ptKey(d):ymd(d)).split('-').map(Number);return sp==='mlb'?(m>=2?y:y-1):FBALL(sp)?(m>=8?y:y-1):(m>=8?y+1:y)}
const seasonLabel=(sp,y)=>FBALL(sp)||sp==='mlb'?String(y):`${y-1}-${String(y).slice(-2)}`;
const pastSeason=(sp,season)=>!!(season&&+season!==seasonNow(sp));
async function apRanks(sp,season){if(sp!=='cbb'&&sp!=='cfb')return new Map();const old=pastSeason(sp,season),K='sa-ap-'+sp+(old?'-'+season:'');
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<(old?7*864e5:6*36e5))return new Map(c.rows)}catch(e){}
 // a past season: its final poll
 const r=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${STF[sp]}/rankings${old?'?seasons='+encodeURIComponent(season):''}`);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();
 const k=(j.rankings||[]).find(x=>x.type==='ap')||(j.rankings||[])[0]||{},rows=(k.ranks||[]).filter(x=>x.team&&x.current<=25).map(x=>[String(x.team.id),x.current]);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),rows}))}catch(e){}return new Map(rows)}
async function standingsFull(sp,season){if(!STF[sp])return[];const old=pastSeason(sp,season),K='sa-standings-full4-'+sp+(old?'-'+season:'');
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<(old?7*864e5:3*36e5)&&c.confs.length)return c.confs}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/v2/sports/${STF[sp]}/standings${old?'?season='+encodeURIComponent(season):''}`);if(!r.ok)throw new Error('HTTP '+r.status);const confs=parseStandingsFull(await r.json(),sp);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),confs}))}catch(e){}return confs}
// ---------- a team's season: its schedule (played and still to come), for the team page ----------
// ESPN's schedule feed for one team, the regular season plus any postseason, oldest game first. Each game is from
// the team's side: us/them scores, W/L/T, home/away/neutral, the opponent (with its AP rank), ESPN's note
// ("NBA Cup Championship"), TBD times. It has no betting lines: the team page gets those from the day's scoreboard.
const teamUrl=(sp,id,season)=>`team.html?sp=${encodeURIComponent(sp)}&id=${encodeURIComponent(id)}${season?`&season=${encodeURIComponent(season)}`:''}`;
function parseSchedule(a,b,sp,id){const T=(a&&a.team)||{},seen=new Set();
 const evs=[...((a&&a.events)||[]),...((b&&b.events)||[])].filter(e=>e&&e.id&&!seen.has(e.id)&&seen.add(e.id));
 const sc=x=>{const v=x&&x.score;const n=v==null||v===''?NaN:typeof v==='object'?+v.value:+v;return isFinite(n)?n:null};
 const rk=x=>{const r=x&&x.curatedRank&&x.curatedRank.current;return r&&r<26?r:null};
 const games=evs.map(e=>{const c=(e.competitions||[])[0]||{},cs=c.competitors||[],tid=x=>String((x.team&&x.team.id)||x.id||'');
  const me=cs.find(x=>tid(x)===String(id))||cs[0]||{},op=cs.find(x=>x!==me)||{},ot=op.team||{},s=(c.status&&c.status.type)||((e.status||{}).type)||{};
  const st=s.state||'pre',us=sc(me),them=sc(op),canc=/postpon|cancel|suspend|forfeit/i.test(`${s.name||''} ${s.detail||''}`);
  const done=st==='post'&&!canc&&us!=null&&them!=null,nt=[...(c.notes||[]),...(e.notes||[])].find(n=>n&&n.headline);
  return{id:String(e.id),t:e.date||c.date,st,done,canc,det:s.shortDetail||s.detail||'',tbd:e.timeValid===false,
   home:me.homeAway==='home',neutral:!!c.neutralSite,rank:rk(me),us,them,
   res:done?(me.winner?'W':op.winner?'L':us>them?'W':us<them?'L':'T'):null,ot:/\b(OT|SO|\d+OT)\b/.test(`${s.shortDetail||''} ${s.detail||''}`),
   opp:{id:/^\d+$/.test(tid(op))&&!/^TBD$/i.test(ot.location||ot.displayName||'')?tid(op):'',loc:ot.location||'',name:ot.name||'',nick:ot.nickname||ot.shortDisplayName||'',abbr:ot.abbreviation||'',disp:ot.displayName||'',
    logo:(ot.logos&&ot.logos[0]&&ot.logos[0].href)||ot.logo||'',rank:rk(op)},
   note:nt?String(nt.headline):'',post:+((e.seasonType&&e.seasonType.type)||0)===3,week:(e.week&&e.week.text)||'',venue:(c.venue&&c.venue.fullName)||'',
   conf:c.conferenceCompetition===true?true:c.conferenceCompetition===false?false:null}}).sort((x,y)=>Date.parse(x.t)-Date.parse(y.t));
 return{sp,id:String(id),team:{id:String(T.id||id),abbr:T.abbreviation||'',loc:T.location||'',name:T.name||'',disp:T.displayName||'',c:T.color||'',
  logo:T.logo||(T.logos&&T.logos[0]&&T.logos[0].href)||'',rec:T.recordSummary||'',stand:T.standingSummary||'',season:(a&&a.season&&a.season.displayName)||''},games,
  // ESPN's current season, and the one asked for (a past season keeps the team's current record and standing: don't show those for it)
  cur:+(a&&a.season&&a.season.year)||0,year:+((a&&a.requestedSeason&&a.requestedSeason.year)||(a&&a.season&&a.season.year))||0,label:(a&&(a.requestedSeason||a.season)&&(a.requestedSeason||a.season).displayName)||''}}
const TSCH=new Map();
async function teamSchedule(sp,id,fresh,season){if(!STF[sp]||!id)throw new Error('No schedule for this league');const k=sp+':'+id+':'+(season||''),c=TSCH.get(k);
 if(!fresh&&c&&Date.now()-c.at<5*60e3)return c.v;
 const u=t=>{const q=[season?'season='+encodeURIComponent(season):'',t?'seasontype='+t:''].filter(Boolean).join('&');return `${ESPN}${STF[sp]}/teams/${encodeURIComponent(id)}/schedule${q?'?'+q:''}`};
 const[a,b]=await Promise.all([fetch(u(0),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}),
  fetch(u(3),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)]);
 const v=parseSchedule(a,b,sp,id);TSCH.set(k,{at:Date.now(),v});return v}
// every team in the five team leagues (from the standings), for the team search
async function allTeams(){const out=[];await Promise.all(Object.keys(STF).map(async sp=>{try{const confs=await standingsFull(sp);
 for(const c of confs)for(const r of c.rows)out.push({sp,id:r.id,abbr:r.abbr,loc:r.loc,name:r.name,disp:r.disp,rec:r.rec,conf:c.name})}catch(e){}}));return out}
// ---------- where to bet on a game: Robinhood, Polymarket and Kalshi ----------
// Polymarket's game pages are found through its public search (it allows websites to read it).
// Kalshi doesn't, so its game page is built from the schedule the way Kalshi names games
// (KXNBAGAME-26DEC09GSWLAC). Robinhood's game pages have random ids, so they can't be linked to directly.
const POLY={nba:'nba',nfl:'nfl',nhl:'nhl',mlb:'mlb',cbb:'cbb',cfb:'cfb'};
const etDay=iso=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(iso)).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}`};
const nrmT=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
async function polyLink(sp,g){if(!POLY[sp]||!g||!g.t)return null;const d=etDay(g.t),days=[d,etDay(Date.parse(g.t)-864e5),etDay(Date.parse(g.t)+864e5)];
 const want=t=>[t.name,t.loc].map(nrmT).filter(Boolean);const hit=(title,t)=>{const T=nrmT(title);return want(t).some(w=>T.includes(w))};
 for(const q of[`${g.a.name||g.a.loc} ${g.h.name||g.h.loc}`,`${g.a.loc} ${g.h.loc}`]){
  try{const r=await fetch(`https://gamma-api.polymarket.com/public-search?q=${encodeURIComponent(q)}&limit_per_type=20&events_status=active`);if(!r.ok)continue;const j=await r.json();
   const ev=(j.events||[]).filter(e=>{const m=String(e.slug||'').match(new RegExp(`^${POLY[sp]}-[a-z0-9]+-[a-z0-9]+-(\\d{4}-\\d{2}-\\d{2})$`));return m&&days.includes(m[1])&&hit(e.title,g.a)&&hit(e.title,g.h)});
   if(ev.length){ev.sort((a,b)=>(a.slug.endsWith(d)?0:1)-(b.slug.endsWith(d)?0:1));return`https://polymarket.com/event/${ev[0].slug}`}}catch(e){}}
 return null}
const KX_SER={nba:'KXNBAGAME',nhl:'KXNHLGAME',nfl:'KXNFLGAME',mlb:'KXMLBGAME'};
// ESPN code → Kalshi code where they differ (checked against Kalshi's own game lists, Dec 2026). A wrong code
// sends Kalshi to a different game, so these matter.
const KX_FIX={nba:{GS:'GSW',NY:'NYK',SA:'SAS',NO:'NOP',UTAH:'UTA',WSH:'WAS'},nhl:{UTAH:'UTA'},nfl:{WSH:'WAS',JAX:'JAC'}};
function kalshiLink(sp,g){if(!KX_SER[sp]||!g||!g.t||!g.a.abbr||!g.h.abbr)return null;const f=KX_FIX[sp]||{},c=a=>(f[a]||a).toUpperCase();
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'2-digit',month:'short',day:'2-digit'}).formatToParts(new Date(g.t)).map(x=>[x.type,x.value]));
 // baseball tickers also carry the first pitch, Eastern, 24-hour (KXMLBGAME-26OCT282000MILTB)
 const hm=sp==='mlb'?new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(g.t)).replace(':',''):'';
 const ev=`${KX_SER[sp]}-${p.year}${String(p.month).toUpperCase()}${p.day}${hm}${c(g.a.abbr)}${c(g.h.abbr)}`;
 return`https://kalshi.com/markets/${KX_SER[sp].toLowerCase()}/${sp}-game/${ev.toLowerCase()}`}
// Robinhood: robinhood.com/us/en/prediction-markets/<league>/events/<away>-vs-<home>-<mon>-<dd>-<yyyy>/ (the page also
// answers without the random code Robinhood adds at the end). Teams go by city or school; teams sharing a city add
// their first letter (los-angeles-l = Lakers, new-york-j = Jets). Checked against Robinhood's pages, Dec 2026: NBA, NHL
// and NFL almost always match; college mostly does (schools Robinhood names differently are in RH_FIX).
const RH_LG={nba:'mens-pro-basketball',nhl:'mens-pro-hockey',mlb:'mens-pro-baseball',nfl:'pro-football',cbb:'college-basketball',cfb:'college-football'};
const RH_SHARED={nfl:['New York','Los Angeles'],nba:['Los Angeles'],nhl:['New York']};
const RH_FIX={all:{'Army':'army-west-point','UConn':'connecticut','McNeese':'mcneese-state','St. Thomas':'st-thomas-mn','SE Louisiana':'southeastern-louisiana'},
 cfb:{'Miami':'miami-fl','Montana State':'montana-st','South Carolina State':'south-carolina-st','Youngstown State':'youngstown-st','South Dakota State':'south-dakota-st','Tarleton State':'tarleton-st'}};
const slugRH=s=>String(s||'').toLowerCase().replace(/&/g,'').replace(/\./g,'').replace(/[()']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const etParts=t=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'short',day:'2-digit'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
function rhTeam(sp,t){const loc=t.loc==='LA'?'Los Angeles':t.loc,f=(RH_FIX[sp]||{})[loc]||RH_FIX.all[loc];if(f)return f;
 return slugRH(loc)+((RH_SHARED[sp]||[]).includes(loc)?'-'+String(t.name||'').charAt(0).toLowerCase():'')}
// {url, sure}: sure = a pro game (checked); college pages are a best guess (small schools often aren't listed)
function rhLink(sp,g){if(!RH_LG[sp]||!g||!g.t||!g.a||!g.h||!g.a.loc||!g.h.loc)return null;const p=etParts(g.t);
 return{url:`https://robinhood.com/us/en/prediction-markets/${RH_LG[sp]}/events/${rhTeam(sp,g.a)}-vs-${rhTeam(sp,g.h)}-${String(p.month).toLowerCase()}-${p.day}-${p.year}/`,sure:sp==='nba'||sp==='nhl'||sp==='nfl'}}
// Polymarket US (polymarket.us, the CFTC-regulated one for US traders): polymarket.us/sports/nba/nba-ny-cha-2026-12-10,
// ESPN's team codes in lower case except the few below. College codes are its own, so college links go to the day's list.
const PMUS_FIX={nba:{WSH:'was',PHX:'pho',UTAH:'uta'},nhl:{VGK:'veg',MTL:'mon',NSH:'nas',WSH:'was'},nfl:{WSH:'was'}};
function pmusLink(sp,g){if(!g||!g.t)return null;
 if((sp==='nba'||sp==='nhl'||sp==='nfl')&&g.a&&g.h&&g.a.abbr&&g.h.abbr){const f=PMUS_FIX[sp]||{},c=a=>(f[a]||a).toLowerCase();return{url:`https://polymarket.us/sports/${sp}/${sp}-${c(g.a.abbr)}-${c(g.h.abbr)}-${etDay(g.t)}`,game:true}}
 if(sp==='cbb'||sp==='cfb')return{url:`https://polymarket.us/sports/${sp}`,game:false};return null}
function betLinks(sp,g){if(sp==='mma')return mmaLinks(g);const r=rhLink(sp,g),p=pmusLink(sp,g),k=kalshiLink(sp,g);return{robinhood:r,polymarket:p,kalshi:k?{url:k,sure:true}:null}}
async function standings(sp){if(!ST_PATH[sp])return null;const K='sa-standings3-'+sp;
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<6*36e5&&c.rows.length)return new Map(c.rows)}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/v2/sports/${ST_PATH[sp]}/standings`);if(!r.ok)throw new Error('HTTP '+r.status);const m=parseStandings(await r.json(),sp);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),rows:[...m]}))}catch(e){}return m}
// ESPN's detailed odds for one game: DraftKings pregame and, once it starts, DraftKings live odds
const CORE={nba:'basketball/leagues/nba',mlb:'baseball/leagues/mlb',nfl:'football/leagues/nfl',nhl:'hockey/leagues/nhl',cbb:'basketball/leagues/mens-college-basketball',cfb:'football/leagues/college-football'};
function parseOdds(j){const out={live:null,pre:null};const s=v=>v==null||v===''?null:String(v);
 for(const i of(j&&j.items)||[]){const name=String(i.provider&&i.provider.name||''),h=i.homeTeamOdds||{},a=i.awayTeamOdds||{};
  const o={prov:name.replace('Draft Kings','DraftKings').replace(/ - Live Odds$/i,' live'),mlH:s(h.moneyLine),mlA:s(a.moneyLine),spH:i.spread!=null?s(i.spread):null,spHo:s(h.spreadOdds),spAo:s(a.spreadOdds),tot:s(i.overUnder),ov:s(i.overOdds),un:s(i.underOdds)};
  if(/live/i.test(name)){if(!out.live)out.live=o}else if(!out.pre)out.pre=o}
 return out}
async function odds(sp,id,signal){if(!CORE[sp])return null;const r=await fetch(`https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/events/${id}/competitions/${id}/odds`,{cache:'no-store',signal});if(!r.ok)throw new Error('HTTP '+r.status);return parseOdds(await r.json())}
return{strikeOf,totTxt,bbSit,STF,seasonNow,seasonLabel,pastSeason,teamUrl,parseSchedule,teamSchedule,allTeams,mmaLive,MMA_LG,parseMMA,mmaHow,mmaOdds,fetchMMA,mmaFight,kxFights,kxMatch,mmaKalshi,mmaLinks,mmaCode,openBet,rhLink,pmusLink,special,evTag,evIcon,gotd,GOTD_IC,apRanks,recOf,followed,isFollowed,toggleFollow,wireFollow,parseStandingsFull,standingsFull,polyLink,kalshiLink,betLinks,etDay,phase,parseOdds,odds,status,fmtP,parseStandings,standings,SUMMARY,LEAGUES,NAME,PROS,esc,num,ymd,today,shiftDay,dayLabel,amP,amTxt,parse,name,sub,colors,teamHex,tm,fetchDay,srcText,offline,card,matches,sendToLab,takePending}})();
if(typeof module!=='undefined')module.exports={GL};
