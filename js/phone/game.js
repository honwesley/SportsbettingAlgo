// Sports Algo phone site: one game (m/game.html?sp=nba&id=401...&d=2026-12-13). A preview of the lab, not the lab:
//  · the scoreboard (logos, short names, score, status); a team opens its phone team page
//  · once the game is live, the model: each side's chance to win and its top 3 picks (same model and settings as
//    the lab and Live Picks; one look, so check the price before you bet). Log opens a box with the line, odds and stake,
//    filled in from the model (Kelly stake) and all changeable.
//  · the lines in a small grid: spread, total, moneyline (DraftKings live once it starts, else pregame)
//  · your bets on this game, then live player stats from the box score (score → model → live lines → your bets → player stats)
// Refreshes every 20 seconds while the game is live and the page is visible.
{
const{$,esc,readS,logo,short,status,lines,teamUrl}=PH;
const q=new URLSearchParams(location.search),SP=q.get('sp')||'',ID=q.get('id')||'',DAY=q.get('d')||GL.today();
const X={g:null,r:null,lo:null,out:null,box:null,err:'',at:0,busy:false,openPid:null};const POV=new Map();
const pct=p=>isFinite(p)?(p*100).toFixed(1)+'%':'—';
const pr=p=>{if(!(p>0&&p<1))return '—';const f=readS().fmt||'prob';return f==='am'&&typeof toAm==='function'?toAm(p):f==='dec'?(1/p).toFixed(2):pct(p)};
const pts=p=>isFinite(p)?(p>=0?'+':'−')+Math.abs(p*100).toFixed(1):'—';
const pill=x=>x>=8?'pw-s':x>=6?'pw-l':x>4?'pw-f':'pw-a';
const money=v=>(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<100?2:0,maximumFractionDigits:Math.abs(v)<100?2:0});
const am=v=>GL.amTxt(v)||'—';
const sgn=v=>{const x=GL.num(v);return isFinite(x)?(x>0?'+'+x:x<0?'−'+Math.abs(x):'PK'):'—'};
if(document.referrer&&new URL(document.referrer).origin===location.origin)$('gmBack').addEventListener('click',e=>{e.preventDefault();history.back()});

async function load(fresh){if(X.busy)return;X.busy=true;
 try{if(!SP||!ID)throw new Error('No game picked.');
  // the game from its day's scoreboard (a day either side if it moved)
  if(!X.g||fresh){let g=null;for(const d of[DAY,GL.shiftDay(DAY,-1),GL.shiftDay(DAY,1)]){try{const r=await GL.fetchDay(SP,d,undefined,fresh||!!X.g);g=(r.games||[]).find(x=>String(x.id)===ID);if(g)break}catch(e){}}
   if(!g)throw new Error(X.g?'':'Couldn\'t find this game on ESPN.');X.g=g}
  const g=X.g;
  if(g.st==='in'||g.st==='post'||!X.lo){
   if(SP==='mma'){const f=await GL.mmaLive(g,true).catch(()=>null);if(f){X.r=f.r;X.lo=f.lo}}
   else{const[sum,od]=await Promise.all([g.st!=='pre'?fetch(GL.SUMMARY(SP)+encodeURIComponent(ID),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null):null,GL.odds(SP,ID).catch(()=>null)]);
    if(sum){X.box=sum.boxscore||null;if(typeof LV!=='undefined'){const r=LV.parse(sum,SP);if(r)X.r=r}}if(od)X.lo=od}}
  X.out=null;
  if(g.st==='in'&&X.lo&&X.lo.live&&typeof SCAN!=='undefined'){const r=X.r||{state:'in',hs:g.h.score,as:g.a.score,period:g.per,clock:g.clock,half:g.half};
   try{X.out=SCAN.run(SP,r,g.o||X.lo.pre||{},X.lo.live,SCAN.settings(readS()),{h:GL.name(g.h,SP),a:GL.name(g.a,SP)})}catch(e){X.out=null}}
  X.err='';X.at=Date.now()}
 catch(e){X.err=e.message||'Couldn\'t load this game.'}
 finally{X.busy=false}render()}

