// Sports Algo lab, part 7 of 7: Load a Game, start-up, header game picker, Player Stats, Other tab and parlays.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// ---------- Load a Game: pick a league and day, list ESPN's games (upcoming, live and final), load one (loader.js) ----------
const PG={sport:st.sport,date:GL.today(),ctl:null,games:[],src:'',sel:null,seen:false};
// fight bets state: declared up here because the start-up below draws the lab (update → fbRender) before the Fight Bets section further down runs
const FB={};
const HOWL={ko:'by KO/TKO',sub:'by submission',dec:'by decision',fin:'inside the distance'};
const fbPrice=v=>{let p=toProb(v,st.fmt);if(!isFinite(p))p=toProb(v,'am');if(!isFinite(p)&&/%$/.test(String(v).trim()))p=toProb(String(v).replace('%',''),'prob');return p};
function pgRender(){const L=$('pgList'),q=$('pgFind').value.trim().toLowerCase(),list=PG.games.filter(g=>GL.matches(g,q));
 const n=PG.games.length,withL=PG.games.filter(g=>g.o).length;
 $('pgCount').textContent=n?`${n} ${PG.sport==='mma'?'fight':'game'}${n>1?'s':''}${withL<n?`, ${withL} with lines`:''}${q?` · ${list.length} shown`:''}`:'';
 $('pgSrc').textContent=PG.src;
 L.innerHTML=list.length?list.map(g=>GL.card(g,PG.sport,{sel:PG.sel})).join(''):`<div class="pg-empty">${n?'No team matches that search.':`No ${GL.NAME[PG.sport]} games on this day.`}</div>`}
async function pgFetch(){$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));
 if(PG.ctl)PG.ctl.abort();const ctl=new AbortController();PG.ctl=ctl;
 $('pgList').innerHTML=Array.from({length:6},()=>'<div class="pg-sk"></div>').join('');$('pgCount').textContent='Loading games…';$('pgSrc').textContent='';
 try{const r=await GL.fetchDay(PG.sport,PG.date,ctl.signal);if(PG.ctl!==ctl)return;PG.games=r.games;PG.src=GL.srcText(r.src);pgRender()}
 catch(e){if(ctl.signal.aborted)return;PG.games=[];$('pgCount').textContent='';$('pgSrc').textContent='';$('pgList').innerHTML=`<div class="pg-empty">${GL.esc(GL.offline())}</div>`}}
