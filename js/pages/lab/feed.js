// Sports Algo lab, part 5 of 7: Live game feed, Bet links, Kalshi and DraftKings live prices.
// The lab is split across js/pages/lab/*.js. They share one scope and must load in the order lab.html lists them.
// ---------- Live game feed: refresh score, clock, period, possession and runs from ESPN (live.js) ----------
const LIVEF=['as','hs','period','clock','poss','ytg','dd','runA','runH','runMin','rounds','half','outs','bases'];
const LIVENAME={as:'Away score',hs:'Home score',period:'Period',clock:'Clock',poss:'Possession',ytg:'Yards to goal',dd:'Down',runA:'Run',runH:'Run',runMin:'Run minutes',half:'Half inning',outs:'Outs',bases:'Runners'};
const KS={on:true,ev:null,tried:false,busy:false,timer:null,last:0,fails:0,st:'',info:'',prev:{},got:null};
// ---------- Bet on this game: Robinhood, Polymarket and Kalshi, from a button beside the score ----------
// All three rows are always there; a site whose game page can't be found is grayed out with a dash.
const BLK_SITES=[['robinhood','Robinhood','robinhood.com'],['polymarket','Polymarket US','polymarket.us'],['kalshi','Kalshi','kalshi.com']];
const blk={got:false,run:0,links:null,busy:false,open:false,t:null};
function blkReset(){blk.got=false;blk.links=null;blk.busy=false;blk.run++;blkUI()}
async function blkFind(){if(typeof LF==='undefined'||!LF.id||!LF.game)return;const run=++blk.run,sp=LF.sp,g={t:LF.game.t||LF.t,a:LF.game.a,h:LF.game.h,mma:LF.game.mma};
 if(sp==='mma'){blk.busy=true;blkUI();await GL.mmaKalshi(g);if(run!==blk.run)return}
 // built from the teams and the date (no lookups, so nothing for a browser blocker to stop)
 blk.got=true;blk.busy=false;blk.links=GL.betLinks(sp,g);blkUI()}
function blkUI(){const box=$('blk');if(!box)return;const has=typeof LF!=='undefined'&&!!LF.id;box.hidden=!has;if(!has){blkShow(false);return}
 const L=blk.links||{},fav=d=>`<img class="blk-i" src="https://www.google.com/s2/favicons?domain=${d}&amp;sz=64" alt="" width="20" height="20" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('b'),{className:'blk-i blk-l',textContent:'${d[0].toUpperCase()}'}))">`;
 const why={robinhood:'Not listed for this game',polymarket:LF.sp==='mma'?'Fights aren\u2019t linked':'Not listed for this game',kalshi:'Only NBA, NFL, NHL and fights'};
 // what the link opens: the game, a best guess at the game (college on Robinhood), or the day's list (college on Polymarket US)
 const how=(k,x)=>k==='robinhood'&&!x.sure?['Best guess at the game page',"Built from the school names. If Robinhood says page not found, it doesn't list this game or names a school differently."]:k==='polymarket'&&!x.game?["Today's games list","Polymarket US names college teams its own way, so this opens its list of today's games."]:k==='kalshi'&&x.sure===false?['All fights','Kalshi\u2019s fight list (this fight wasn\u2019t matched)']:[LF.sp==='mma'?'Fight page':'Game page',''];
 // each row: icon, the site with a short note under it (what the link opens), an arrow
 $('blkList').innerHTML=BLK_SITES.map(([k,n,d])=>{const x=L[k];if(!x)return `<span class="blk-r off" aria-disabled="true">${fav(d)}<span class="blk-t"><span class="blk-n">${n}</span><small class="blk-s">${esc(why[k])}</small></span><span class="blk-a">—</span></span>`;
  const[u,t]=how(k,x);return `<a class="blk-r" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"${t?` title="${esc(t)}"`:''}>${fav(d)}<span class="blk-t"><span class="blk-n">${n}</span><small class="blk-s${u.startsWith('Best')||u.startsWith('Today')||u.startsWith('All')?' guess':''}">${esc(u)}</small></span><span class="blk-a" aria-hidden="true">↗</span></a>`}).join('');
 const n=BLK_SITES.filter(([k])=>L[k]).length;$('blkBtn').dataset.n=n;$('blkBtn').removeAttribute('title');$('blkBtn').setAttribute('aria-label',n?`Bet on this game: ${n} of 3 sites found`:'Bet on this game')}