// each side's chance to win from the model's final-margin map (home margin > 0 = home wins, a tie splits)
function winH(m){try{const pm=m.D&&m.D.pm;if(!pm)return NaN;let w=0;for(const[k,v]of pm)if(k>0)w+=v;return calW(m,w+(pm.get(0)||0)/2)}catch(e){return NaN}}  // calW: NBA calibration, D-021

// a side of the scoreboard; a team opens its own page (m/team.html)
function side(t){const u=teamUrl(SP,t.id),in_=`${logo(t,SP)}<b>${esc(short(t,SP))}</b><em>${esc(t.rec||'')}</em>`;
 return u?`<a class="pg-tm pgm-tm" href="${esc(u)}" aria-label="${esc(short(t,SP))}: team page">${in_}</a>`:`<span class="pg-tm pgm-tm">${in_}</span>`}
function board(g){const sc=(t,o)=>SP==='mma'||g.st==='pre'||t.score==null?'':`<strong class="pg-sc${g.st==='post'?(t.win?' up':''):(o.score==null||t.score>=o.score?' up':'')}">${esc(t.score)}</strong>`;
 const r=X.r||{},st=g.st==='in'?(r.half?'Halftime':r.detail?GL.status({sd:r.detail}):status(g)):status(g);
 const ev=GL.evTag?GL.evTag(g,SP):'';
 return `<section class="pgm-board is-${esc(g.st)}"><div class="pgm-sides">
  ${side(g.a)}
  ${sc(g.a,g.h)||'<span></span>'}
  <span class="pg-st"><b>${g.st==='in'?'<i class="pg-dot" aria-hidden="true"></i> ':''}${esc(st)}</b>${lines(g,SP)}</span>
  ${sc(g.h,g.a)||'<span></span>'}
  ${side(g.h)}
 </div>${ev?`<p class="pgm-ev">${ev}</p>`:''}</section>`}

// the lines, small: spread, total and moneyline for each side (DraftKings live once the game is on, else pregame)
function linesCard(g){const pre=g.o||(X.lo&&X.lo.pre)||null,lv=g.st==='in'&&X.lo&&X.lo.live||null,o=lv||pre;if(!o)return '';
 const A=esc(g.a.abbr||short(g.a,SP)),H=esc(g.h.abbr||short(g.h,SP)),x=GL.num(o.spH);
 const cell=(v,odds)=>`<td>${v}${odds?`<small>${odds}</small>`:''}</td>`;
 const rows=SP==='mma'?[[A,'','',cell(am(o.mlA))],[H,'','',cell(am(o.mlH))]]
  :[[A,cell(isFinite(x)?sgn(-x):'—',am(o.spAo)),cell('o'+esc(o.tot||'—'),am(o.ov)),cell(am(o.mlA))],[H,cell(sgn(o.spH),am(o.spHo)),cell('u'+esc(o.tot||'—'),am(o.un)),cell(am(o.mlH))]];
 return `<section class="pg-grp pgm-card pgm-mini"><h2>${lv?'<span class="is-live">Live lines</span>':g.st==='post'?'Closing lines':'Lines'}<small>DraftKings</small></h2>
  <table class="pgm-lines"><thead><tr><th></th>${SP==='mma'?'<th>Moneyline</th>':'<th>Spread</th><th>Total</th><th>Money</th>'}</tr></thead>
  <tbody>${rows.map(r=>`<tr><th>${r[0]}</th>${r.slice(1).join('')}</tr>`).join('')}</tbody></table></section>`}