// fill the lab from one game: teams, colors and the pregame lines as both the original and the live lines
function pgLoad(g,sp=PG.sport){const o=g.o||{};
 if(sp!==st.sport)setSport(sp);
 if(sp==='mma')return mmaLoad(g);
 qPrev=qSnap();$('qUndo').disabled=false;
 const A=GL.name(g.a,sp),H=GL.name(g.h,sp),cA=GL.teamHex(g.a,sp,null),cH=GL.teamHex(g.h,sp,cA);
 const P=v=>{const p=GL.amP(v);return isFinite(p)?p:''},sh=num(o.spH),tot=num(o.tot);
 const N={...BLANK(sp),awayName:A,homeName:H,awayColor:cA,homeColor:cH,
  preMLa:P(o.mlA),preMLh:P(o.mlH),mlA:P(o.mlA),mlH:P(o.mlH),
  preSp:isFinite(sh)?fmtLine(sh):'',spLine:isFinite(sh)?fmtLine(sh):'',spH:P(o.spHo),spA:P(o.spAo),
  preTot:isFinite(tot)?String(tot):'',totLine:isFinite(tot)?String(tot):'',ov:P(o.ov),un:P(o.un)};
 // where the game is now, from the card (the live feed takes over within a second or two)
 if(g.st!=='pre'&&g.a&&g.h&&g.a.score!=null&&g.h.score!=null){const c=SPORTS[sp];N.as=String(g.a.score);N.hs=String(g.h.score);
  if(sp==='mlb'){N.period=g.st==='post'?'99':String(Math.min(15,Math.max(1,g.per||1)));const sd=String(g.sd||'');N.half=/^(bot|end)/i.test(sd)?'bot':'top';
   if(g.sit){N.outs=String(g.sit.outs||0);N.bases=String(g.sit.b||0)}if(/^(mid|end)/i.test(sd))N.outs='3'}
  else if(g.st==='post'){N.period=String(c.per);N.clock='0:00'}
  else{N.period=g.half&&c.per%2===0?'ht':String(Math.min(Math.max(1,g.per||1),c.per+1));N.clock=g.half?'':String(g.clock||'')}}
 st.preOn=true;st.runOn=false;load(N);update();$('quick').value=quickNow();
 PG.sel=g.id;if(PG.sport===sp)pgRender();
 // a bracket game ESPN hasn't listed yet (id x-…) has no live feed to follow
 if(/^x-/.test(String(g.id))){if(LF.id)lfSet(null,null,null,false)}else lfSet(sp,g.id,g.t,true);LF.game={t:g.t,a:{id:g.a.id||'',abbr:g.a.abbr,loc:g.a.loc,name:g.a.name,rec:g.a.rec||''},h:{id:g.h.id||'',abbr:g.h.abbr,loc:g.h.loc,name:g.h.name,rec:g.h.rec||''}};blkFind();scoreboard();
 const lines=[];if(isFinite(GL.amP(o.mlH))&&isFinite(GL.amP(o.mlA))){const hf=GL.amP(o.mlH)>=GL.amP(o.mlA);lines.push(`${hf?H:A} ${GL.amTxt(hf?o.mlH:o.mlA)}`)}
 if(isFinite(sh))lines.push(sh===0?'spread pick':`${sh<0?H:A} −${Math.abs(sh)}`);if(isFinite(tot))lines.push(`total ${tot}`);
 const m=$('pgMsg');m.hidden=false;m.className='pg-done';
 m.innerHTML=`<span class="ok"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Loaded <b>${esc(A)} at ${esc(H)}</b> · ${esc(GL.NAME[sp])} · ${esc(new Date(g.t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}${lines.length?` · pregame ${esc(lines.join(', '))}`:' · no pregame lines'}${g.st==='in'?' · following it live: score, clock and live lines fill in as it goes':g.st==='post'?' · final score loaded':''}</span><button type="button" class="btn sm" id="pgTop">See the model</button>`;
 $('pgTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));return{A,H}}

// fill the lab from one fight: fighters (red corner as home), scheduled rounds, DraftKings' moneylines and rounds total
function mmaLoad(g){const o=g.o||{},sp='mma',m=g.mma||{};qPrev=qSnap();$('qUndo').disabled=false;
 const P=v=>{const p=GL.amP(v);return isFinite(p)?p:''},tot=num(o.tot),A=g.a.loc,H=g.h.loc;
 const N={...BLANK(sp),awayName:A,homeName:H,rounds:String(m.R||3),as:'0',hs:'0',preMLa:P(o.mlA),preMLh:P(o.mlH),mlA:P(o.mlA),mlH:P(o.mlH),preTot:isFinite(tot)?String(tot):'',totLine:isFinite(tot)?String(tot):'',ov:P(o.ov),un:P(o.un)};
 st.preOn=true;st.runOn=false;$('rounds').value=N.rounds;load(N);update();
 PG.sel=g.id;if(PG.sport===sp)pgRender();
 lfSet(sp,g.id,g.t,true);LF.game={t:g.t,mma:m,a:{abbr:g.a.abbr,loc:A,name:g.a.name,rec:g.a.rec||''},h:{abbr:g.h.abbr,loc:H,name:g.h.name,rec:g.h.rec||''}};blkFind();scoreboard();
 const lines=[];if(isFinite(GL.amP(o.mlH))&&isFinite(GL.amP(o.mlA))){const hf=GL.amP(o.mlH)>=GL.amP(o.mlA);lines.push(`${hf?H:A} ${GL.amTxt(hf?o.mlH:o.mlA)}`)}if(isFinite(tot))lines.push(`${tot} rounds`);
 const msg=$('pgMsg');msg.hidden=false;msg.className='pg-done';
 msg.innerHTML=`<span class="ok"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Loaded <b>${esc(A)} vs ${esc(H)}</b> · ${esc(m.lg||'MMA')}${m.wc?' '+esc(m.wc):''} · ${m.R||3} rounds · ${esc(new Date(g.t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}${lines.length?` · pregame ${esc(lines.join(', '))}`:' · no pregame lines'}${g.st==='in'?' · following it live: the round and clock fill in as it goes':g.st==='post'?' · the fight is over':''}</span><button type="button" class="btn sm" id="pgTop">See the model</button>`;
 $('pgTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));return{A,H}}
$('pgUp').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
{const tt=$('toTop');let raf=0;const chk=()=>{raf=0;tt.hidden=window.scrollY<window.innerHeight*.9};addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(chk)},{passive:true});tt.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));chk()}
$('pgSports').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;PG.sport=b.dataset.s;pgFetch()});
$('pgPrev').addEventListener('click',()=>{PG.date=GL.shiftDay(PG.date,-1);pgFetch()});
$('pgNext').addEventListener('click',()=>{PG.date=GL.shiftDay(PG.date,1);pgFetch()});
$('pgToday').addEventListener('click',()=>{PG.date=GL.today();pgFetch()});
$('pgDate').addEventListener('change',()=>{if($('pgDate').value){PG.date=$('pgDate').value;pgFetch()}});
$('pgFind').addEventListener('input',pgRender);
GL.wireFollow($('pgList'),(sp,id)=>PG.games.find(g=>String(g.id)===String(id)),()=>pgRender());
$('pgList').addEventListener('click',e=>{const b=e.target.closest('.gm');if(!b)return;const g=PG.games.find(x=>x.id===b.dataset.id);if(g)pgLoad(g)});
// fetch the first time the box comes into view, in the league you're on
{$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));
 const pgIO=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&!PG.seen){PG.seen=true;if(!PG.games.length){PG.sport=st.sport;pgFetch()}pgIO.disconnect()}},{rootMargin:'300px'});pgIO.observe($('pgSec'))}
st.saved={};st.preOn=true; // every launch starts with an empty game and the pregame lines open
const g=st.g||GDEF;GLOBAL.forEach(k=>$(k).value=g[k]??GDEF[k]);
// the max price you take went from 80% to 75%, then 70% (Dec 2026): move a setting still on an old default
if(!st.mx70){if(['80','75'].includes(String($('maxp').value).trim()))$('maxp').value='70';st.mx75=true;st.mx70=true}
const TS=tabState();if(TS){st.sport=TS.sport;if(TS.preOn!=null)st.preOn=TS.preOn}
load(TS?TS.snap:BLANK(st.sport));pressed();setTab(['state','rate','other','bets'].includes(st.tab)?st.tab:'state');update();btRender();bfInit();setTimeout(btSweep,3000);setInterval(()=>{if(!document.hidden&&BT.openCount())btSweep()},120e3);
// after a reload: follow the same game again; the feed fetches the newest score straight away
if(TS&&TS.live&&TS.live.id){if(TS.kson===false)KS.on=false;if(TS.pgSel)PG.sel=TS.pgSel;lfSet(TS.live.sp,TS.live.id,TS.live.t,true);(TS.live.held||[]).forEach(k=>LF.held.add(k));if(TS.live.game){LF.game=TS.live.game;blkFind()}lfUI();scoreboard()}
$('qMsg').textContent='Edit the numbers that changed and press Enter. Esc resets.';
// ---------- Load game from the header (js/shared/game-picker.js) ----------
GP.init({current:()=>LF.id,onPick:(g,sp,date)=>{PG.sport=sp;try{PG.date=date}catch(x){}pgLoad(g,sp);window.scrollTo({top:0,behavior:'smooth'})}});

