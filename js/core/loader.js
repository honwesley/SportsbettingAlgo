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
 const side=w=>{const x=(c.competitors||[]).find(t=>t.homeAway===w)||{},t=x.team||{},rk=x.curatedRank&&x.curatedRank.current;return{id:t.id!=null?String(t.id):'',loc:t.location||'',name:t.name||t.shortDisplayName||'',abbr:t.abbreviation||'',c:t.color||'',alt:t.alternateColor||'',rank:rk&&rk<26?rk:null,score:x.score!=null&&x.score!==''?Number(x.score):null,win:!!x.winner,rec:recOf(x)}};
 const o=(c.odds||[])[0]||null;let L=null;
 if(o){const pick=(p,k,f)=>{const s=p&&p[k];if(!s)return null;const v=(s.close&&s.close[f])??(s.open&&s.open[f]);return v==null?null:String(v)};
  const ml=o.moneyline,ps=o.pointSpread,to=o.total,ho=o.homeTeamOdds||{},ao=o.awayTeamOdds||{},str=v=>v==null?null:String(v);
  L={prov:(o.provider&&o.provider.name)||'',mlH:pick(ml,'home','odds')??str(ho.moneyLine),mlA:pick(ml,'away','odds')??str(ao.moneyLine),
   spH:pick(ps,'home','line')??str(o.spread),spHo:pick(ps,'home','odds')??str(ho.spreadOdds),spAo:pick(ps,'away','odds')??str(ao.spreadOdds),
   tot:(pick(to,'over','line')||'').replace(/^[ou]/i,'')||str(o.overUnder),ov:pick(to,'over','odds')??str(o.overOdds),un:pick(to,'under','odds')??str(o.underOdds)}}
 const s=(e.status&&e.status.type)||{},stt=c.status||e.status||{};
 // ESPN's note on the game ("CFP Quarterfinal - Rose Bowl Game", "Emirates NBA Cup - West Group B") and the season type (3 = postseason)
 const nt=[...(c.notes||[]),...(e.notes||[])].find(n=>n&&n.headline&&(!n.type||n.type==='event'))||[...(c.notes||[])].find(n=>n&&n.headline);
 return{id:e.id,t:e.date,st:s.state||'pre',sd:s.shortDetail||'',clock:stt.displayClock||'',per:+stt.period||0,half:/HALFTIME/.test(String(s.name||'')),a:side('away'),h:side('home'),o:L,neutral:!!c.neutralSite,note:nt?String(nt.headline):'',ssn:+((e.season&&e.season.type)||(c.season&&c.season.type)||0)||0,venue:(c.venue&&c.venue.fullName)||''}})}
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
const offline=()=>`Couldn't reach ESPN's schedule. The published preview can't go online, so open the site from your folder to load live games${typeof SLATE!=='undefined'?`, or pick ${new Date(SLATE.date+'T20:00Z').toLocaleDateString([],{month:'short',day:'numeric'})} to see a saved slate`:''}.`;
const REG={nba:4,nfl:4,cfb:4,cbb:2,nhl:3};
// where a game is: pre, live, break (halftime, between periods), ot, final, delay
function phase(g,sp){const sd=String(g.sd||'');if(g.st==='post')return /postpon|cancel/i.test(sd)?'delay':'final';if(g.st!=='in')return /delay|postpon/i.test(sd)?'delay':'pre';
 if(/delay/i.test(sd))return 'delay';if(g.per>(REG[sp]||99)||/\bOT\b|overtime|shootout/i.test(sd))return 'ot';if(g.half||/halftime|^end of|intermission/i.test(sd))return 'break';return 'live'}