// the model, small: the win-chance bar and its top picks (at most 3). Nothing before the game or after it.
function modelCard(g){if(g.st!=='in')return '';
 const o=X.out;if(!o)return `<section class="pg-grp pgm-card pgm-mini"><h2>Model</h2><p class="pg-none">${X.lo&&X.lo.live?'Can\'t price this game right now.':'Waiting for live lines…'}</p></section>`;
 const wH=winH(o.m),wA=1-wH,S=SCAN.settings(readS());
 const bar=isFinite(wH)?`<div class="pgm-wp"><b>${pct(wA)}</b><div class="pgm-wp-bar" role="img" aria-label="${esc(short(g.a,SP))} ${pct(wA)}, ${esc(short(g.h,SP))} ${pct(wH)}"><i style="width:${(wA*100).toFixed(1)}%"></i></div><b>${pct(wH)}</b></div>`:'';
 const P=(o.picks||[]).slice(0,3);
 return `<section class="pg-grp pgm-card pgm-mini"><h2>Model<small>${P.length?`${(o.picks||[]).length} pick${(o.picks||[]).length>1?'s':''}`:'pass'}</small></h2>${bar}
  ${P.length?`<ul>${P.map(lineRow).join('')}</ul>`:`<p class="pg-none">No line is positive EV and either 70%+ likely to hit or ${(S.thresh*100).toFixed(1)} pts of edge right now.</p>`}</section>`}

// the Log box: the line (spreads and totals), your price and the stake, all filled in from the model and all
// changeable, since the book's number may have moved by the time you bet
const yn=()=>readS().mode==='yn';
const lineOf=(z,I)=>z.key==='spH'?GL.num(I.spLine):z.key==='spA'?-GL.num(I.spLine):z.key==='ov'||z.key==='un'?GL.num(I.totLine):NaN;
const priceTxt=p=>!(p>0&&p<1)?'':yn()?String(Math.round(p*100)):p>=.5?String(Math.round(-100*p/(1-p))):'+'+Math.round(100*(1-p)/p);
const priceP=v=>{const x=String(v||'').trim().replace('−','-');if(yn()){const c=parseFloat(x);return c>0&&c<100?c/100:NaN}return GL.amP(x)};
const tv=(k,f,d)=>esc(X.typed&&X.typed[k+':'+f]!=null?X.typed[k+':'+f]:d);
function logBox(z){const k=z.key,L=lineOf(z,X.out.I),hasL=isFinite(L);
 return `<span class="pgm-log">${hasL?`<label><span>Line</span><input data-f="line" type="text" autocomplete="off" value="${tv(k,'line',z.key==='ov'||z.key==='un'?String(L):(L>0?'+':'')+L)}"></label>`:''}
  <label><span>${yn()?'Price ¢':'Odds'}</span><input data-f="odds" type="text" autocomplete="off" value="${tv(k,'odds',priceTxt(isFinite(z.listed)?z.listed:z.cost))}"></label>
  <label><span>Stake $</span><input data-f="stake" type="number" inputmode="decimal" min="0" step="1" value="${tv(k,'stake',z.stake>0?z.stake.toFixed(0):'')}" placeholder="Stake"></label>
  <span class="pgm-log-go"><button type="button" class="btn sm tkt-go" data-log="${esc(k)}">Log bet</button><button type="button" class="btn sm" data-open="">Cancel</button></span></span>`}
// one pick: label, price and edge; Log opens a stake box (the model's Kelly stake, or your own)
const LOGGED=new Map();
function lineRow(z){const k=z.key,done=LOGGED.get(k),open=X.open===k;
 return `<li class="pgm-line${open?' is-open':''}" data-key="${esc(k)}"><span class="pk-l"><b>${esc(z.label)}</b><small>${esc(pr(z.listed))} · <span class="${z.edge>0?'pos':'neg'}">${pts(z.edge)}</span></small></span>
  ${done?`<em class="pos">${money(done)} ✓</em>`:open?'':`<button type="button" class="btn sm" data-open="${esc(k)}">Log</button>`}
  ${open&&!done?logBox(z):''}</li>`}