// a game picked on the home page: load it and show it in the Load a Game box
{const p=GL.takePending();if(p){PG.sport=p.sp;try{PG.date=GL.ymd(new Date(p.g.t))}catch(e){}pgLoad(p.g,p.sp);PG.seen=true;
 GL.fetchDay(PG.sport,PG.date).then(r=>{PG.games=r.games;PG.src=GL.srcText(r.src);$('pgDate').value=PG.date;[...$('pgSports').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===PG.sport));pgRender()}).catch(()=>{PG.games=[p.g];PG.src='';pgRender()});
 $('qMsg').textContent=`Loaded ${GL.name(p.g.a,p.sp)} at ${GL.name(p.g.h,p.sp)} from the home page.`;
 try{history.replaceState(null,'',location.pathname)}catch(e){}}}

// ---------- Player Stats: the box score of the game the lab is following (same ESPN feed, every 20 s) ----------
const PSV={side:'a',sort:{},open:null};
// a column: label, the value to show, the value to sort by. Fractions (FG 3/9) sort by makes, then attempts.
const PSC=(l,k,o={})=>({l,k,...o});
const PSCOLS={
 bb:[PSC('MIN','minutes',{raw:1}),PSC('PTS','points'),PSC('REB','rebounds'),PSC('AST','assists'),PSC('FG','fieldGoalsMade',{fr:'fieldGoalsAttempted'}),PSC('3PT','threePointFieldGoalsMade',{fr:'threePointFieldGoalsAttempted'}),PSC('PRA','pra',{hi:1}),PSC('STL','steals'),PSC('BLK','blocks'),PSC('PF','fouls')],
 hk:[PSC('G','goals'),PSC('A','assists'),PSC('PTS','hpoints',{hi:1}),PSC('SOG','shots'),PSC('HIT','hits'),PSC('TOI','timeOnIce',{raw:1}),PSC('+/-','plusMinus')],
 hkG:[PSC('SA','shotsAgainst'),PSC('SV','saves'),PSC('GA','goalsAgainst'),PSC('SV%','savePct',{raw:1})],
 mlbB:[PSC('H-AB','hits',{fr:'atBats'}),PSC('R','runs'),PSC('H','hits'),PSC('RBI','RBIs'),PSC('HR','homeRuns'),PSC('BB','walks'),PSC('K','strikeouts'),PSC('H+R+RBI','hrr',{hi:1})],
 mlbP:[PSC('IP','pOuts',{ip:1}),PSC('H','hits',{cat:1}),PSC('R','runs',{cat:1}),PSC('ER','earnedRuns'),PSC('BB','walks',{cat:1}),PSC('K','pK'),PSC('PC','pitches',{cat:1})],
 fbP:[PSC('C/ATT','completions',{fr:'passingAttempts'}),PSC('YDS','passingYards'),PSC('TD','passingTouchdowns'),PSC('INT','interceptions')],
 fbR:[PSC('CAR','rushingAttempts'),PSC('YDS','rushingYards'),PSC('TD','rushingTouchdowns')],
 fbC:[PSC('REC','receptions'),PSC('YDS','receivingYards'),PSC('TD','receivingTouchdowns'),PSC('TGT','receivingTargets')]};