function blkShow(o){if(o===blk.open)return;blk.open=o;$('blkPop').hidden=!o;$('blkBtn').setAttribute('aria-expanded',o)}
{const box=$('blk'),hov=matchMedia('(hover:hover)');
 box.addEventListener('mouseenter',()=>{if(!hov.matches)return;clearTimeout(blk.t);blkShow(true)});
 box.addEventListener('mouseleave',()=>{if(!hov.matches)return;clearTimeout(blk.t);blk.t=setTimeout(()=>blkShow(false),250)});
 $('blkBtn').addEventListener('click',e=>{e.stopPropagation();blkShow(!blk.open)});
 document.addEventListener('click',e=>{if(blk.open&&!box.contains(e.target))blkShow(false)});
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){blkShow(false);$('blkBtn').focus()}})}
const LF={sp:null,id:null,t:null,on:false,timer:null,busy:false,last:0,fails:0,held:new Set(),st:'',info:'',snap:null,note:''};
const LIVEP=['mlA','mlH','spA','spH','ov','un','dsY','dsN'],lfPrices=()=>LIVEP.map(k=>$(k).value).join('|');
function lfSet(sp,id,t,on){clearTimeout(LF.timer);LF.gen=(LF.gen||0)+1;LF.busy=false;KS.busy=false;setTimeout(()=>{try{btRender()}catch(e){}},0);LF.timer=null;kxReset();Object.assign(LF,{raw:null,sp,id:id||null,t:t||null,on:!!(id&&on),last:0,fails:0,st:id?'wait':'',info:'',snap:id?lfPrices():null,note:'',fin:null,settled:0,game:null});blkReset();try{psRender();if(typeof qpRender==='function')qpRender();otPlayers();plPicks()}catch(e){}LF.held.clear();lfUI();if(LF.on)lfPoll()}
function lfLater(ms){clearTimeout(LF.timer);LF.timer=LF.on?setTimeout(lfPoll,ms):null}
async function lfPoll(){if(!LF.on||!LF.id)return;if(document.hidden){lfLater(5000);return}if(LF.busy)return;
 // each request belongs to one game: if you load another game while it's out, its answer is thrown away
 const gen=LF.gen;LF.busy=true;let r=null;
 try{if(LF.sp==='mma'){const f=await GL.mmaFight(LF.id,LF.t);if(!f)throw new Error('fight not found');LF.raw=null;
   r={state:f.state,final:f.final,period:f.period,clock:f.clock,between:f.between,rounds:f.rounds,as:f.as,hs:f.hs,x:f.x,mma:true,date:LF.t,teams:{a:{abbr:f.teams.a.abbr,loc:f.teams.a.loc,name:f.teams.a.name,rec:f.teams.a.rec},h:{abbr:f.teams.h.abbr,loc:f.teams.h.loc,name:f.teams.h.name,rec:f.teams.h.rec}}};LF.fails=0}
  else{const res=await fetch(GL.SUMMARY(LF.sp)+encodeURIComponent(LF.id),{cache:'no-store'});if(!res.ok)throw new Error('HTTP '+res.status);const J=await res.json();LF.raw=J;try{psRender();if(typeof qpRender==='function')qpRender();otPlayers()}catch(x){}r=LV.parse(J,LF.sp,{runMin:+$('runMin').value||4});LF.fails=0}}
 catch(e){LF.fails++}
 if(gen!==LF.gen)return;
 LF.busy=false;if(!LF.on)return;
 if(!r){if(LF.fails>=3){LF.on=false;LF.st='off';LF.info="Can't reach ESPN's game feed. The published preview can't go online; open the site from your folder or GitHub Pages."}else LF.st='err';lfUI();lfLater(20000);return}
 LF.last=Date.now();LF.st=r.final?'final':r.state==='pre'?'pre':'live';
 if(r.teams){const G=LF.game||(LF.game={t:LF.t,a:{},h:{}});for(const k of['a','h'])Object.assign(G[k],{id:r.teams[k].id||G[k].id||'',abbr:r.teams[k].abbr||G[k].abbr,loc:r.teams[k].loc||G[k].loc,name:r.teams[k].name||G[k].name,rec:r.teams[k].rec||G[k].rec||''});if(!blk.got)blkFind();if(r.state==='pre'&&typeof prLoad==='function')prLoad()}
 if(r.state!=='pre')lfApply(r);
 if(r.teams&&!KS.tried&&KS.on&&!r.final)kxStart(r);
 if(r.final){LF.on=false;clearTimeout(KS.timer);LF.held.clear();LF.fin={as:r.as,hs:r.hs,x:r.x||null};lfApply(r);btSettleGame(LF.sp,LF.id,r.as,r.hs,LF.raw,r.x);LF.settled=BETS.filter(b=>b.gid===LF.id&&b.sp===LF.sp&&b.res).length;
  LF.info=`Final: ${r.mma?`${r.hs>r.as?names().h:r.as>r.hs?names().a:'no winner'}${r.x&&r.x.how?' · '+r.x.how:''}`:`${names().a} ${r.as}, ${names().h} ${r.hs}`}.${LF.settled?` Your ${LF.settled} bet${LF.settled>1?'s':''} on this game ${LF.settled>1?'are':'is'} settled.`:''} The feed has stopped.`;update()}
 lfUI();lfLater(r.state==='in'?20000:60000)}