// a live game's status: "12:34 · 2nd", "Halftime", "End of 1st\"
function status(g){const sd=String(g.sd||'');if(g.half)return 'Halftime';if(/^end/i.test(sd))return sd;const m=sd.match(/^(.+?) - (.+)$/);return m?`${m[1]} · ${m[2]}`:sd}
// a price in the chosen odds format (prob / am / dec)
function fmtP(p,f){if(!(p>0&&p<1))return '';if(f==='am')return p>=.5?'−'+Math.round(100*p/(1-p)):'+'+Math.round(100*(1-p)/p);if(f==='dec')return(1/p).toFixed(2);return Math.round(p*100)+'¢'}
// a flame: Game of the Day
const GOTD_IC='<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M10 18c3.6 0 6-2.4 6-5.6 0-3.3-2.4-5.2-3.4-8.4-.3 2-1.3 3.2-2.3 3.8C10 5.5 8.6 3.3 6.6 2c.4 3-1 4.6-2 6.3A6 6 0 0 0 4 12.4C4 15.6 6.4 18 10 18z" fill="currentColor"/></svg>';
function card(g,sp,opt={}){const lv=opt.live||null,base=g.o||(opt.pre||null),o=base||{},sel=opt.sel===g.id,ph=phase(g,sp);
 const live=g.st==='in',post=g.st==='post',scored=(live||post)&&g.a.score!=null&&g.h.score!=null;
 // the line shown on each team's row: live moneyline while the game is on (DraftKings live, or Kalshi if it was read), the pregame one before
 // a moneyline of −1000 or longer says the game is over: both sides show a dash
 const L=live&&lv?lv:o,gone=num(L.mlA)<=-1000||num(L.mlH)<=-1000,mlA=gone?'—':amTxt(L.mlA),mlH=gone?'—':amTxt(L.mlH),pA=amP(L.mlA),pH=amP(L.mlH),kx=live&&!lv?opt.kx:null;
 const lab={live:'Live',ot:'OT',break:'Break',final:'Final',delay:'Delayed',pre:''}[ph];
 const when=live?`<span class="st st-${ph}"><i class="ldot" aria-hidden="true"></i>${ph==='live'||ph==='ot'?'Live · ':ph==='delay'?'Delayed · ':''}${esc(status(g))}</span>`:post?`<span class="st st-${ph}">${esc(/final/i.test(g.sd)?g.sd:'Final')}</span>`:`<span>${esc(tm(g.t))}</span>`;
 const row=(t,ml,fav,other,kp)=>{const[c1,c2]=colors(t,sp),lead=scored&&t.score>other.score,lose=post&&scored&&t.score<other.score;
  const price=live?(ml?`<span class="gm-ml gm-lv ${fav?'fav':'dog'}" title="Live moneyline">${esc(ml)}</span>`:kp?`<span class="gm-ml gm-lv ${kp>=.5?'fav':'dog'}" title="Kalshi price to buy now">${esc(fmtP(kp,opt.fmt))}</span>`:'<span class="gm-ml"></span>'):`<span class="gm-ml ${fav?'fav':'dog'}">${esc(ml||'')}</span>`;
  return `<div class="gm-t${scored?' sc':''}${lose?' lose':''}"><span class="chip"><i style="background:${esc(c1)}"></i><i style="background:${esc(c2)}"></i></span><span class="gm-n${opt.comp&&opt.comp(t,sp)?' gm-comp':''}">${t.rank?`<b>${t.rank}</b>`:''}${opt.mine&&opt.mine(t,sp)?'<i class="gm-star" title="One of your teams">★</i>':''}${opt.comp&&opt.comp(t,sp)?`<i class="gm-cup" title="Comp: ranked or top 4 in its conference"><svg class="cup" viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M5 2h10v3a5 5 0 0 1-10 0zM5 3H2v2a3 3 0 0 0 3 3M15 3h3v2a3 3 0 0 1-3 3M10 10v4M6.5 17.5h7M8 14h4l.6 3.5H7.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></i>`:''}${esc(name(t,sp))}${t.rec?`<span class="gm-rec">${esc(t.rec)}</span>`:''}${opt.tag&&opt.tag(t,sp)?`<em class="gm-seed">${esc(opt.tag(t,sp))}</em>`:''}<small>${esc(sub(t,sp)||'')}</small></span>${post?'':price}${scored?`<span class="gm-sc${lead?' lead':''}">${t.score}</span>`:''}</div>`};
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
 const fol=isFollowed(sp,g.id),bet=opt.bet&&opt.bet(sp,g.id);
 return `<div class="gm-w"><button type="button" class="gm ph-${ph}${opt.gotd?' gotd':''}${sel?' on':''}${live?' is-live':''}${fol?' fol':''}" data-id="${esc(g.id)}" data-s="${sp}" aria-label="Load ${esc(name(g.a,sp))} at ${esc(name(g.h,sp))}${scored?`, ${g.a.score} to ${g.h.score}`:''}${lab?`, ${lab}`:''}"><div class="gm-top"><span class="gm-tl">${when}${opt.gotd?`<em class="gm-gotd" title="Game of the Day: the most competitive ${NAME[sp]} game${opt.gotd==='both'?' (both teams are Comp)':''}. Followed for you; tap the star to unfollow.">${GOTD_IC}<span>Game of the Day</span></em>`:''}${evTag(g,sp)}${bet?`<em class="gm-betn" title="You have ${bet} bet${bet>1?'s':''} on this game">${bet} bet${bet>1?'s':''}</em>`:''}</span><span class="gm-act">${opt.league?`<em class="lg">${NAME[sp]}</em> `:''}${esc(act)} ›</span></div>${row(g.a,mlA,pA>pH,g.h,kx&&kx.a)}${row(g.h,mlH,pH>pA,g.a,kx&&kx.h)}${rows.join('')}</button><button type="button" class="gm-fol" data-fol="${sp}:${esc(g.id)}" aria-pressed="${fol}" aria-label="${fol?'Unfollow':'Follow'} ${esc(name(g.a,sp))} at ${esc(name(g.h,sp))}" title="${fol?'Following: click to unfollow':'Follow this game'}">${fol?'★':'☆'}</button></div>`}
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
const takePending=()=>{try{const v=JSON.parse(localStorage.getItem(PENDING)||'null');localStorage.removeItem(PENDING);if(v&&v.g&&PATH[v.sp]&&Date.now()-v.at<15*60e3)return v}catch(e){}return null};
const SUMMARY=sp=>ESPN+PATH[sp].split('/scoreboard')[0]+'/summary?event=';
// conference standings for the pro leagues: abbreviation -> {conf, seed}, from ESPN, kept for 6 hours
const ST_PATH={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl'};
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
const STF={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl',cbb:'basketball/mens-college-basketball',cfb:'football/college-football'};
function parseStandingsFull(j,sp){const confs=[];const walk=n=>{if(!n)return;if(n.standings&&Array.isArray(n.standings.entries)&&n.standings.entries.length){confs.push(n);return}(n.children||[]).forEach(walk)};walk(j);
 return confs.map(c=>{const rows=byRecord(c.standings.entries,sp).map(x=>{const e=x.e,t=e.team||{},st=e.stats||[],v=k=>{const s=st.find(x=>x.name===k&&!/_/.test(x.type||''));return s?s:null},num=k=>{const s=v(k);return s&&isFinite(+s.value)?+s.value:NaN};
   const tot=st.find(x=>x.type==='total'),rec=tot?String(tot.displayValue||'').replace(/,.*$/,''):`${num('wins')||0}-${num('losses')||0}`;
   return{id:String(t.id||''),abbr:t.abbreviation||'',loc:t.location||'',name:t.name||'',disp:t.displayName||'',c:t.color||'',rec,seed:num('playoffSeed'),pct:num('winPercent'),pts:num('points'),gb:(v('gamesBehind')||{}).displayValue||'',conf:(()=>{const s=v('vs. Conf.')||st.find(x=>x.type==='vsconf');return s?s.displayValue:''})(),strk:(v('streak')||{}).displayValue||'',rank:x.rank,comp:x.comp}});
  const nm=String(c.name||'');return{name:/Football Conference$/.test(nm)&&c.abbreviation?c.abbreviation:nm.replace(/ Conference$/,''),abbr:c.abbreviation||'',rows}})}
// AP Top 25 for college: team id → rank (cached 6 hours)
async function apRanks(sp){if(sp!=='cbb'&&sp!=='cfb')return new Map();const K='sa-ap-'+sp;
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<6*36e5)return new Map(c.rows)}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${STF[sp]}/rankings`);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();
 const k=(j.rankings||[]).find(x=>x.type==='ap')||(j.rankings||[])[0]||{},rows=(k.ranks||[]).filter(x=>x.team&&x.current<=25).map(x=>[String(x.team.id),x.current]);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),rows}))}catch(e){}return new Map(rows)}
async function standingsFull(sp){if(!STF[sp])return[];const K='sa-standings-full3-'+sp;
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<3*36e5&&c.confs.length)return c.confs}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/v2/sports/${STF[sp]}/standings`);if(!r.ok)throw new Error('HTTP '+r.status);const confs=parseStandingsFull(await r.json(),sp);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),confs}))}catch(e){}return confs}
// ---------- where to bet on a game: Robinhood, Polymarket and Kalshi ----------
// Polymarket's game pages are found through its public search (it allows websites to read it).
// Kalshi doesn't, so its game page is built from the schedule the way Kalshi names games
// (KXNBAGAME-26DEC09GSWLAC). Robinhood's game pages have random ids, so they can't be linked to directly.
const POLY={nba:'nba',nfl:'nfl',nhl:'nhl',cbb:'cbb',cfb:'cfb'};
const etDay=iso=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(iso)).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}`};
const nrmT=s=>String(s||'').toLowerCase().replace(/\bst\b\.?/g,'state').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
async function polyLink(sp,g){if(!POLY[sp]||!g||!g.t)return null;const d=etDay(g.t),days=[d,etDay(Date.parse(g.t)-864e5),etDay(Date.parse(g.t)+864e5)];
 const want=t=>[t.name,t.loc].map(nrmT).filter(Boolean);const hit=(title,t)=>{const T=nrmT(title);return want(t).some(w=>T.includes(w))};
 for(const q of[`${g.a.name||g.a.loc} ${g.h.name||g.h.loc}`,`${g.a.loc} ${g.h.loc}`]){
  try{const r=await fetch(`https://gamma-api.polymarket.com/public-search?q=${encodeURIComponent(q)}&limit_per_type=20&events_status=active`);if(!r.ok)continue;const j=await r.json();
   const ev=(j.events||[]).filter(e=>{const m=String(e.slug||'').match(new RegExp(`^${POLY[sp]}-[a-z0-9]+-[a-z0-9]+-(\\d{4}-\\d{2}-\\d{2})$`));return m&&days.includes(m[1])&&hit(e.title,g.a)&&hit(e.title,g.h)});
   if(ev.length){ev.sort((a,b)=>(a.slug.endsWith(d)?0:1)-(b.slug.endsWith(d)?0:1));return`https://polymarket.com/event/${ev[0].slug}`}}catch(e){}}
 return null}