function psRender(){const body=$('psBody');if(!body)return;const here=LF.id&&LF.sp===st.sport,N=names();
 $('psTeam').innerHTML=here?['a','h'].map(k=>`<button type="button" data-side="${k}" aria-pressed="${PSV.side===k}">${esc(k==='a'?N.a:N.h)}</button>`).join(''):'';
 if(!here){$('psSrc').textContent='';body.innerHTML='<p class="cap">No game loaded.</p>';return}
 const J=LF.raw,P=J?PS.parse(J):[];$('psSrc').textContent=P.length?['ESPN box score',LF.st==='final'?'final':LF.last?'updated '+lfAgo():''].filter(Boolean).join(' · '):prList().length?'ESPN rosters · before the game':'';
 if(!P.length&&prList().length){body.innerHTML=prTable(prList().filter(p=>p.side===PSV.side));const xi=body.querySelector('tr.ps-x.open .ps-xi'),rp=PSV.open&&prList().find(q=>'roster:'+q.id===PSV.open);if(xi&&rp)psAth(xi,rp);return}
 if(!P.length){prLoad();body.innerHTML=PR.busy&&PR.key===prKey()?'<p class="cap">Loading both rosters…</p>':`<p class="cap">${LF.st==='pre'||LF.st==='wait'?'The game hasn’t started yet.':'No box score yet.'}</p>`;return}
 const N0=names(),f=PS.fam(st.sport),mine=P.filter(p=>p.side===PSV.side||(!p.side&&PSV.side==='a')),live=LF.st==='live';
 const sit=(J&&(J.situation||(J.header&&J.header.competitions&&J.header.competitions[0]&&J.header.competitions[0].situation)))||{};
 const sid=x=>x&&String((x.athlete&&x.athlete.id)||x.playerId||x.id||'');
 const fmt=v=>v==null||v===''||(typeof v==='number'&&!isFinite(v))?'–':typeof v==='number'?String(Math.round(v*10)/10):String(v);
 const raw=(p,cat,key)=>{const c=p.cats[cat]||Object.values(p.cats)[0];if(!c)return '';let i=c.keys.indexOf(key);if(i<0)i=c.keys.findIndex(k=>k.split(/[-/]/)[0]===key);return i<0?'':c.stats[i]};
 const cv=(p,c,cat)=>{if(p.dnp)return{show:'–',sv:NaN};if(c.cat||c.raw){const r=raw(p,cat,c.k);return{show:r===''?'–':r,sv:c.raw&&/:/.test(r)?r.split(':').reduce((m,x)=>m*60+(+x||0),0):parseFloat(String(r).replace(/[^0-9.\-]/g,''))}}
  if(c.ip){const o=p.v.pOuts;return{show:isFinite(o)?Math.floor(o/3)+'.'+o%3:'–',sv:o}}
  const v=p.v[c.k];if(c.fr){const t=p.v[c.fr];return{show:isFinite(v)&&isFinite(t)?`${v}/${t}`:'–',sv:(isFinite(v)?v:-1)*1000+(isFinite(t)?t:0)}}
  return{show:fmt(v),sv:v}};
 const table=(id,title,rows,cols,cat)=>{if(!rows.length)return '';
  // who is in the game right now: ESPN's own flag (the five on the floor in basketball, the pitcher on the mound) while it's live;
  // baseball batters use the live situation's batter. Skipped when ESPN marks everyone in (football) or no one (hockey).
  const on=new Set();if(live){const fl=rows.filter(p=>p.act[cat]);if(fl.length&&fl.length<rows.length)fl.forEach(p=>on.add(p.id));
   if(f==='mlb'&&cat==='batting'){on.clear();const b=sid(sit.batter);if(b)on.add(b)}}
  const S=PSV.sort[id]||{k:'',d:-1},ci=cols.findIndex(c=>c.l===S.k);
  const ord=p=>p.ordc[cat]!=null&&p.ordc[cat]>=0?p.ordc[cat]:p.ord;
  const R=rows.slice().sort((a,b)=>{if(a.dnp!==b.dnp)return a.dnp?1:-1;if(ci<0)return(ord(a)-ord(b))*(S.d>0?-1:1);
   const x=cv(a,cols[ci],cat).sv,y=cv(b,cols[ci],cat).sv,nx=isFinite(x)?x:-1e9,ny=isFinite(y)?y:-1e9;return(ny-nx)*(S.d<0?1:-1)||ord(a)-ord(b)});
  const th=(l,key,cls='')=>{const sel=S.k===key;return `<th scope="col" class="${cls}${sel?' on':''}" aria-sort="${sel?(S.d<0?'descending':'ascending'):'none'}"><button type="button" class="ps-so" data-t="${id}" data-k="${esc(key)}">${esc(l)}<i aria-hidden="true">${sel?(key===''?(S.d<0?'':'↑'):(S.d<0?'↓':'↑')):''}</i></button></th>`};
  const n=cols.length+2;
  return `<div class="ps-t"><p class="ps-cap">${title}</p><table><thead><tr>${th('Player','','ps-pc')}${cols.map(c=>th(c.l,c.l,c.hi?'ps-hi':'')).join('')}<th><span class="vh">Bet</span></th></tr></thead><tbody>${R.map(p=>{const isOn=on.has(p.id),op=PSV.open===id+':'+p.id;
   return `<tr class="ps-r${p.dnp?' dnp':''}${isOn?' on':''}${op?' open':''}" data-pk="${esc(id+':'+p.id)}"><th scope="row" class="ps-pl" tabindex="0"><span class="ps-nm">${isOn?`<i class="ps-on" title="${f==='mlb'?(cat==='batting'?'At bat now':'Pitching now'):'On the floor now'}"><span class="vh">In the game now</span></i>`:''}<b><span class="ps-sh">${esc(p.short||p.name)}</span><span class="ps-fn">${esc(p.name)}</span></b></span><small>${p.jersey?'#'+esc(p.jersey)+' · ':''}${esc(p.pos)}${p.starter?' · starter':''}${p.dnp?' · did not play':''}${p.v.firstTD===1?' · <b class="ps-ftd">first TD</b>':''}</small></th>${cols.map(c=>`<td${c.hi?' class="ps-hi"':''}>${esc(cv(p,c,cat).show)}</td>`).join('')}<td><button type="button" class="ps-bet" data-pid="${esc(p.id)}" title="Bet on ${esc(p.name)}">+ Bet</button></td></tr>
   <tr class="ps-x${op?' open':''}" aria-hidden="${!op}"><td colspan="${n}"><div class="ps-xw"><div class="ps-xi">${op?psCard(p,J):''}</div></div></td></tr>`}).join('')}</tbody></table></div>`};
 let h='';
 if(f==='bb')h=table('bb','',mine,PSCOLS.bb,Object.keys((mine[0]||{}).cats||{})[0]);
 else if(f==='hk'){const sk=mine.filter(p=>!p.goalie);h=table('hk','Skaters',sk,PSCOLS.hk,'forwards')+table('hkG','Goalies',mine.filter(p=>p.goalie),PSCOLS.hkG,'goalies')}
 else if(f==='mlb'){const has=c=>mine.filter(p=>p.cats[c]);h=table('mlbB','Batting',has('batting'),PSCOLS.mlbB,'batting')+table('mlbP','Pitching',has('pitching'),PSCOLS.mlbP,'pitching')}
 else{const has=c=>mine.filter(p=>p.cats[c]);const ft=PS.firstTD(J,P),pn=['','1st','2nd','3rd','4th'];h=`<p class="cap ps-ftdl">First touchdown: ${ft?`<b>${esc(ft.name||'unknown')}</b>${ft.side?` (${esc(N0[ft.side]||'')})`:''}${ft.period?` · ${ft.period<=4?pn[ft.period]:'OT'}${ft.clock?' '+esc(ft.clock):''}`:''}`:LF.st==='final'?'none (no touchdowns)':'not yet'}</p>`+table('fbP','Passing',has('passing'),PSCOLS.fbP,'passing')+table('fbR','Rushing',has('rushing'),PSCOLS.fbR,'rushing')+table('fbC','Receiving',has('receiving'),PSCOLS.fbC,'receiving')}
 body.innerHTML=h||'<p class="cap">No stats for this team yet.</p>';
 {const xi=PSV.open&&body.querySelector('tr.ps-x.open .ps-xi'),pid=PSV.open&&PSV.open.split(':')[1],p=xi&&P.find(q=>q.id===pid);if(p)psAth(xi,p)}}