function lfApply(r){if(LF.sp!==st.sport)return;const c=SPORTS[LF.sp];
 // a fight: the feed sets the round, the clock and the scheduled rounds; Rounds won stays your own scorecard
 if(r.mma){const set=(id,v)=>{if(v==null||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
  if(r.rounds&&!LF.held.has('rounds')&&$('rounds').value!==String(r.rounds)){$('rounds').value=String(r.rounds);periods()}
  const R_=mmaR(),per=r.final?R_+1:Math.min(Math.max(1,r.period||1),R_);if(!LF.held.has('period'))$('period').value=String(per);
  if(r.final)set('clock','0:00');else if(r.between)set('clock','0:00');else if(r.clock)set('clock',r.clock);update();return}
 // baseball: the inning, half, outs and runners
 if(LF.sp==='mlb'){const set=(id,v)=>{if(v==null||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
  if(isFinite(r.as))set('as',r.as);if(isFinite(r.hs))set('hs',r.hs);
  if(!LF.held.has('period')){const pv=r.final?'99':String(Math.min(15,Math.max(1,r.inning||r.period||1)));if($('period').querySelector(`option[value="${pv}"]`))$('period').value=pv}
  if(!r.final&&r.state==='in'){set('half',r.top===false?'bot':'top');set('outs',r.outs||0);set('bases',r.bases||0)}
  update();return}
 // once the game is under way, pregame prices left in Live Lines would read as fake edges: clear them
 if(r.state==='in'&&LF.snap!=null){if(lfPrices()===LF.snap&&LIVEP.some(k=>$(k).value!=='')){LIVEP.forEach(k=>$(k).value='');LF.note='The game has started, so the pregame prices were cleared from Live Lines. Type in the current prices to price the bets.'}LF.snap=null}
 const set=(id,v)=>{if(v==null||v===''&&id!=='clock'||LF.held.has(id))return;const s=String(v);if($(id).value!==s)$(id).value=s};
 if(isFinite(r.as))set('as',r.as);if(isFinite(r.hs))set('hs',r.hs);
 // a final game is at least at the end of regulation: ESPN's final summary can carry no period, which read as the 1st
 const per=r.final?String(Math.min(Math.max(r.period||0,c.per),c.per+1)):r.half&&c.per%2===0?'ht':String(Math.min(r.period||1,c.per+1));if(!LF.held.has('period')&&$('period').querySelector(`option[value="${per}"]`))$('period').value=per;
 if(r.final||r.endPer)set('clock','0:00');else if(!r.half&&r.clock)set('clock',r.clock);
 if(c.poss!=='bb'&&r.poss!=null){set('poss',r.poss);if(r.poss&&r.ytg!=null)set('ytg',r.ytg);if(c.poss==='fb'&&r.poss&&r.dd)set('dd',r.dd)}
 if(r.run){set('runA',r.run.a);set('runH',r.run.h);set('runMin',r.run.min)}
 update();$('quick').value=quickNow()}
function lfAgo(){if(!LF.last)return '';const s=Math.round((Date.now()-LF.last)/1000);return s<5?'just now':s<60?`${s}s ago`:`${Math.round(s/60)} min ago`}
function lfUI(){const box=$('lf'),chip=$('lfChip');if(!box)return;const has=!!LF.id;box.hidden=!has;chip.hidden=!has;if(!has)return;
 const other=LF.sp!==st.sport,start=LF.t?new Date(LF.t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
 const txt=!LF.on&&LF.st!=='final'&&LF.st!=='off'?'Paused':LF.st==='live'?`Live · updated ${lfAgo()}`:LF.st==='pre'?`Waiting for the start${start?` (${start})`:''}`:LF.st==='final'?'Final':LF.st==='off'?'Offline':LF.st==='err'?'Retrying…':'Connecting…';
 chip.dataset.st=LF.on?LF.st:'paused';$('lfChipTxt').textContent=other?`${GL.NAME[LF.sp]} feed`:txt.replace(/^Live · updated /,'Live · ');
 $('lfTxt').textContent=other?`This feed is for an ${GL.NAME[LF.sp]} game. Switch the league back to ${GL.NAME[LF.sp]} to see it.`:(LF.info||txt+(LF.st==='live'?(LF.sp==='mlb'?'. Score, inning, outs and runners update every 20 seconds.':'. Score, clock, period'+(SPORTS[LF.sp].poss==='fb'?', possession, down and yards':SPORTS[LF.sp].poss==='hk'?', power plays':'')+' and the recent run update every 20 seconds.'):LF.st==='pre'?'. Checks every minute.':''));
 $('lfTog').setAttribute('aria-pressed',LF.on);$('lfTogTxt').textContent=LF.on?'On':'Off';$('lfTog').disabled=LF.st==='final';
 const held=[...new Set([...LF.held].map(k=>LIVENAME[k]))];kxUI();$('lfHold').hidden=!held.length||!LF.on;$('lfNote').hidden=!LF.note;$('lfNote').textContent=LF.note;$('lfHeld').textContent=held.join(', ')}
$('lfTog').addEventListener('click',()=>{if(!LF.id)return;LF.on=!LF.on;LF.info='';if(LF.on){LF.fails=0;lfPoll();kxPoll()}else{clearTimeout(LF.timer);clearTimeout(KS.timer)}lfUI()});
$('lfChip').addEventListener('click',()=>$('lfTog').click());
$('lfResume').addEventListener('click',()=>{LF.held.clear();lfUI();lfPoll();kxPoll()});
$('inputs').addEventListener('input',e=>{if(!LF.on||!e.isTrusted)return;const k=e.target.id;if(LIVEF.includes(k)){LF.held.add(k);lfUI()}else if(KS.got&&KXG[k]){LF.held.add(KXG[k]);lfUI()}},true);
$('inputs').addEventListener('change',e=>{if(!LF.on||!e.isTrusted)return;const k=e.target.id;if(LIVEF.includes(k)){LF.held.add(k);lfUI()}else if(KS.got&&KXG[k]){LF.held.add(KXG[k]);lfUI()}},true);
setInterval(()=>{if(LF.id&&LF.st==='live')lfUI()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LF.on&&Date.now()-LF.last>15000)lfPoll()});

// ---------- Kalshi prices (kalshi.js): fill Live Lines with what each contract costs to buy right now ----------
const KXG={mlA:'ml',mlH:'ml',spLine:'sp',spA:'sp',spH:'sp',spTeam:'sp',totLine:'tot',ov:'tot',un:'tot',dsY:'ds',dsN:'ds'};
Object.assign(LIVENAME,{ml:'Moneyline prices',sp:'Spread line and prices',tot:'Total line and prices'});
function kxReset(){clearTimeout(KS.timer);Object.assign(KS,{src:'',why:'',dk:null,raw:null,ev:null,tried:false,busy:false,timer:null,last:0,fails:0,st:'',info:'',prev:{},got:null})}
function kxLater(ms){clearTimeout(KS.timer);KS.timer=LF.on&&KS.on&&KS.ev?setTimeout(kxPoll,ms):null}
async function kxStart(r){KS.tried=true;KS.st='find';kxUI();const sp=LF.sp,id=LF.id;
 if(sp==='mma'){let k=null;try{k=await GL.mmaKalshi({t:LF.t,a:r.teams.a,h:r.teams.h},true)}catch(e){}if(LF.id!==id)return;
  if(k){KS.src='kx';KS.ev={mma:true,k};KS.st='wait';kxPoll()}else{KS.src='';KS.ev=null;KS.st='shut';KS.info=''}kxUI();return}
 let ev=null,err=false;try{ev=await KX.locate(sp,{date:r.date||LF.t,h:r.teams.h,a:r.teams.a})}catch(e){err=true}
 if(LF.id!==id)return;
 if(err||!ev){KS.src='dk';KS.why=err?'blocked':'none';KS.ev={dk:true};KS.st='wait';kxPoll()}
 else{KS.src='kx';KS.ev=ev;KS.st='wait';kxPoll()}
 kxUI()}
// DraftKings odds (live once the game starts, pregame before) from ESPN, in the same shape as Kalshi's
const amP2=v=>{const n=Number(String(v??'').replace('−','-'));if(!isFinite(n)||Math.abs(n)<100)return NaN;return n<0?-n/(100-n):100/(n+100)};
const ok2=p=>p>0&&p<1;
function dkBuild(o){const x=o&&(o.live||o.pre);if(!x)return null;const out={ml:null,sp:null,tot:null,prov:x.prov||'DraftKings',live:!!(o&&o.live)};
 const h=amP2(x.mlH),a=amP2(x.mlA);if(ok2(h)&&ok2(a))out.ml={h:{yes:h,no:a},a:{yes:a,no:h}};
 const L=parseFloat(x.spH),sh=amP2(x.spHo),sa=amP2(x.spAo);if(isFinite(L)&&L!==0&&ok2(sh)&&ok2(sa))out.sp=L<0?{side:'h',s:-L,yes:sh,no:sa,ticker:'dk'}:{side:'a',s:L,yes:sa,no:sh,ticker:'dk'};
 const t=parseFloat(x.tot),ov=amP2(x.ov),un=amP2(x.un);if(isFinite(t)&&ok2(ov)&&ok2(un))out.tot={s:t,yes:ov,no:un,ticker:'dk'};
 return out.ml||out.sp||out.tot?out:null}
function dkQuote(o,r){const x=o&&(o.live||o.pre);if(!x||!r)return NaN;
 if(r.m==='ml')return amP2(r.p==='h'?x.mlH:x.mlA);
 if(r.m==='sp'){const L=parseFloat(x.spH),mine=r.p==='h'?L:-L;return Math.abs(mine-r.L)<1e-9?amP2(r.p==='h'?x.spHo:x.spAo):NaN}
 if(r.m==='tot')return Math.abs(parseFloat(x.tot)-r.L)<1e-9?amP2(r.p==='o'?x.ov:x.un):NaN;return NaN}
async function kxPoll(){if(!KS.ev||!KS.on||!LF.on)return;if(document.hidden){kxLater(5000);return}if(KS.busy)return;KS.busy=true;const id=LF.id;let b=null,d=null;
 try{if(KS.ev&&KS.ev.mma){b=await kxFight(KS.ev.k)}else if(KS.src==='dk'){const o=await GL.odds(LF.sp,LF.id);KS.dk=o;b=dkBuild(o)||{ml:null,sp:null,tot:null}}else{d=await KX.fetchAll(LF.sp,KS.ev);b=KX.build(KS.ev,d.game,d.spread,d.total,KS.prev)}KS.fails=0}catch(e){KS.fails++}
 KS.busy=false;if(LF.id!==id||!KS.on||!LF.on)return;
 if(!b){if(KS.fails>=3){KS.st='off';KS.info=KS.src==='dk'?"Can't reach ESPN's odds. Turn live prices off and on to try again.":"Lost the connection to Kalshi. Turn live prices off and on to try again.";kxUI();return}KS.st='err';kxUI();kxLater(15000);return}
 KS.prev={sp:b.sp&&b.sp.ticker,tot:b.tot&&b.tot.ticker};KS.got=b;KS.raw=d;if(!(KS.ev&&KS.ev.mma))btMarket(d);KS.last=Date.now();KS.st=b.ml||b.sp||b.tot||b.ds?'live':'shut';
 kxApply(b);kxUI();kxLater(LF.st==='live'?15000:30000)}

// a fight's Kalshi prices: each fighter's market (the price to buy YES; NO on one is about YES on the other) and the
// go-the-distance market (series ...DISTANCE, same event code), read straight from Kalshi's public API
async function kxFight(k){const API='https://api.elections.kalshi.com/trade-api/v2',get=async u=>{const r=await fetch(API+u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
 const j=await get(`/markets?event_ticker=${encodeURIComponent(k.ev)}`),M=j.markets||[],px=m=>{const a=+m.yes_ask_dollars||(m.yes_ask>0?m.yes_ask/100:NaN),n=+m.no_ask_dollars||(m.no_ask>0?m.no_ask/100:NaN);return{yes:a>0&&a<1?a:NaN,no:n>0&&n<1?n:NaN}};
 const H=M.find(m=>m.ticker===k.h.ticker),A=M.find(m=>m.ticker===k.a.ticker),out={ml:null,sp:null,tot:null,ds:null};
 if(H&&A){const h=px(H),a=px(A);if(isFinite(h.yes)&&isFinite(a.yes))out.ml={h:{yes:h.yes,no:isFinite(h.no)?h.no:a.yes},a:{yes:a.yes,no:isFinite(a.no)?a.no:h.yes}}}
 try{const ds=k.ev.replace(/FIGHT-/,'DISTANCE-'),d=await get(`/markets?event_ticker=${encodeURIComponent(ds)}`),m=(d.markets||[])[0];if(m){const x=px(m);if(isFinite(x.yes)||isFinite(x.no))out.ds=x}}catch(e){}
 return out}
function kxRe(){if(KS.got&&KS.on)kxApply(KS.got)}
function kxApply(b){if(!b||LF.sp!==st.sport)return;const yn=st.mode==='yn',F=p=>fromProb(p,st.fmt),set=(id,v)=>{if(v!=null&&$(id).value!==v)$(id).value=v};let n=0;
 if(b.ml&&!LF.held.has('ml')){const H=b.ml.h,A=b.ml.a;
  if(yn){const c=$('mlTeam').value==='a'?A:H,[y,o]=$('mlTeam').value==='a'?['mlA','mlH']:['mlH','mlA'];if(c){set(y,F(c.yes));set(o,F(c.no));n++}}
  else{if(H||A){set('mlH',F(H?H.yes:A.no));set('mlA',F(A?A.yes:H.no));n++}}}
 if(b.sp&&!LF.held.has('sp')){const x=b.sp,[y,o]=x.side==='h'?['spH','spA']:['spA','spH'];
  if(yn){$('spTeam').value=x.side;set('spLine',fmtLine(-x.s))}else{$('spTeam').value='h';set('spLine',fmtLine(x.side==='h'?-x.s:x.s))}
  set(y,F(x.yes));set(o,F(x.no));n++}
 if(b.tot&&!LF.held.has('tot')){set('totLine',String(b.tot.s));set('ov',F(b.tot.yes));set('un',F(b.tot.no));n++}
 if(b.ds&&!LF.held.has('ds')){if(isFinite(b.ds.yes))set('dsY',F(b.ds.yes));if(isFinite(b.ds.no))set('dsN',F(b.ds.no));n++}
 if(!n)return;
 LF.snap=null;if(LF.note&&/pregame prices were cleared/.test(LF.note))LF.note='';
 update();$('quick').value=quickNow()}
function kxUI(){const box=$('kx');if(!box)return;box.hidden=!LF.id;if(!LF.id)return;const N=names(),b=KS.got,dk=KS.src==='dk';
 $('kxHead').textContent=dk?'DraftKings live prices':KS.src==='kx'?'Kalshi prices':'Live prices';
 $('kxTog').setAttribute('aria-pressed',KS.on);$('kxTogTxt').textContent=KS.on?'On':'Off';
 const lk=$('kxLink');lk.hidden=!(KS.ev&&!dk);if(KS.ev&&!dk)lk.href=KS.ev.mma?`https://kalshi.com/markets/${KS.ev.k.ser.toLowerCase()}/fight/${KS.ev.k.ev.toLowerCase()}`:KX.link(LF.sp,KS.ev);
 let t;
 if(!KS.on)t='Off. Type the prices in yourself.';
 else if(KS.st==='off')t=KS.info;
 else if(KS.st==='find'||!KS.st)t='Looking for live prices…';
 else if(KS.st==='err')t=`${dk?'ESPN':'Kalshi'} didn’t answer. Retrying…`;
 else if(KS.st==='shut')t=LF.sp==='mma'&&!KS.ev?'Kalshi doesn’t list this fight, so type the prices in.':dk?'':'Kalshi has stopped trading this game.';
 else if(KS.st==='live'&&b)t=''; // working: no description, just the prices in Live Lines
 else t='Connecting…';
 if(LF.sp!==st.sport)t='Paused while another league is showing.';
 $('kxTxt').textContent=t;$('kxTxt').hidden=!t}
$('kxTog').addEventListener('click',()=>{KS.on=!KS.on;if(KS.on){KS.fails=0;if(KS.st==='off')KS.st=KS.ev?'wait':'';if(!KS.ev){KS.tried=false;lfPoll()}else kxPoll()}else clearTimeout(KS.timer);kxUI()});
$('mlTeam').addEventListener('change',()=>setTimeout(kxRe,0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&KS.ev&&KS.on&&LF.on&&Date.now()-KS.last>12000)kxPoll()});