const KX_SER={nba:'KXNBAGAME',nhl:'KXNHLGAME',nfl:'KXNFLGAME'};
// ESPN code → Kalshi code where they differ (checked against Kalshi's own game lists, Dec 2026). A wrong code
// sends Kalshi to a different game, so these matter.
const KX_FIX={nba:{GS:'GSW',NY:'NYK',SA:'SAS',NO:'NOP',UTAH:'UTA',WSH:'WAS'},nhl:{UTAH:'UTA'},nfl:{WSH:'WAS',JAX:'JAC'}};
function kalshiLink(sp,g){if(!KX_SER[sp]||!g||!g.t||!g.a.abbr||!g.h.abbr)return null;const f=KX_FIX[sp]||{},c=a=>(f[a]||a).toUpperCase();
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'2-digit',month:'short',day:'2-digit'}).formatToParts(new Date(g.t)).map(x=>[x.type,x.value]));
 const ev=`${KX_SER[sp]}-${p.year}${String(p.month).toUpperCase()}${p.day}${c(g.a.abbr)}${c(g.h.abbr)}`;
 return`https://kalshi.com/markets/${KX_SER[sp].toLowerCase()}/${sp}-game/${ev.toLowerCase()}`}
// Robinhood: robinhood.com/us/en/prediction-markets/<league>/events/<away>-vs-<home>-<mon>-<dd>-<yyyy>/ (the page also
// answers without the random code Robinhood adds at the end). Teams go by city or school; teams sharing a city add
// their first letter (los-angeles-l = Lakers, new-york-j = Jets). Checked against Robinhood's pages, Dec 2026: NBA, NHL
// and NFL almost always match; college mostly does (schools Robinhood names differently are in RH_FIX).
const RH_LG={nba:'mens-pro-basketball',nhl:'mens-pro-hockey',nfl:'pro-football',cbb:'college-basketball',cfb:'college-football'};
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
function betLinks(sp,g){const r=rhLink(sp,g),p=pmusLink(sp,g),k=kalshiLink(sp,g);return{robinhood:r,polymarket:p,kalshi:k?{url:k,sure:true}:null}}
async function standings(sp){if(!ST_PATH[sp])return null;const K='sa-standings3-'+sp;
 try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&Date.now()-c.at<6*36e5&&c.rows.length)return new Map(c.rows)}catch(e){}
 const r=await fetch(`https://site.api.espn.com/apis/v2/sports/${ST_PATH[sp]}/standings`);if(!r.ok)throw new Error('HTTP '+r.status);const m=parseStandings(await r.json(),sp);
 try{localStorage.setItem(K,JSON.stringify({at:Date.now(),rows:[...m]}))}catch(e){}return m}