// the expanded player card: headshot, a game photo from ESPN's news and highlights (else any recent ESPN photo of the player, else a team card), full name, season stats
function psCard(p,J){const ph=PS.photo(J,p),lg=st.sport,col=p.teamColor||(typeof teamColor==='function'&&teamColor(p.teamName,null,st.sport))||'';
 const logo=p.teamLogo||(p.teamId?`https://a.espncdn.com/i/teamlogos/${lg==='cbb'||lg==='cfb'?'ncaa':lg}/500/${lg==='cbb'||lg==='cfb'?p.teamId:p.team.toLowerCase()}.png`:'');
 return `${typeof ATH!=='undefined'?ATH.avatarHTML(lg,p,'ps-ph ps-hs','ps-ini'):''}
 <figure class="ps-ph ps-ig${ph?'':' ps-tc'}"${col?` style="--tc:${esc(col)}"`:''}>${ph?`<img src="${esc(ph)}" alt="${esc(p.name)} in this game" loading="lazy" onerror="this.parentNode.classList.add('ps-tc');this.remove()">`:''}<span class="ps-tcw">${logo?`<img src="${esc(logo)}" alt="" onerror="this.remove()">`:''}<b>${p.jersey?'#'+esc(p.jersey):''}</b></span><figcaption>${ph?'From this game':'No game photo yet'}</figcaption></figure>
 <div class="ps-xt"><b>${esc(p.name)}</b><span>${[p.jersey?'#'+p.jersey:'',p.pos,p.teamName||(p.side?names()[p.side]:''),p.ht,p.wt].filter(Boolean).map(esc).join(' · ')}</span>${p.starter?'<span class="ps-tag">Starter</span>':''}</div>
 <div class="ps-ath">${PSA.has(p.id)?psAthHTML(PSA.get(p.id)):typeof ATH!=='undefined'&&ATH.ok(lg)?'<small class="cap">Loading season stats…</small>':''}</div>`}
// season stats (and, when this game has no photo of the player, any recent ESPN photo of them) from the player's ESPN page
const PSA=new Map();
const psAthHTML=o=>ATH.seasonHTML(o,12)||'<small class="cap">No season stats yet.</small>';
function psPhoto(box,p,o){const fig=box.querySelector('.ps-ig');if(!fig||!fig.classList.contains('ps-tc')||!o||!o.photo||fig.querySelector(':scope>img'))return;
 fig.classList.remove('ps-tc');fig.insertAdjacentHTML('afterbegin',`<img src="${esc(o.photo)}" alt="${esc(p.name)}" loading="lazy" onerror="this.parentNode.classList.add('ps-tc');this.remove()">`);const cap=fig.querySelector('figcaption');if(cap)cap.textContent='Recent photo'}
function psAth(box,p){if(!box||typeof ATH==='undefined'||!ATH.ok(st.sport))return;
 if(PSA.has(p.id)){psPhoto(box,p,PSA.get(p.id));return}
 ATH.overview(st.sport,p.id,p.name).then(o=>{PSA.set(p.id,o);if(!box.isConnected)return;const el=box.querySelector('.ps-ath');if(el)el.innerHTML=psAthHTML(o);psPhoto(box,p,o)})
  .catch(()=>{const el=box.isConnected&&box.querySelector('.ps-ath');if(el)el.innerHTML='<small class="cap">Season stats unavailable right now.</small>'})}
function psOpen(key){if(PSV.open===key)return;PSV.open=key;const body=$('psBody');
 body.querySelectorAll('tr.ps-x.open').forEach(x=>{x.classList.remove('open');x.setAttribute('aria-hidden','true');x.previousElementSibling.classList.remove('open')});
 if(!key)return;const r=[...body.querySelectorAll('tr.ps-r')].find(x=>x.dataset.pk===key);if(!r)return;const x=r.nextElementSibling;
 const pid=key.split(':')[1],p=(LF.raw?PS.parse(LF.raw):[]).find(q=>q.id===pid)||prList().find(q=>q.id===pid);if(!p)return;
 x.querySelector('.ps-xi').innerHTML=psCard(p,LF.raw);psAth(x.querySelector('.ps-xi'),p);r.classList.add('open');x.setAttribute('aria-hidden','false');requestAnimationFrame(()=>x.classList.add('open'))}
let psT=null;
const psKey=t=>{const r=t&&t.closest&&t.closest('tr.ps-r,tr.ps-x');return r?(r.classList.contains('ps-x')?r.previousElementSibling.dataset.pk:r.dataset.pk):null};
$('psBody').addEventListener('mouseover',e=>{const k=psKey(e.target);clearTimeout(psT);
 if(k&&!e.target.closest('.ps-bet'))psT=setTimeout(()=>psOpen(k),110); // hovering anywhere on a player row opens its card
 else if(k!==PSV.open)psT=setTimeout(()=>psOpen(null),160)});         // anywhere but the open player's rows closes it
$('psBody').addEventListener('mouseleave',()=>{clearTimeout(psT);psT=setTimeout(()=>psOpen(null),160)});
$('psBody').addEventListener('focusin',e=>{const th=e.target.closest('.ps-pl');if(th)psOpen(th.parentNode.dataset.pk)});
// tap/click a player row toggles its card (touch has no hover); + Bet still bets
$('psBody').addEventListener('click',e=>{if(e.target.closest('.ps-bet,.ps-so'))return;const k=psKey(e.target);if(k)psOpen(PSV.open===k?null:k)});
$('psBody').addEventListener('click',e=>{const b=e.target.closest('.ps-so');if(!b)return;const id=b.dataset.t,k=b.dataset.k,S=PSV.sort[id]||{k:'',d:-1};
 PSV.sort[id]=S.k===k?{k,d:-S.d}:{k,d:-1};psRender()});
$('psTeam').addEventListener('click',e=>{const b=e.target.closest('button[data-side]');if(b){PSV.side=b.dataset.side;psRender()}});
$('psBody').addEventListener('click',e=>{const b=e.target.closest('.ps-bet');if(!b)return;OT.kind='prop';otKind();otPlayers();$('oPlayer').value=b.dataset.pid;setTab('other');
 $('inputs').scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>$('oLine').focus(),300)});

// ---------- Other tab: player stats and anything else, and parlays ----------
const OT={kind:'prop'};
// ---------- Pregame rosters: until ESPN's box score has players, the player list comes from both teams' ESPN rosters ----------
// (ordered by ESPN's depth chart, else season numbers: js/core/athlete.js). Only for games less than PR_DAYS away. ESPN uses the same
// athlete ids in rosters and box scores, so a bet made from the roster settles from the box score like any other player bet.
const PR={key:'',list:[],busy:false,at:0},PR_DAYS=7;
const prKey=()=>LF.id&&LF.sp===st.sport?st.sport+':'+LF.id:'';
const prList=()=>PR.key&&PR.key===prKey()?PR.list:[];
function prWant(){if(!prKey()||typeof ATH==='undefined'||!ATH.ok(st.sport)||LF.st==='final')return false;
 const t=Date.parse(LF.t||(LF.game&&LF.game.t)||'');return isFinite(t)&&t-Date.now()<PR_DAYS*864e5}