function logBet(k,stake,cost,line){const o=X.out,g=X.g;if(!o||!g||typeof BT==='undefined')return false;const z=(o.lines||[]).find(x=>x.key===k);if(!z||!(stake>0))return false;
 if(!(cost>0&&cost<1))return false;
 // the price you typed is what you paid (desktop rule): cost is the typed price, fee is only the
 // safety margin the model added, so listed = typed − fee; never add the fee on top of what you paid
 const fee=isFinite(z.cost)&&isFinite(z.listed)?Math.max(0,z.cost-z.listed):0,listed=Math.max(.001,cost-fee);
 const I=o.I,S=readS(),now=Date.now(),rule=BT.ruleFromSide(z.key,z.yes,I.spLine,I.totLine,S.mode==='yn');if(!rule)return false;
 // a line you changed: the bet keeps your number; the model's chance was for its own line, so no edge is claimed
 const L0=lineOf(z,I),moved=isFinite(line)&&isFinite(L0)&&line!==L0;
 let label=z.label;if(moved){rule.L=line;const f=x=>String(Math.abs(x)),re=new RegExp('[+−-]?'+f(L0).replace('.','\\.')+'(?![\\d.])');label=label.replace(re,z.key==='ov'||z.key==='un'?f(line):line>0?'+'+line:line<0?'−'+f(line):'PK')}
 const edge=moved?null:isFinite(z.mp)?z.mp-cost:z.edge;
 const r=X.r||{},state=`${GL.name(g.a,SP)} ${r.as??g.a.score??0}, ${GL.name(g.h,SP)} ${r.hs??g.h.score??0} · ${r.detail?GL.status({sd:r.detail}):status(g)}`;
 const L=BT.load();
 L.unshift({id:now.toString(36)+Math.random().toString(36).slice(2,6),at:new Date(now).toISOString(),sp:SP,gid:String(g.id),gt:g.t,away:GL.name(g.a,SP),home:GL.name(g.h,SP),label,rule,
  listed,cost,mp:moved?null:z.mp,fair:isFinite(z.fair)?z.fair:null,edge,power:z.power,stake:Math.round(stake*100)/100,...(typeof LS!=='undefined'?LS.betFlags(g,moved):{mdl:!moved,pre:g.st==='pre'}),state,mode:S.mode||'book',ct:S.mode==='yn'?(z.yes?'yes':'no'):null,src:'phone',mod:new Date(now).toISOString()});
 BT.save(L);window.dispatchEvent(new CustomEvent('sa-bets',{detail:{}}));LOGGED.set(k,stake);return true}
$('gm').addEventListener('click',e=>{const rv=e.target.closest('button[data-reeval]');if(rv){const inp=$('reevalPrice'),out=$('reevalOut'),lp=parseFloat(inp&&inp.value)/100;
  if(!(lp>0&&lp<1)||!X.reeval||typeof LiveReeval==='undefined'){if(out)out.textContent='Enter a live price % between 1 and 99.';return}
  const r=LiveReeval.reevaluate({trueProb:X.reeval.trueProb,livePrice:lp,lead:X.reeval.lead,fracRemaining:X.reeval.frac,league:'NBA'});
  out.innerHTML=`True <b>${pct(r.trueProb)}</b> vs live <b>${pct(r.livePrice)}</b> · edge <b class="${r.edge>=0?'pos':'neg'}">${pts(r.edge)} pts</b> · <b>${esc(r.verdict)}</b>${r.drawbacks.length?'<br>'+r.drawbacks.map(esc).join('<br>'):''}`;return}
 const pr=e.target.closest('tr.pgm-pr');if(pr){const pid=pr.dataset.pid;X.openPid=X.openPid===pid?null:pid;
  if(X.openPid&&typeof ATH!=='undefined'&&ATH.ok(SP)&&!POV.has(pid))ATH.overview(SP,pid,pr.dataset.name).then(o=>{POV.set(pid,o);render()},()=>{POV.set(pid,null);render()});
  render();return}
 const op=e.target.closest('button[data-open]'); if(op){X.open=op.dataset.open||null;X.typed={};X.pending=false;document.activeElement&&document.activeElement.blur();render();if(X.open){const i=$('gm').querySelector('.pgm-log input[data-f="stake"]');if(i)i.focus()}return}
 const b=e.target.closest('button[data-log]');if(!b)return;const li=b.closest('li'),inp=f=>li.querySelector(`input[data-f="${f}"]`),v=parseFloat(inp('stake').value),c=priceP(inp('odds').value),ln=inp('line')?parseFloat(String(inp('line').value).replace('−','-')):NaN;
 if(!(c>0&&c<1)){inp('odds').focus();PH.toast&&PH.toast(yn()?'Enter a price from 1 to 99¢':'Enter odds like −110 or +150');return}
 if(inp('line')&&!isFinite(ln)){inp('line').focus();return}
 if(!(v>0)){inp('stake').focus();return}if(logBet(b.dataset.log,v,c,ln)){X.open=null;b.blur();render();PH.buzz&&PH.buzz();PH.toast&&PH.toast(`Bet logged: $${Math.round(v)}`)}});