// ESPN's detailed odds for one game: DraftKings pregame and, once it starts, DraftKings live odds
const CORE={nba:'basketball/leagues/nba',nfl:'football/leagues/nfl',nhl:'hockey/leagues/nhl',cbb:'basketball/leagues/mens-college-basketball',cfb:'football/leagues/college-football'};
function parseOdds(j){const out={live:null,pre:null};const s=v=>v==null||v===''?null:String(v);
 for(const i of(j&&j.items)||[]){const name=String(i.provider&&i.provider.name||''),h=i.homeTeamOdds||{},a=i.awayTeamOdds||{};
  const o={prov:name.replace('Draft Kings','DraftKings').replace(/ - Live Odds$/i,' live'),mlH:s(h.moneyLine),mlA:s(a.moneyLine),spH:i.spread!=null?s(i.spread):null,spHo:s(h.spreadOdds),spAo:s(a.spreadOdds),tot:s(i.overUnder),ov:s(i.overOdds),un:s(i.underOdds)};
  if(/live/i.test(name)){if(!out.live)out.live=o}else if(!out.pre)out.pre=o}
 return out}
async function odds(sp,id,signal){if(!CORE[sp])return null;const r=await fetch(`https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/events/${id}/competitions/${id}/odds`,{cache:'no-store',signal});if(!r.ok)throw new Error('HTTP '+r.status);return parseOdds(await r.json())}
return{openBet,rhLink,pmusLink,special,evTag,evIcon,gotd,GOTD_IC,apRanks,recOf,followed,isFollowed,toggleFollow,wireFollow,parseStandingsFull,standingsFull,polyLink,kalshiLink,betLinks,etDay,phase,parseOdds,odds,status,fmtP,parseStandings,standings,SUMMARY,LEAGUES,NAME,PROS,esc,num,ymd,today,shiftDay,dayLabel,amP,amTxt,parse,name,sub,colors,teamHex,tm,fetchDay,srcText,offline,card,matches,sendToLab,takePending}})();
if(typeof module!=='undefined')module.exports={GL};