async function prLoad(){const key=prKey(),G=LF.game||{},ia=G.a&&G.a.id,ih=G.h&&G.h.id;if(!prWant()||!ia||!ih||(LF.raw&&PS.parse(LF.raw).length))return;
 if(PR.key===key&&(PR.busy||PR.list.length||Date.now()-PR.at<60e3))return;
 const sp=st.sport;Object.assign(PR,{key,list:[],busy:true,at:Date.now()});
 const team=async(id,side)=>{const L=await ATH.roster(sp,id),[dc,lead]=await Promise.all([ATH.depth(sp,id,L.season,L),ATH.leaders(sp,id,L.season)]);
  return PS.rosterPlayers(sp,ATH.rank(sp,L,dc,lead),side)};
 let list=[];try{const[a,h]=await Promise.all([team(ia,'a'),team(ih,'h')]);list=a.concat(h)}catch(e){}
 if(PR.key!==key)return;PR.busy=false;PR.list=list;try{psRender();otPlayers()}catch(e){}}
function prTable(R){if(!R.length)return '<p class="cap">ESPN has no roster for this team.</p>';
 return `<p class="cap">The game hasn’t started yet. Players from ESPN’s roster, starters first — hover or tap a player for their card; log a player bet now and it settles from the box score.</p><div class="ps-t"><table><thead><tr><th scope="col" class="ps-pc">Player</th><th><span class="vh">Bet</span></th></tr></thead><tbody>${R.map(p=>{const op=PSV.open==='roster:'+p.id;
  return `<tr class="ps-r ps-rr${p.out?' dnp':''}${op?' open':''}" data-pk="roster:${esc(p.id)}"><th scope="row" class="ps-pl" tabindex="0"><span class="ps-nm">${typeof ATH!=='undefined'?ATH.avatarHTML(st.sport,p,'ps-av','ps-ini'):''}<b>${esc(p.name)}</b></span><small>${[p.jersey?'#'+p.jersey:'',p.pos,p.depthTxt,p.inj].filter(Boolean).map(esc).join(' · ')}</small></th><td><button type="button" class="ps-bet" data-pid="${esc(p.id)}" title="Bet on ${esc(p.name)}">+ Bet</button></td></tr>
  <tr class="ps-x${op?' open':''}" aria-hidden="${!op}"><td colspan="2"><div class="ps-xw"><div class="ps-xi">${op?psCard(p,null):''}</div></div></td></tr>`}).join('')}</tbody></table></div>`}