// NBA totals model (H-NBA-270 fitted formula, paper): correction vs opening total from nba-picks.json
let NBAP=null;
function nbaCard(g){if(SP!=='nba')return '';
 if(NBAP===null){NBAP={};fetch('../nba-picks.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{NBAP=(j&&j.picks)||{};render()}).catch(()=>{})}
 const p=NBAP[ID]||NBAP['nba:'+ID];
 if(!p)return `<section class="pg-grp pgm-card"><h2>NBA totals model<small>paper · H-NBA-270</small></h2><p class="pgm-nba">No pick data for this game yet — run node tools/nba-picks.js after refreshing data.</p></section>`;
 const dir=p.side==='over'?'Over':'Under';
 const predTot=p.open_total+p.correction;
 const o=(g.st==='in'&&X.lo&&X.lo.live)||(X.lo&&X.lo.pre)||g.o||{},sp=GL.num(o.spH),curTot=GL.num(o.tot);
 const fin=isFinite(sp)&&isFinite(curTot)?` · current ${g.st==='in'?'live':'market'} final <b>${esc(g.a.abbr||'Away')} ${Math.round((curTot+sp)/2)} – ${Math.round((curTot-sp)/2)} ${esc(g.h.abbr||'Home')}</b> (total ${esc(curTot)}, spread ${sgn(sp)})`:'';
 const ml=typeof LiveReeval!=='undefined'&&p.spread_open!=null?LiveReeval.derivedMoneyline(p.spread_open+(p.spread_corr||0)):null;
 const wLive=X.out?winH(X.out.m):NaN,trueHome=isFinite(wLive)?wLive:ml?ml.homeProb:NaN;
 const predHome=trueHome>=.5,trueProb=predHome?trueHome:1-trueHome,predAbbr=esc((predHome?g.h:g.a).abbr||(predHome?'Home':'Away'));
 const recPct=t=>{const m=String(t.rec||'').match(/(\d+)\D+(\d+)/);return m?+m[1]/(+m[1]+ +m[2]):null};
 const uw=typeof UpsetStats!=='undefined'&&recPct(g.h)!=null&&recPct(g.a)!=null&&isFinite(trueHome)?UpsetStats.upsetWatch({homeWinPct:recPct(g.h),awayWinPct:recPct(g.a),homeProb:trueHome}):null;
 X.reeval={trueProb,lead:((predHome?g.h.score:g.a.score)||0)-((predHome?g.a.score:g.h.score)||0),frac:X.r&&X.r.period?Math.max(0,1-((X.r.period-1)*12+(12-(X.r.clock||0)))/48):1};
 return `<section class="pg-grp pgm-card"><h2>NBA totals model<small>paper · H-NBA-270</small></h2>
  <p class="pgm-nba">${p.bet?`<b>Paper pick: ${dir} ${esc(p.open_total)}</b>`:`No bet — correction too small`} · predicted total <b>${predTot.toFixed(1)}</b> (correction ${p.correction>0?'+':''}${esc(p.correction)} vs open ${esc(p.open_total)})${fin}${p.spread_open!=null?` · spread model: ${Math.abs(p.spread_corr)>=1?`<b>paper ${p.spread_corr>0?'away':'home'} ${sgn(p.spread_corr>0?-p.spread_open:p.spread_open)}</b>`:'no bet'} (corr ${p.spread_corr>0?'+':''}${esc(p.spread_corr)} vs open ${sgn(p.spread_open)})`:''}${ml?` · derived ML <b>${esc(g.a.abbr||'Away')} ${ml.awayML>0?'+':''}${ml.awayML} / ${esc(g.h.abbr||'Home')} ${ml.homeML>0?'+':''}${ml.homeML}</b>`:''}${uw?` · upset watch: predicted <b>${predAbbr}</b>${uw.upsetPredicted?' (record underdog — upset predicted)':''}, record diff ${(uw.recordDiff*100).toFixed(0)}%`:''}</p>
  ${isFinite(trueProb)?`<p class="pgm-nba pgm-reeval"><label>Live price % for ${predAbbr} (true ${pct(trueProb)}) <input id="reevalPrice" type="number" inputmode="decimal" min="1" max="99" step="0.1" placeholder="70"></label> <button type="button" class="btn sm" data-reeval="1">Re-evaluate</button></p><p class="pgm-nba" id="reevalOut" aria-live="polite"></p>`:''}</section>`}

function betsCard(){if(typeof BT==='undefined')return '';const L=BT.load().filter(b=>b.sp===SP&&String(b.gid)===ID);if(!L.length)return '';
 return `<section class="pg-grp pgm-card pgm-mini" data-sec="Your bets"><h2>Your bets<small>${L.length}</small></h2><ul>${L.map(b=>{const r=b.res,p=+b.pnl||0;
  const stats=!r&&X.g&&X.g.st==='in'&&typeof LS!=='undefined'?LS.chips(b,{sp:SP,g:X.g,r:X.r,lo:X.lo,out:X.out},X.g):[];
  return `<li class="pk-r"><span class="pk-l"><b>${esc(b.label||'Bet')}</b><small>${money(+b.stake||0)} at ${esc(pr(b.cost))}</small></span>${r?`<span class="pb-res pb-${esc(r)}">${r==='win'?'W':r==='loss'?'L':r==='push'?'P':'—'}</span><span class="nw-fig ${p>0?'pos':p<0?'neg':''}">${p>0?'+':''}${money(p)}</span>`:'<span class="nw-fig"><small>Open</small></span>'}${stats.length?`<span class="pb-live">${stats.map(s=>`<i>${esc(s)}</i>`).join('')}</span>`:''}</li>`}).join('')}</ul></section>`}

// player stats from the ESPN box score, under your bets: every player who has played, sorted by the headline stat
function playerCard(g){const teams=X.box&&X.box.players;if(!Array.isArray(teams)||!teams.length||g.st==='pre')return '';
 const key={nba:'PTS',cbb:'PTS',nfl:'YDS',cfb:'YDS',nhl:'G',mlb:'H'}[SP]||'PTS';
 const side=(t,abbr)=>{const st=(t.statistics||[])[0];if(!st||!Array.isArray(st.athletes))return '';
  const names=st.names||st.labels||[],ki=names.indexOf(key);
  const mi=names.indexOf('MIN');
  const rows=st.athletes.filter(a=>a.athlete&&Array.isArray(a.stats)&&a.stats.length&&(mi<0||parseFloat(a.stats[mi])>0))
   .map(a=>({id:String(a.athlete.id||''),n:a.athlete.shortName||a.athlete.displayName||'',name:a.athlete.displayName||a.athlete.shortName||'',head:(a.athlete.headshot&&a.athlete.headshot.href)||'',pos:(a.athlete.position&&a.athlete.position.abbreviation)||'',jersey:a.athlete.jersey||'',s:a.stats,v:ki>=0?parseFloat(a.stats[ki])||0:0}))
   .sort((x,y)=>y.v-x.v); // everyone who has played
  if(!rows.length)return '';
  const want=['MIN','PTS','FG','3PT','AST','REB'];
  const cols=want.filter(c=>names.includes(c)).slice(0,6);
  const use=cols.length?cols:names.slice(0,6);
  return `<h3 class="pgm-ps-t">${esc(abbr)}</h3><table class="pgm-lines pgm-ps"><thead><tr><th></th>${use.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r=>{const op=X.openPid===r.id,o=POV.get(r.id);
   return `<tr class="pgm-pr${op?' open':''}" data-pid="${esc(r.id)}" data-name="${esc(r.name)}"><td><span class="pgm-pn">${typeof ATH!=='undefined'?ATH.avatarHTML(SP,r,'pgm-av','pgm-ini'):''}<b>${esc(r.n)}</b></span></td>${use.map(c=>`<td>${esc(r.s[names.indexOf(c)]??'—')}</td>`).join('')}</tr>${op?`<tr class="pgm-px"><td colspan="${use.length+1}"><div class="pgm-pcard">${typeof ATH!=='undefined'?ATH.avatarHTML(SP,r,'pgm-av lg','pgm-ini'):''}<div><b>${esc(r.name)}</b><small>${[r.jersey?'#'+r.jersey:'',r.pos,abbr].filter(Boolean).map(esc).join(' · ')}</small><div class="pgm-pstats">${o?(ATH.seasonHTML(o,12)+ATH.lastHTML(SP,o,8))||'<small class="cap">No season stats yet.</small>':o===null?'<small class="cap">Season stats unavailable right now.</small>':'<small class="cap">Loading season stats…</small>'}</div></div></div></td></tr>`:''}`}).join('')}</tbody></table>`};
 const html=teams.map((t,i)=>side(t,(i===0?g.a:g.h).abbr||(t.team&&t.team.abbreviation)||'')).join('');
 return html?`<section class="pg-grp pgm-card pgm-mini" data-sec="Player stats"><h2>Player stats<small>tap a player</small></h2>${html}</section>`:''}

function render(){const g=X.g,box=$('gm');
 // don't redraw under your thumb while you type a stake
 const ae=document.activeElement,typing=ae&&ae.tagName==='INPUT'&&(ae.closest('.pgm-log')||ae.closest('.pgm-reeval'));if(typing){X.pending=true;return}X.pending=false;
  $('phTitle').textContent=GL.NAME[SP]||'Game';
 if(!g){box.innerHTML=X.err?`<p class="nw-empty pg-msg">${esc(X.err)}</p><p class="pk-foot"><a href="./#games">All games ›</a></p>`:'<div class="ph-skel" aria-busy="true" aria-label="Loading the game"><section class="pgm-board sk-board"><i class="sk sk-c sk-big"></i><i class="sk sk-m"></i><i class="sk sk-c sk-big"></i></section><section class="pg-grp pgm-card"><h2><i class="sk sk-h"></i></h2><i class="sk sk-bar"></i><i class="sk sk-line"></i><i class="sk sk-line"></i></section></div>';return}
 document.title=`${short(g.a,SP)} at ${short(g.h,SP)} · Sports Algo`;
 const fol=$('gmFol'),on=GL.isFollowed(SP,g.id);fol.hidden=SP==='mma';fol.setAttribute('aria-pressed',on);fol.classList.toggle('on',on);fol.setAttribute('aria-label',on?'Stop following this game':'Follow this game');
 box.innerHTML=board(g)+modelCard(g)+linesCard(g)+nbaCard(g)+betsCard()+playerCard(g)+
  `${X.err?`<p class="pg-none">${esc(X.err)}</p>`:''}`;
}
$('gm').addEventListener('input',e=>{const li=e.target.closest('.pgm-line');if(li&&e.target.dataset.f){X.typed=X.typed||{};X.typed[li.dataset.key+':'+e.target.dataset.f]=e.target.value}});
document.addEventListener('focusout',()=>setTimeout(()=>{if(X.pending)render()},400));
$('gmFol').addEventListener('click',()=>{if(X.g){GL.toggleFollow(SP+':'+X.g.id,X.g);render()}});
window.addEventListener('sa-bets',render);

render();load();
PH.refresh=()=>load(true);
setInterval(()=>{if(!document.hidden&&X.g&&X.g.st==='in'&&Date.now()-X.at>=20e3)load(true)},5e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&X.g&&X.g.st!=='post')load(true)});
}