// the players you can pick in the Other tab: the box score once it has players, else the pregame rosters
function otList(){if(!prKey())return[];const P=LF.raw?PS.parse(LF.raw):[];if(P.length)return P.filter(p=>!p.dnp).sort((a,b)=>a.name.localeCompare(b.name));prLoad();return prList()}
function otKind(){document.querySelectorAll('#oKind button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===OT.kind));$('oProp').hidden=OT.kind!=='prop';$('oText').hidden=OT.kind!=='text';$('oErr').textContent=''}
function otPlayers(){const here=LF.id&&LF.sp===st.sport,P=otList(),N=names(),cur=$('oPlayer').value,ros=!!P.length&&!!P[0].roster;
 $('oPlayer').hidden=!P.length;$('oPName').hidden=!!P.length;
 if(P.length){const g=k=>P.filter(p=>p.side===k);$('oPlayer').innerHTML=[['a',N.a],['h',N.h]].map(([k,n])=>`<optgroup label="${esc(n)}">${g(k).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${p.pos?` (${esc(p.pos)})`:''}${p.inj?` · ${esc(p.inj)}`:''}</option>`).join('')}</optgroup>`).join('');if(cur&&P.some(p=>p.id===cur))$('oPlayer').value=cur}
 const sv=$('oStat').value;$('oStat').innerHTML=PS.props(st.sport).map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('');if(sv&&PS.props(st.sport).some(p=>p[0]===sv))$('oStat').value=sv;
 otYN();
 $('oGame').textContent=here?`Game: ${N.a} @ ${N.h}${ros?' · players from ESPN’s rosters until the game starts':P.length?'':PR.busy&&PR.key===prKey()?' · loading both rosters…':prWant()?' · type the name: ESPN’s rosters didn’t load':` · type the name: the player list appears when the game is less than ${PR_DAYS} days away`}`:'No game loaded: load one from the header so the bet can settle itself. Otherwise you mark it won or lost.'}
function otBet(){const here=LF.id&&LF.sp===st.sport,N=names();$('oErr').textContent='';
 if(OT.kind==='text'){const d=$('oDesc').value.trim();if(!d){$('oErr').textContent='Say what the bet is first.';return null}return{rule:{m:'other'},label:d}}
 const P=here?otList():[],p=P.find(x=>x.id===$('oPlayer').value),name=p?p.name:$('oPName').value.trim(),stat=$('oStat').value,L=num($('oLine').value);
 if(!name){$('oErr').textContent='Pick or type the player.';return null}
 if(!PS.yesNo(stat)&&!isFinite(L)){$('oErr').textContent='Enter the line, like 25.5.';return null}
 const rule={m:'prop',pid:p?p.id:null,pname:name,stat,L:PS.yesNo(stat)?0.5:L,p:$('oOU').value};return{rule,label:PS.label(st.sport,rule)}}
document.querySelector('#oKind').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){OT.kind=b.dataset.k;otKind()}});
// yes/no stats (any touchdown, first touchdown) have no line: the over/under box becomes Yes or No
function otYN(){const yn=PS.yesNo($('oStat').value),o=$('oOU').options;$('w_oLine').hidden=yn;$('l_oOU').textContent=yn?'Yes or no':'Over or under';o[0].textContent=yn?'Yes':'Over';o[1].textContent=yn?'No':'Under'}
$('oStat').addEventListener('change',otYN);
['oLine','oDesc','oPName'].forEach(id=>$(id).addEventListener('input',()=>{$('oErr').textContent=''}));
$('oLog').addEventListener('click',()=>{const o=otBet();if(!o)return;btTicket({listed:NaN,cost:NaN,mp:NaN,edge:NaN,power:NaN},o.rule,o.label,null,'other')});
$('oLeg').addEventListener('click',()=>{const o=otBet();if(!o)return;plPush(o.rule,o.label);$('plErr').textContent='';document.getElementById('plLegs').scrollIntoView({behavior:'smooth',block:'nearest'})});
// parlay legs wait in this browser until you log the parlay, so you can switch games while building it
const PLK='sa-parlay';
const plGet=()=>{try{const v=JSON.parse(localStorage.getItem(PLK)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
function plSet(L){try{localStorage.setItem(PLK,JSON.stringify(L))}catch(e){}plRender()}
function plPush(rule,label){const here=LF.id&&LF.sp===st.sport,N=names();const L=plGet();L.push({label,sp:st.sport,gid:here?LF.id:null,gt:here?LF.t:null,away:N.a,home:N.h,rule});plSet(L)}
function plRender(){const L=plGet();$('plLegs').innerHTML=L.map((l,i)=>`<li><span><b>${esc(l.label)}</b><small>${esc((GL.NAME[l.sp]||'').toUpperCase())} · ${esc(l.away)} @ ${esc(l.home)}${l.gid?'':' · settles by hand'}</small></span><button type="button" data-rm="${i}" aria-label="Remove ${esc(l.label)}">×</button></li>`).join('')||'<li class="pl-none">No legs yet.</li>';
 $('plLog').disabled=L.length<2;$('plLog').textContent=L.length<2?'Log parlay (2+ legs)':`Log parlay (${L.length} legs)`;$('plClear').hidden=!L.length}
function plPicks(){const m=$('plM').value,N=names(),cur=$('plP').value;$('l_plP').textContent=m==='tot'?'Side':'Team';
 $('plP').innerHTML=m==='tot'?'<option value="o">Over</option><option value="u">Under</option>':`<option value="a">${esc(N.a)}</option><option value="h">${esc(N.h)}</option>`;if([...$('plP').options].some(o=>o.value===cur))$('plP').value=cur;
 $('w_plL').hidden=m==='ml';$('plL').placeholder=m==='tot'?'6.5':'-1.5'}
$('plM').addEventListener('change',plPicks);
$('plAdd').addEventListener('click',()=>{const m=$('plM').value,p=$('plP').value,L=num($('plL').value),N=names();$('plErr').textContent='';
 if(!(LF.id&&LF.sp===st.sport)&&!$('awayName').value.trim()){$('plErr').textContent='Load a game first (or type the teams in Current State).';return}
 if(m!=='ml'&&!isFinite(L)){$('plErr').textContent='Enter the line.';return}
 const team=p==='h'?N.h:N.a,rule=m==='ml'?{m:'ml',p,ex:'push'}:m==='sp'?{m:'sp',p,L,ex:'push'}:{m:'tot',p,L,ex:'push'};
 const label=m==='ml'?`${team} wins`:m==='sp'?`${team} ${fmtLine(L).replace('-','−')}`:`${p==='o'?'Over':'Under'} ${L}`;plPush(rule,label);$('plL').value=''});
$('plLegs').addEventListener('click',e=>{const b=e.target.closest('button[data-rm]');if(!b)return;const L=plGet();L.splice(+b.dataset.rm,1);plSet(L)});
$('plClear').addEventListener('click',()=>plSet([]));
$('plLog').addEventListener('click',()=>{const L=plGet();if(L.length<2)return;btTicket({listed:NaN,cost:NaN,mp:NaN,edge:NaN,power:NaN},{m:'parlay',legs:L},`Parlay: ${L.map(l=>l.label).join(' + ')}`,null,'parlay')});
window.addEventListener('storage',e=>{if(e.key===PLK)plRender()});
otKind();otPlayers();plPicks();plRender();psRender();

// ---------- Fight bets (MMA): moneyline, method of victory, round betting, total rounds, goes the distance ----------
// Priced by the fight model (model.js mmaProps). They log like Rate a Line bets and settle from the result.
function fbPicks(){const m=$('fbM').value,N=names(),cur=$('fbP').value;
 $('l_fbP').textContent=m==='tot'?'Over or under':m==='dist'?'Side':'Fighter';
 $('fbP').innerHTML=m==='tot'?'<option value="o">Over</option><option value="u">Under</option>':m==='dist'?'<option value="y">Goes the distance</option><option value="n">Ends inside the distance</option>':
  `<option value="h">${esc(N.h)} (red)</option><option value="a">${esc(N.a)} (blue)</option>${m==='rnd'?'<option value="x">Either fighter</option>':''}`;
 if([...$('fbP').options].some(o=>o.value===cur))$('fbP').value=cur;
 const R0=mmaR(),rc=$('fbR').value;$('fbR').innerHTML=Array.from({length:R0},(_,i)=>`<option value="${i+1}">Round ${i+1}</option>`).join('');if(+rc<=R0&&rc)$('fbR').value=rc;
 $('w_fbHow').hidden=m!=='mov';$('w_fbR').hidden=m!=='rnd';$('w_fbL').hidden=m!=='tot'}
// what's picked → {S for rate(), the rule, the label}
function fbSel(){const m=$('fbM').value,p=$('fbP').value,N=names(),who=p==='h'?N.h:p==='a'?N.a:'',how=$('fbHow').value,rd=+$('fbR').value||1,L=num($('fbL').value),price=fbPrice($('fbPrice').value);
 if(m==='tot'&&!isFinite(L))return{err:'Enter the rounds line, like 2.5.'};
 const S={mkt:m,pick:p,line:L,how,round:rd,price};
 const label=m==='ml'?`${who} wins`:m==='mov'?`${who} ${HOWL[how]}`:m==='rnd'?(p==='x'?`Fight ends in round ${rd}`:`${who} wins in round ${rd}`):m==='tot'?`${p==='u'?'Under':'Over'} ${L} rounds`:p==='n'?'Ends inside the distance':'Goes the distance';
 const rule=m==='mov'?BT.ruleFromRate('mov',p,NaN,null,false,how):m==='rnd'?BT.ruleFromRate('rnd',p,NaN,null,false,rd):BT.ruleFromRate(m,p,L,null,false);
 return{S,rule,label,price}}
// the board: every fighter's chances by method and by round, fair prices; click one to fill the form
function fbBoard(){const r=R&&R.r,P=r&&mmaProps(r),N=names();if(!P){$('fbBoard').innerHTML='';return}
 const cell=(p,attrs,t)=>`<button type="button" class="fb-c"${attrs} title="${esc(t)}: fair ${pct(p)} (${toAm(p)})"><b>${p>.0005?pct(p):'—'}</b><small>${p>.0005?toAm(p):''}</small></button>`;
 const row=k=>`<tr><th>${esc(k==='h'?N.h:N.a)}<i class="fb-dot ${k}"></i></th>${['ko','sub','dec'].map(h=>`<td>${cell(P.mov(k,h),` data-m="mov" data-p="${k}" data-how="${h}"`,`${k==='h'?N.h:N.a} ${HOWL[h]}`)}</td>`).join('')}<td>${cell(k==='h'?r.wH:1-r.wH,` data-m="ml" data-p="${k}"`,`${k==='h'?N.h:N.a} wins`)}</td></tr>`;
 const rrow=k=>`<tr><th>${k==='x'?'Either':esc(k==='h'?N.h:N.a)}${k==='x'?'':`<i class="fb-dot ${k}"></i>`}</th>${Array.from({length:P.R},(_,i)=>`<td>${cell(P.rnd(k,i+1),` data-m="rnd" data-p="${k}" data-r="${i+1}"`,`${k==='x'?'Fight ends':`${k==='h'?N.h:N.a} wins`} in round ${i+1}`)}</td>`).join('')}<td>${cell(P.dec(k),k==='x'?` data-m="dist" data-p="y"`:` data-m="mov" data-p="${k}" data-how="dec"`,k==='x'?'Goes the distance':`${k==='h'?N.h:N.a} by decision`)}</td></tr>`;
 $('fbBoard').innerHTML=`<table class="fb-t"><caption>Method of victory</caption><thead><tr><th></th><th>KO/TKO</th><th>Submission</th><th>Decision</th><th>Wins</th></tr></thead><tbody>${row('h')}${row('a')}</tbody></table>
  <table class="fb-t"><caption>Round betting</caption><thead><tr><th></th>${Array.from({length:P.R},(_,i)=>`<th>R${i+1}</th>`).join('')}<th>Decision</th></tr></thead><tbody>${rrow('h')}${rrow('a')}${rrow('x')}</tbody></table>
  <p class="cap">KO/TKO and submission split each fighter's finishes ${Math.round(P.KO*100)}/${Math.round((1-P.KO)*100)}, the UFC average; the lines don't say which. Rounds already over show —.</p>`}
function fbOut(){$('fbErr').textContent='';FB.cur=null;const r=R&&R.r;if(!r||!r.mma){$('fbOut').innerHTML='';return}
 const o=fbSel();if(o.err){$('fbOut').innerHTML=`<p class="cap">${esc(o.err)}</p>`;return}
 const x=rate(r,o.S,false,R.I.fee);if(!x){$('fbOut').innerHTML='';return}FB.cur={...o,x};
 if(!isFinite(x.score)){$('fbOut').innerHTML=`<p class="fb-line"><b>${esc(o.label)}</b>: model ${pct(x.mp)} · fair ${toAm(x.mp)}${x.push>.005?` · push ${pct(x.push)}`:''}. Enter your price to rate it.</p>`;return}
 const sc=x.score;$('fbOut').innerHTML=`<p class="fb-line"><b>${esc(o.label)}</b> at ${pct(o.price)} (${toAm(o.price)}): <span class="fb-sc" style="color:${pcol(sc)}">${sc.toFixed(1)}/10 · ${verdict(sc)}</span></p>
  <p class="cap">Model ${pct(x.mp)} (fair ${toAm(x.mp)}) · edge <b class="${x.edge>0?'pos':x.edge<0?'neg':''}">${pp(x.edge)} pts</b> · EV per $100 ${money(x.ev*100)}${x.ev>0&&R.I.bank>0?` · stake ${money(R.I.bank*x.kelly*R.I.kelly)}`:''}</p>`}
function fbRender(){const on=isMMA();$('fbCard').hidden=!on;$('otCardP').hidden=on;if(!on)return;
 if(FB.R!==mmaR()||FB.n!==names().h+names().a){FB.R=mmaR();FB.n=names().h+names().a;fbPicks()}fbBoard();fbOut()}
$('fbM').addEventListener('change',()=>{fbPicks();fbOut()});
['fbP','fbHow','fbR'].forEach(id=>$(id).addEventListener('change',fbOut));
['fbL','fbPrice'].forEach(id=>$(id).addEventListener('input',fbOut));
$('fbBoard').addEventListener('click',e=>{const b=e.target.closest('.fb-c');if(!b)return;$('fbM').value=b.dataset.m;fbPicks();$('fbP').value=b.dataset.p;
 if(b.dataset.how)$('fbHow').value=b.dataset.how;if(b.dataset.r)$('fbR').value=b.dataset.r;fbOut();$('fbPrice').focus()});
$('fbLog').addEventListener('click',()=>{fbOut();const c=FB.cur;if(!c){$('fbErr').textContent=$('fbErr').textContent||'Pick a bet first.';return}
 if(!isFinite(c.x.cost)){$('fbErr').textContent='Enter the price you were offered.';$('fbPrice').focus();return}
 btTicket({...c.x,listed:c.price,power:c.x.score},c.rule,c.label,null,'rate')});
$('fbLeg').addEventListener('click',()=>{const o=fbSel();if(o.err){$('fbErr').textContent=o.err;return}plPush(o.rule,o.label);$('plErr').textContent='';document.getElementById('plLegs').scrollIntoView({behavior:'smooth',block:'nearest'})});
