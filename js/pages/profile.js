// Sports Algo profile page: everything the bet tracker knows, added up (bets.js, sports-algo-bets.json).
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NAME={nfl:'NFL',nba:'NBA',nhl:'NHL',mlb:'MLB',cfb:'CFB',cbb:'CBB',mma:'MMA'};
const fin=v=>typeof v==='number'&&isFinite(v);
const money=v=>fin(v)?(v<0?'−$':'$')+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:Math.abs(v)<1000?2:0,maximumFractionDigits:Math.abs(v)<1000?2:0}):'—';
const smoney=v=>fin(v)?(v>0?'+':'')+money(v):'—';
const short=v=>{if(!fin(v))return '';if(Math.abs(v)<.005)return '$0';const a=Math.abs(v),s=v>0?'+':v<0?'−':'';return s+'$'+(a>=1000?(a/1000).toFixed(a>=10000?0:1)+'k':a>=100?Math.round(a):a.toFixed(a>=10?0:1))};
const pct=v=>fin(v)?(v*100).toFixed(1)+'%':'—';
const pts=v=>fin(v)?(v>=0?'+':'−')+Math.abs(v*100).toFixed(1):'—';
const toAm=p=>!(p>0&&p<1)?'—':p>=.5?'−'+Math.round(100*p/(1-p)):'+'+Math.round(100*(1-p)/p);
const cls=v=>fin(v)?(v>0?'pos':v<0?'neg':''):'';
const day=s=>ptKey(s);
const fdate=(s,o={month:'short',day:'numeric'})=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString([],o)};
const when=b=>b.setAt||b.at;

// ---------- header menu and theme (shared settings with the lab, localStorage 'lll') ----------
const readS=()=>{try{return JSON.parse(localStorage.getItem('lll')||'null')||{}}catch(e){return{}}};
const writeS=patch=>{const s=Object.assign(readS(),patch);try{localStorage.setItem('lll',JSON.stringify(s))}catch(e){}return s};
let ST=Object.assign({sport:'nba',fmt:'prob',mode:'book',theme:'dark'},readS());
const SUN='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
const MOON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
function pressed(){
 document.querySelectorAll('#fmts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===ST.fmt));
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===ST.mode));
 const L=ST.theme==='light',b=$('themeBtn');b.innerHTML=L?MOON:SUN;b.setAttribute('aria-label',L?'Switch to dark mode':'Switch to light mode');b.title=b.getAttribute('aria-label');
 if(L)document.documentElement.dataset.mode='light';else delete document.documentElement.dataset.mode;
 $('hsum').textContent=`${{prob:'Prob %',am:'American',dec:'Decimal'}[ST.fmt]||'Prob %'} · ${ST.mode==='yn'?'Yes / No':'Sportsbook'}`;
 $('hsum').title='Change the odds format or market style (used when you open the lab)'}
$('fmts').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b){ST=writeS({fmt:b.dataset.f});pressed()}});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b){ST=writeS({mode:b.dataset.m});pressed()}});
$('themeBtn').addEventListener('click',()=>{ST=writeS({theme:ST.theme==='light'?'dark':'light'});pressed();draw()});
{const menu=$('menu'),btns=[$('menuBtn'),$('hsum')];
 const setOpen=o=>{btns.forEach(b=>b.setAttribute('aria-expanded',o));if(o){menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('open'))}else{menu.classList.remove('open');setTimeout(()=>{if(!menu.classList.contains('open'))menu.hidden=true},180)}};
 btns.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setOpen(menu.hidden||!menu.classList.contains('open'))}));
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);$('menuBtn').focus()}})}
pressed();

// ---------- the data: this browser's copy, combined with sports-algo-bets.json when it's connected ----------
// profile.html?paper shows the paper picks Live Picks records (paper.js) instead of your real bets
const PAPER=typeof PB!=='undefined'&&/[?&]paper\b/.test(location.search);
// paper picks taken out by the stale-feed rules stay stored (so merges keep them out) but aren't shown or counted
const loadAll=()=>PAPER?PB.shown(PB.load()):BT.load(),saveAll=L=>PAPER?PB.save([...L,...PB.load().filter(b=>b.drop)]):BT.save(L);
// My bets includes your Mod fills (js/core/mod-log.js toBets): copied in before the first draw, and again once the Logs/mod files are read
if(!PAPER&&typeof MODLOG!=='undefined'){try{MODLOG.toBets()}catch(e){}MODLOG.pull().then(()=>{ALL=loadAll();DEL=BT.loadDel();srcUI();render()}).catch(()=>{})}
let ALL=loadAll(),DEL=PAPER?[]:BT.loadDel();
const F={dir:null,h:null,st:'local'};
const FS=BT.canFolder;
const kv=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 return{get:k=>db().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}))}})();
function take(o){if(PAPER){PB.take(o);ALL=PB.shown(PB.load());return}const M=BT.merge(ALL,DEL,o.bets,o.deleted);ALL=M.bets;DEL=M.deleted;BT.save(ALL);BT.saveDel(DEL);if(o.owner&&o.owner.name&&!BT.profile().name)BT.setProfile({name:o.owner.name});if(o.premiumCodeHash)BT.setProfile({premiumCodeHash:o.premiumCodeHash,premiumName:o.premiumName||(o.owner&&o.owner.name)||''});if(window.Premium)Premium.autoUnlockFromBets(o)} // profile JSON loaded: at least Silver
async function fileSync(){try{const t=await(await F.h.getFile()).text();if(t.trim())take(BT.fromFile(t));
  const w=await F.h.createWritable();await w.write(JSON.stringify(BT.toFile(ALL,DEL),null,2)+'\n');await w.close();F.st='file'}catch(e){F.st=e&&e.name==='NotAllowedError'?'reconnect':'local'}
 srcUI();render()}
async function fileInit(){if(PAPER){PB.autosave().then(srcUI);return}if(!FS){srcUI();return}try{const r=await PCHIP.remembered();if(!r){srcUI();return}F.rem=r;F.dir=r.kind==='dir'?r.h:null;
  const p=await r.h.queryPermission({mode:'readwrite'});if(p==='granted'){F.h=await PCHIP.fileOf(r);await fileSync()}else{F.st='reconnect';srcUI()}}catch(e){srcUI()}}
function srcUI(){if(PAPER){paperSrc();return}const n=ALL.length,b=`${n} bet${n===1?'':'s'}`;$('pfCon').hidden=F.st!=='reconnect';
 $('pfSrc').innerHTML=F.st==='file'?`<span class="pf-dot on"></span>Saving automatically to ${F.h&&F.h.kind==='folder'?`your <b>${esc(F.h.name)}</b> folder`:`<b>${esc(F.h&&F.h.name||BT.FILE)}</b>${F.dir&&F.dir.name?` in <b>${esc(F.dir.name)}</b>`:''}`} · ${b}.`
  :F.st==='reconnect'?`<span class="pf-dot"></span>${b} from this browser. Reconnect to add the ones in <b>${BT.FILE}</b>.`
  :BT.FRAMED?`<span class="pf-dot bad"></span>This copy is running inside a preview, which can't open or save files on your computer. <a href="${BT.SITE}profile.html" target="_blank" rel="noopener">Open the site itself</a> to use <b>${BT.FILE}</b>.`
  :`<span class="pf-dot"></span>${b} from this browser.${FS?` Not saving yet: connect <b>${BT.FILE}</b> to load it and save every change into it automatically.`:` ${esc(BT.browserName)} can't save into a file by itself: <b>Load file</b> brings one in and <b>Download file</b> saves a copy.`}`;
 const on=F.st==='file';$('pfLoad').hidden=BT.FRAMED||(FS&&on)||FS;$('pfDl').hidden=BT.FRAMED||FS;$('pfCon').hidden=BT.FRAMED||!FS||on;$('pfCon').textContent=F.st==='reconnect'?'Reconnect bet file':'Connect bet file'}
$('pfCon').addEventListener('click',async()=>{if(PAPER){await PB.saveNow();srcUI();return}try{const r=F.rem||await PCHIP.remembered();if(!r||F.st!=='reconnect'){PCHIP.ask();return}const p=await r.h.requestPermission({mode:'readwrite'});if(p==='granted'){F.h=await PCHIP.fileOf(r);await fileSync()}}catch(e){}});
$('pfLoad').addEventListener('click',()=>$('pfIn').click());
$('pfIn').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
 try{take(BT.fromFile(await f.text()));if(PAPER)PB.autosave().then(srcUI);if(F.h&&!PAPER)await fileSync();srcUI();profileUI();render()}catch(x){$('pfSrc').innerHTML=`<span class="pf-dot bad"></span>${esc(x instanceof SyntaxError?`${f.name} isn't valid JSON, so it can't be read.`:x.message||"That isn't a Sports Algo bet file.")}`}});
$('pfDl').addEventListener('click',()=>{if(PAPER){PB.download();return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(BT.toFile(ALL,DEL),null,2)+'\n'],{type:'application/json'}));a.download=BT.FILE;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)});
window.addEventListener('storage',e=>{if(e.key===(PAPER?PB.KEY:BT.KEY)){ALL=loadAll();if(!PAPER)DEL=BT.loadDel();srcUI();render()}});
if(PAPER)window.addEventListener('sa-paper',()=>{ALL=PB.shown(PB.load());srcUI();render()});
// the paper file's status (paper.js saves it)
function paperSrc(){const n=ALL.length,F=PB.F,f=`<b>${esc(F.h&&F.h.name||PB.FILE)}</b>`;
 $('pfSrc').innerHTML=`${n} paper pick${n===1?'':'s'} from Live Picks: every suggested line at the price it first showed up, ¼ Kelly from $${PB.BANK} a day. `+
  (!PB.canFile?`${esc(BT.FRAMED?'This preview can\'t save files.':BT.browserName+' can\'t save into a file by itself.')} <b>Download file</b> saves a copy.`
  :F.st==='ok'?`<span class="pf-dot on"></span>Saving automatically to ${f}.`:F.st==='ask'?`<span class="pf-dot"></span>Press <b>Save to file</b> to update ${f}.`:F.st==='err'?`<span class="pf-dot bad"></span>Couldn't save: ${esc(F.err)}`:`<span class="pf-dot"></span>Not in a file yet: <b>Save to file</b> and pick your Logs folder.`);
 $('pfCon').hidden=!PB.canFile||F.st==='ok';$('pfCon').textContent='Save to file';$('pfLoad').hidden=false;$('pfDl').hidden=false}
window.addEventListener('sa-bets',e=>{if(window.Premium)Premium.autoUnlockFromCache();if(PAPER)return;ALL=BT.load();DEL=BT.loadDel();profileUI();srcUI();render();if(e.detail&&(e.detail.dir||e.detail.file))fileInit()});

// ---------- name, starting bankroll, filters ----------
const V={r:'all',l:'all',by:'league',sort:{k:'pnl',d:-1},hx:'all',pk:null,q:'',page:0,hs:{k:'at',d:-1},mo:null};
function profileUI(){const P=BT.profile();if(document.activeElement!==$('pfName'))$('pfName').value=P.name||'';if(document.activeElement!==$('pfBank'))$('pfBank').value=P.bank??'';PCHIP.avatar($('pfAv'),P.name);
 document.title=(PAPER?'Paper picks · ':P.name?P.name+' · ':'')+'Profile · Sports Algo'}
$('pfName').addEventListener('input',()=>{if($('pfName').value.length>25)$('pfName').value=$('pfName').value.slice(0,25);BT.setProfile({name:$('pfName').value.trim().slice(0,25)});PCHIP.avatar($('pfAv'),$('pfName').value);PCHIP.fill();document.title=($('pfName').value.trim()?$('pfName').value.trim()+' · ':'')+'Profile · Sports Algo'});
$('pfBank').addEventListener('input',()=>{const v=parseFloat($('pfBank').value);BT.setProfile({bank:isFinite(v)&&v>0?v:null});kpis(sel())});
const seg=(id,key,attr)=>$(id).addEventListener('click',e=>{const b=e.target.closest(`button[data-${attr}]`);if(!b)return;V[key]=b.dataset[attr];V.page=0;render()});
seg('pfRange','r','r');seg('pfLg','l','l');seg('brBy','by','b');seg('hiRes','hx','x');
// Model picks / Own picks: at most one on; press the lit one again to show both
$('hiPk').addEventListener('click',e=>{const b=e.target.closest('button[data-pk]');if(!b)return;V.pk=V.pk===b.dataset.pk?null:b.dataset.pk;V.page=0;history_()});
$('hiFind').addEventListener('input',()=>{V.q=$('hiFind').value.trim().toLowerCase();V.page=0;history_()});
function sel(){const cut=V.r==='all'?0:Date.now()-(+V.r)*864e5;return ALL.filter(b=>(V.l==='all'||b.sp===V.l)&&Date.parse(when(b))>=cut)}
const settled=L=>L.filter(b=>b.res&&b.res!=='void').sort((a,b)=>String(when(a)).localeCompare(String(when(b))));
const expOf=b=>b.res==='push'||!BT.isModel(b)||!fin(b.mp)||!(b.cost>0)?0:(+b.stake||0)*(b.mp/b.cost-1);

// ---------- headline numbers ----------
function kpis(L){const S=BT.stats(L),done=S.wins+S.losses+S.pushes,P=BT.profile(),allP=BT.stats(ALL).profit;
 const pw=L.filter(b=>BT.isModel(b)&&fin(b.power)),avgPow=pw.length?pw.reduce((s,b)=>s+b.power,0)/pw.length:NaN;
 const be=S.break_even_win_rate,wr=S.win_rate;
 const track=fin(wr)&&fin(be)?`<span class="pf-track" title="Win rate against the break-even rate for your prices"><i class="be" style="left:${be*100}%"></i><i class="wr ${wr>=be?'pos':'neg'}" style="left:${wr*100}%"></i></span>`:'';
 let peak=0,run=0;for(const b of settled(L)){run+=+b.pnl||0;peak=Math.max(peak,run)}
 const T=[
  {k:'P&amp;L',v:done?smoney(S.profit):'—',c:cls(S.profit),s:done?`ROI ${fin(S.roi)?pts(S.roi)+'%':'—'} on ${money(S.staked)} staked`:'Nothing settled yet',hero:1},
  {k:'Win rate',v:pct(wr),c:fin(wr)&&fin(be)?cls(wr-be):'',s:`${S.wins}–${S.losses}${S.pushes?'–'+S.pushes:''}${fin(be)?` · break-even ${pct(be)}`:''}`,x:track},
  (()=>{// every win and loss counts by its stake: a $50 bet moves this five times as much as a $10 one
   const D=settled(L).filter(b=>b.res==='win'||b.res==='loss'),st=b=>Math.max(0,+b.stake||0),T=D.reduce((s,b)=>s+st(b),0),W=D.filter(b=>b.res==='win').reduce((s,b)=>s+st(b),0);
   const pc=D.filter(b=>b.cost>0),PT=pc.reduce((s,b)=>s+st(b),0),bw=PT>0?pc.reduce((s,b)=>s+st(b)*b.cost,0)/PT:NaN,w=T>0?W/T:NaN;
   return{k:'Win rate by stake',v:pct(w),c:fin(w)&&fin(bw)?cls(w-bw):'',s:T>0?`${money(W)} of ${money(T)} won${fin(bw)?` · break-even ${pct(bw)}`:''}`:'Nothing settled yet',
    x:fin(w)&&fin(bw)?`<span class="pf-track" title="Stake-weighted win rate against the stake-weighted break-even"><i class="be" style="left:${bw*100}%"></i><i class="wr ${w>=bw?'pos':'neg'}" style="left:${w*100}%"></i></span>`:'',
    t:'Win rate where each bet counts by how much you staked: money staked on winners divided by money staked on winners and losers (pushes left out). Break-even is your average price, weighted the same way.'}})(),
  {k:'Reward : Risk',v:fin(S.avg_reward_to_risk)?S.avg_reward_to_risk.toFixed(2)+' : 1':'—',s:`profit factor ${fin(S.profit_factor)?S.profit_factor.toFixed(2):S.profit_factor===Infinity?'∞':'—'}`,t:'Average profit per $1 staked when a bet wins. Profit factor is money won divided by money lost; above 1 makes money.'},
  {k:'Model expected',v:fin(S.expected_profit)?smoney(S.expected_profit):'—',c:cls(S.expected_profit),s:fin(S.expected_profit)&&done?(S.profit>=S.expected_profit?`actual ${money(S.profit-S.expected_profit)} above`:`actual ${money(S.expected_profit-S.profit)} below`):'—',t:'What the model expected these bets to make at the prices you paid.'},
  {k:'Max drawdown',v:done?(S.max_drawdown>0?money(-S.max_drawdown):'$0'):'—',c:S.max_drawdown>0?'neg':'',s:done?`high point ${smoney(peak)}`:'—',t:'The biggest drop in running profit from a high point.'},
  PAPER?(()=>{const D=PB.day(PB.today(),ALL),X=PB.dayLine(D,true);return{k:'Today\'s bankroll',v:money(D.bank),c:cls(D.pnl),s:`started $${PB.BANK} · <b class="${X.cls}">${X.pct}</b> · ${D.n} pick${D.n===1?'':'s'}${D.risk>0?` · ${money(D.risk)} riding`:''}`,t:'Paper bankroll starts at $100 each day (Pacific) and stakes are ¼ Kelly of it.'}})():{k:'Bankroll',v:P.bank>0?money(P.bank+allP):'—',c:P.bank>0?cls(allP):'',s:P.bank>0?`${pts(allP/P.bank)}% from ${money(P.bank)}`:'Set a starting bankroll above',t:'Starting bankroll plus all-time profit (every league, all time).'},
  {k:'Avg edge',v:fin(S.avg_edge)?pts(S.avg_edge)+' pts':'—',c:cls(S.avg_edge),s:fin(avgPow)?`avg Power ${avgPow.toFixed(1)}/10`:'—'},
  {k:'Beat the market',v:pct(S.beat_market_rate),s:fin(S.avg_market_move)?`avg move ${pts(S.avg_market_move)} pts`:'Kalshi price after you bet',t:"How often Kalshi's price for your side moved your way after you bet."},
  {k:'Beat the close',v:pct(S.beat_close_rate),c:fin(S.beat_close_rate)?cls(S.beat_close_rate-.5):'',s:S.beat_close_n?`${S.beat_close_n} pregame bet${S.beat_close_n===1?'':'s'}${fin(S.avg_clv_points)?` · avg ${S.avg_clv_points>=0?'+':'−'}${Math.abs(S.avg_clv_points).toFixed(1)} pts`:''}`:'Pregame bets, once the game starts',t:"How often a pregame bet beat the sportsbook's closing line (DraftKings via ESPN): a better line, or the same line at a better price than the no-vig close. The surest sign of real edge over many bets."},
  {k:'Open bets',v:String(S.open),s:S.open?`${money(S.at_risk)} at risk`:'All settled'}];
 $('pfKpis').innerHTML=T.map(t=>`<div class="pf-k${t.hero?' hero':''}"${t.t?` title="${esc(t.t)}"`:''}><small>${t.k}</small><strong class="${t.c||''}">${t.v}</strong>${t.x||''}<span>${t.s}</span></div>`).join('')}

// ---------- charts: small SVG helpers ----------
const NS='http://www.w3.org/2000/svg';
const nice=(lo,hi,n=4)=>{const span=hi-lo||1,raw=span/n,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=raw)||10*mag,t=[];for(let v=Math.floor(lo/st)*st;v<=hi+1e-9;v+=st)t.push(+v.toFixed(10));return t};
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function tipAt(tip,wrap,x,y,html){tip.innerHTML=html;tip.hidden=false;const W=wrap.clientWidth,tw=tip.offsetWidth,th=tip.offsetHeight;let l=x+14;if(l+tw>W)l=x-14-tw;tip.style.left=Math.max(0,l)+'px';tip.style.top=Math.max(0,Math.min(y-th/2,wrap.clientHeight-th))+'px'}

// running P&L, actual against model expected: bet by bet, or by date (one point per day, spaced by the calendar)
let EQBY=(()=>{try{return localStorage.getItem('sa-eq-by')==='date'?'date':'bet'}catch(e){return'bet'}})();
const dayKey=b=>typeof ptKey==='function'?ptKey(when(b)):String(when(b)).slice(0,10);
const dayT=k=>Date.parse(k+'T12:00:00');
function equity(L){const svg=$('eq'),wrap=$('eqWrap'),tip=$('eqTip'),D=settled(L);const W=wrap.clientWidth,H=Math.max(220,Math.min(320,W*.42));svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height=H+'px';
 const BY=EQBY==='date';
 $('eqLeg').innerHTML=(D.length?'<span><i class="ln act"></i>Actual</span><span><i class="ln exp"></i>Model expected</span>':'')+`<span class="seg sm pf-eqby" role="group" aria-label="Plot by"><button type="button" data-by="bet" aria-pressed="${!BY}">By bet</button><button type="button" data-by="date" aria-pressed="${BY}">By date</button></span>`;
 if(D.length<1){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Settle a bet to start the line</text>`;$('eqCap').textContent='';return}
 const pts_=[];let a=0,e=0;
 if(!BY){pts_.push({i:0,x:0,a:0,e:0,b:null});D.forEach((b,i)=>{a+=+b.pnl||0;e+=expOf(b);pts_.push({i:i+1,x:i+1,a,e,b})})}
 else{const days=new Map();for(const b of D){const k=dayKey(b);if(!days.has(k))days.set(k,[]);days.get(k).push(b)}
  const K=[...days.keys()].sort();pts_.push({i:0,x:dayT(K[0])-864e5,a:0,e:0,b:null});
  K.forEach((k,j)=>{const B=days.get(k);let d=0,de=0,w=0,l=0;for(const b of B){d+=+b.pnl||0;de+=expOf(b);if(b.res==='win')w++;else if(b.res==='loss')l++}a+=d;e+=de;pts_.push({i:j+1,x:dayT(k),a,e,day:k,B,d,w,l})})}
 const vals=pts_.flatMap(p=>[p.a,p.e]),lo0=Math.min(0,...vals),hi0=Math.max(0,...vals),pad=(hi0-lo0||10)*.08,ty=nice(lo0-pad,hi0+pad,5);
 const lo=Math.min(ty[0],lo0-pad),hi=Math.max(ty[ty.length-1],hi0+pad),m={l:W<520?50:58,r:W<520?84:118,t:14,b:28},lab=v=>W<520?short(v):smoney(v),iw=W-m.l-m.r,ih=H-m.t-m.b,n=pts_.length-1;
 const x0=pts_[0].x,x1=pts_[n].x,X=i=>m.l+(x1>x0?(pts_[i].x-x0)/(x1-x0):0.5)*iw,Y=v=>m.t+(hi-v)/(hi-lo)*ih;
 const path=k=>pts_.map((p,j)=>`${j?'L':'M'}${X(p.i).toFixed(1)},${Y(p[k]).toFixed(1)}`).join('');
 const xt=BY?[...new Set(Array.from({length:Math.min(6,n)},(_,j)=>Math.round(1+j*(n-1)/Math.max(1,Math.min(6,n)-1))))].filter(v=>v>=1&&v<=n):nice(0,n,Math.min(6,Math.max(1,n))).filter(v=>Number.isInteger(v)&&v>=0&&v<=n);
 const xl=v=>BY?fdate(pts_[v].day+'T12:00:00'):v;
 let h='<defs><linearGradient id="eqG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--home)" stop-opacity=".22"/><stop offset="1" stop-color="var(--home)" stop-opacity="0"/></linearGradient></defs>';
 h+=ty.filter(v=>v>=lo&&v<=hi).map(v=>`<line class="gr${v===0?' z':''}" x1="${m.l}" x2="${m.l+iw}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end">${short(v)||'$0'}</text>`).join('');
 h+=xt.map(v=>`<text x="${X(v)}" y="${H-8}" text-anchor="middle">${xl(v)}</text>`).join('');
 h+=`<path d="${path('a')}L${X(n)},${Y(0)}L${X(0)},${Y(0)}Z" fill="url(#eqG)"/>`;
 h+=`<path d="${path('e')}" class="ln-exp"/><path d="${path('a')}" class="ln-act"/>`;
 // end labels, pushed apart if they'd overlap
 let ya=Y(pts_[n].a),ye=Y(pts_[n].e);if(Math.abs(ya-ye)<16){const mid=(ya+ye)/2,s=ya<=ye?-1:1;ya=mid+s*8;ye=mid-s*8}
 h+=`<circle cx="${X(n)}" cy="${Y(pts_[n].a)}" r="4" class="dot-act"/><text class="el" x="${X(n)+8}" y="${ya+4}">Actual ${lab(pts_[n].a)}</text><text class="el mute" x="${X(n)+8}" y="${ye+4}">Model ${lab(pts_[n].e)}</text>`;
 h+=`<line id="eqX" class="xh" y1="${m.t}" y2="${m.t+ih}" visibility="hidden"/><circle id="eqDa" r="5" class="dot-act" visibility="hidden"/><circle id="eqDe" r="4" class="dot-exp" visibility="hidden"/><rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/>`;
 svg.innerHTML=h;
 $('eqCap').textContent=BY?`${D.length} settled bet${D.length===1?'':'s'} over ${n} day${n===1?'':'s'} with results, from ${fdate(pts_[1].day+'T12:00:00')} to ${fdate(pts_[n].day+'T12:00:00')}, spaced by date. The dashed line is what the model expected at the prices paid.`:`${D.length} settled bet${D.length===1?'':'s'} in order, from ${fdate(when(D[0]))} to ${fdate(when(D[D.length-1]))}. The dashed line is what the model expected at the prices paid.`;
 const hit=svg.querySelector('.hit'),xh=svg.querySelector('#eqX'),da=svg.querySelector('#eqDa'),de=svg.querySelector('#eqDe');
 const show=ev=>{const r=svg.getBoundingClientRect(),x=(ev.touches?ev.touches[0].clientX:ev.clientX)-r.left;let i=1;if(BY){let bd=1e9;for(let j=1;j<=n;j++){const dx=Math.abs(X(j)-x);if(dx<bd){bd=dx;i=j}}}else i=Math.max(1,Math.min(n,Math.round((x-m.l)/iw*n)));const p=pts_[i],b=p.b;
  [xh].forEach(el=>{el.setAttribute('x1',X(i));el.setAttribute('x2',X(i));el.setAttribute('visibility','visible')});da.setAttribute('cx',X(i));da.setAttribute('cy',Y(p.a));de.setAttribute('cx',X(i));de.setAttribute('cy',Y(p.e));da.setAttribute('visibility','visible');de.setAttribute('visibility','visible');
  if(BY){tipAt(tip,wrap,X(i),Y(p.a),`<b>${esc(fdate(p.day+'T12:00:00',{weekday:'short',month:'short',day:'numeric'}))}</b><span>${p.B.length} bet${p.B.length===1?'':'s'} settled · ${p.w}–${p.l}</span><span class="${p.d>0?'pos':p.d<0?'neg':''}">Day ${smoney(p.d)}</span><span>Running <b>${smoney(p.a)}</b> · model ${smoney(p.e)}</span>`);return}
  tipAt(tip,wrap,X(i),Y(p.a),`<b>#${i} · ${esc(fdate(when(b)))}</b><span>${esc(b.label)}</span><span class="${b.res==='win'?'pos':b.res==='loss'?'neg':''}">${b.res==='win'?'Won':b.res==='loss'?'Lost':'Push'} ${smoney(+b.pnl||0)}</span><span>Running <b>${smoney(p.a)}</b> · model ${smoney(p.e)}</span>`)};
 const hide=()=>{tip.hidden=true;[xh,da,de].forEach(el=>el.setAttribute('visibility','hidden'))};
 hit.addEventListener('mousemove',show);hit.addEventListener('touchstart',show,{passive:true});hit.addEventListener('touchmove',show,{passive:true});hit.addEventListener('mouseleave',hide)}

$('eqLeg').addEventListener('click',e=>{const b=e.target.closest('button[data-by]');if(!b||b.dataset.by===EQBY)return;EQBY=b.dataset.by;try{localStorage.setItem('sa-eq-by',EQBY)}catch(x){}draw()});

// model chance against how often bets actually won
function calib(L){const svg=$('calib'),wrap=svg.parentNode,tip=$('calibTip'),C=BT.calibration(settled(L));const W=wrap.clientWidth,H=Math.min(320,Math.max(240,W*.78));svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height=H+'px';
 const n=C.reduce((s,c)=>s+c.n,0);$('calibCap').textContent=n?`${n} settled win/loss bet${n===1?'':'s'}. On the dashed line, the model is spot on.${n<50?' Needs about 50 to 100 bets to mean much.':''}`:'Settle some bets to see how the model\'s chances hold up.';
 const m={l:46,r:14,t:24,b:36},iw=W-m.l-m.r,ih=H-m.t-m.b,lo=Math.min(.4,...C.map(c=>Math.floor(Math.min(c.model,c.actual)*10)/10)),hi=1;
 const X=v=>m.l+(v-lo)/(hi-lo)*iw,Y=v=>m.t+(hi-v)/(hi-lo)*ih,ticks=[];for(let v=lo;v<=hi+1e-9;v+=.1)ticks.push(+v.toFixed(1));
 let h=ticks.map(v=>`<line class="gr" x1="${m.l}" x2="${m.l+iw}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${Math.round(v*100)}%</text>${iw<380&&Math.round(v*10)%2?'':`<text x="${X(v)}" y="${m.t+ih+16}" text-anchor="middle">${Math.round(v*100)}%</text>`}`).join('');
 h+=`<text x="${m.l+iw/2}" y="${H-2}" text-anchor="middle" class="axl">Model's chance</text><text x="${m.l-6}" y="${m.t-10}" text-anchor="end" class="axl">Won</text>`;
 h+=`<line class="diag" x1="${X(lo)}" y1="${Y(lo)}" x2="${X(hi)}" y2="${Y(hi)}"/>`;
 h+=C.map((c,i)=>{const r=Math.min(14,4+Math.sqrt(c.n)*1.6);return `<circle class="cdot ${c.actual>=c.model?'over':'under'}" data-i="${i}" cx="${X(Math.max(lo,c.model))}" cy="${Y(Math.max(lo,c.actual))}" r="${r}"/><text x="${X(Math.max(lo,c.model))+r+4}" y="${Y(Math.max(lo,c.actual))+4}">${c.n}</text>`}).join('');
 svg.innerHTML=h;
 svg.querySelectorAll('.cdot').forEach(el=>{const c=C[+el.dataset.i];el.addEventListener('mouseenter',()=>tipAt(tip,wrap,+el.getAttribute('cx'),+el.getAttribute('cy'),`<b>Model said ${c.name}</b><span>${c.n} bet${c.n===1?'':'s'} · model avg ${pct(c.model)}</span><span class="${c.actual>=c.model?'pos':'neg'}">Won ${pct(c.actual)}</span>`));el.addEventListener('mouseleave',()=>tip.hidden=true)})}

// ---------- P&L calendar ----------
function calendar(L){const D=settled(L),by=new Map();for(const b of D){const k=BT.dayOf(b);const x=by.get(k)||{p:0,n:0,w:0,l:0,u:0,s:0};x.p+=+b.pnl||0;x.n++;x.s+=+b.stake||0;if(b.res==='win')x.w++;else if(b.res==='loss')x.l++;else x.u++;by.set(k,x)}
 if(!V.mo){const t=ptKey(Date.now()).split('-').map(Number);V.mo=[t[0],t[1]-1]} // opens on this month, with today picked
 const[y,mo]=V.mo,first=new Date(y,mo,1),days=new Date(y,mo+1,0).getDate(),lead=first.getDay(),today=day(new Date().toISOString());
 $('calMo').textContent=first.toLocaleDateString([],{month:'long',year:'numeric'});
 const inMo=[...by].filter(([k])=>k.startsWith(`${y}-${String(mo+1).padStart(2,'0')}`)),mx=Math.max(1,...inMo.map(([,x])=>Math.abs(x.p)));
 // each row ends with a week box: that Sunday-to-Saturday week's P&L (days in the next or last month count too)
 const kOf=dt=>`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`,rows=Math.ceil((lead+days)/7);V.wk=[];
 const wkBox=r=>{const ks=Array.from({length:7},(_,j)=>kOf(new Date(y,mo,1-lead+7*r+j))),xs=ks.map(k=>by.get(k)||null),z=xs.filter(Boolean),W={ks,xs,p:0,n:0,w:0,l:0,u:0,s:0};
  for(const x of z)for(const f of['p','n','w','l','u','s'])W[f]+=x[f];V.wk[r]=W;const col=W.p>0?'var(--win)':W.p<0?'var(--loss)':null;
  return W.n?`<button type="button" class="wk" data-w="${r}" aria-expanded="false" aria-label="Week of ${fdate(ks[0]+'T20:00:00Z',{month:'long',day:'numeric'})}: ${W.n} bets, ${smoney(W.p)}. Show the summary"${col?` style="--wc:${col}"`:''}><span>Wk</span><b>${short(W.p)||'$0'}</b></button>`:`<div class="wk none" aria-hidden="true"><span>Wk</span><b>—</b></div>`};
 let h=['S','M','T','W','T','F','S'].map(d=>`<b class="dw">${d}</b>`).join('')+'<b class="dw">Week</b>'+'<i></i>'.repeat(lead);
 for(let d=1;d<=days;d++){const k=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,x=by.get(k);
  const t=x?Math.min(1,Math.abs(x.p)/mx):0,col=x&&x.p>0?'var(--win)':x&&x.p<0?'var(--loss)':null,stake=x?money(x.s):'',stakeShort=x?(short(Math.abs(x.s)).replace(/^\+/,'')||'$0'):'';
  h+=`<div class="cd${x?' has':''}${k===today?' today':''}${k===DY.day?' sel':''}" data-k="${k}" role="button" tabindex="0" aria-pressed="${k===DY.day}" aria-label="${fdate(k+'T20:00:00Z',{weekday:'long',month:'long',day:'numeric'})}${x?`: ${x.n} settled, ${stake} staked, P and L ${smoney(x.p)}`:''}"${col?` style="background:color-mix(in srgb,${col} ${Math.round(18+t*62)}%,var(--panel))"`:''}${x?` title="${fdate(k+'T20:00:00Z')}: ${x.n} bet${x.n>1?'s':''}, ${x.w}–${x.l}, ${stake} staked, ${smoney(x.p)} P&L"`:''}><div class="cd-h"><span>${d}</span>${x&&x.w+x.l?`<em title="Won–lost">${x.w}–${x.l}</em>`:''}</div>${x?`<div class="cd-money"><small>${stakeShort}</small><b>${short(x.p)||'$0'}</b></div>`:''}</div>`;if((lead+d)%7===0)h+=wkBox((lead+d)/7-1)}
 if((lead+days)%7)h+='<i></i>'.repeat(7-(lead+days)%7)+wkBox(rows-1);
 $('cal').innerHTML=h+'<div class="wk-pop" id="wkPop" role="dialog" aria-label="Week summary" hidden></div>';
 const tot=inMo.reduce((s,[,x])=>s+x.p,0),nb=inMo.reduce((s,[,x])=>s+x.n,0),up=inMo.filter(([,x])=>x.p>0).length,dn=inMo.filter(([,x])=>x.p<0).length,best=inMo.slice().sort((a,b)=>b[1].p-a[1].p)[0];
 $('calSum').innerHTML=nb?`${first.toLocaleDateString([],{month:'long'})}: <b class="${cls(tot)}">${smoney(tot)}</b> on ${nb} bet${nb>1?'s':''} · ${up} up day${up===1?'':'s'}, ${dn} down${best&&best[1].p>0?` · best ${fdate(best[0]+'T20:00:00Z')} ${smoney(best[1].p)}`:''}`:'No settled bets this month.'}
// ---------- week summary popup ----------
function wkOpen(btn){const W=V.wk[+btn.dataset.w],pop=$('wkPop');if(!W||!pop)return;
 if(!pop.hidden&&pop.dataset.w===btn.dataset.w)return wkClose();
 const done=W.w+W.l,roi=W.s>0?W.p/W.s:NaN,on=W.xs.map((x,i)=>x?[W.ks[i],x]:null).filter(Boolean),up=on.filter(([,x])=>x.p>0).length,dn=on.filter(([,x])=>x.p<0).length;
 const best=on.slice().sort((a,b)=>b[1].p-a[1].p)[0],worst=on.slice().sort((a,b)=>a[1].p-b[1].p)[0],mx=Math.max(1,...on.map(([,x])=>Math.abs(x.p))),d=k=>fdate(k+'T20:00:00Z');
 const strip=W.ks.map((k,i)=>{const x=W.xs[i],h=x?Math.max(8,Math.abs(x.p)/mx*100):0;return`<div class="wk-d" title="${d(k)}${x?`: ${smoney(x.p)}`:''}"><div class="wk-bar">${x?`<i class="${x.p>=0?'up':'dn'}" style="height:${h.toFixed(0)}%"></i>`:''}</div><small>${'SMTWTFS'[i]}</small></div>`}).join('');
 pop.innerHTML=`<div class="wk-h"><b>Week of ${d(W.ks[0])} – ${d(W.ks[6])}</b><button type="button" class="wk-x" aria-label="Close">×</button></div>
  <div class="wk-big ${cls(W.p)}">${smoney(W.p)}</div>
  <div class="wk-strip">${strip}</div>
  <dl class="wk-kv"><dt>Bets</dt><dd>${W.n}</dd><dt>Record</dt><dd>${W.w}–${W.l}${W.u?`–${W.u}`:''}${done?` <i>(${pct(W.w/done)} won)</i>`:''}</dd>
  <dt>Staked</dt><dd>${money(W.s)}</dd><dt>ROI</dt><dd class="${cls(roi)}">${fin(roi)?(roi>0?'+':roi<0?'−':'')+pct(Math.abs(roi)):'—'}</dd>
  <dt>Days</dt><dd>${up} up, ${dn} down</dd>${best&&best[1].p>0?`<dt>Best day</dt><dd>${d(best[0])} <span class="pos">${smoney(best[1].p)}</span></dd>`:''}${worst&&worst[1].p<0?`<dt>Worst day</dt><dd>${d(worst[0])} <span class="neg">${smoney(worst[1].p)}</span></dd>`:''}</dl>`;
 pop.dataset.w=btn.dataset.w;pop.hidden=false;$('cal').querySelectorAll('.wk[aria-expanded]').forEach(b=>{const o=b===btn;b.setAttribute('aria-expanded',o);b.classList.toggle('open',o)});
 // to the left of the week column, level with the row; kept inside the calendar
 const g=$('cal'),gh=g.clientHeight,ph=pop.offsetHeight;pop.style.right=(g.clientWidth-btn.offsetLeft+8)+'px';pop.style.top=Math.max(0,Math.min(btn.offsetTop,gh-ph))+'px'}
function wkClose(){const pop=$('wkPop');if(!pop||pop.hidden)return;pop.hidden=true;const b=$('cal').querySelector('.wk.open');if(b){b.classList.remove('open');b.setAttribute('aria-expanded','false');b.focus()}}
$('cal').addEventListener('click',e=>{const b=e.target.closest('.wk[data-w]');if(b){e.stopPropagation();wkOpen(b);return}if(e.target.closest('.wk-x'))wkClose()});
document.addEventListener('click',e=>{if(!e.target.closest('#wkPop,.wk[data-w]'))wkClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')wkClose()});
$('calPrev').addEventListener('click',()=>{if(V.byMo){V.ym--;months(sel());return}let[y,m]=V.mo;m--;if(m<0){m=11;y--}V.mo=[y,m];calendar(sel())});
$('calNext').addEventListener('click',()=>{if(V.byMo){V.ym++;months(sel());return}let[y,m]=V.mo;m++;if(m>11){m=0;y++}V.mo=[y,m];calendar(sel())});
// ---------- P&L by month: a year of months. The calendar card takes over the Bets by Day spot (animated) ----------
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function months(L){if(!V.ym)V.ym=(V.mo||[new Date().getFullYear()])[0];const y=V.ym,by=Array.from({length:12},()=>({p:0,n:0,w:0,l:0,s:0}));
 for(const b of settled(L)){const k=BT.dayOf(b);if(!k||+k.slice(0,4)!==y)continue;const x=by[+k.slice(5,7)-1];x.p+=+b.pnl||0;x.n++;x.s+=+b.stake||0;if(b.res==='win')x.w++;else if(b.res==='loss')x.l++}
 const mx=Math.max(1,...by.map(x=>Math.abs(x.p))),t=ptKey(Date.now()).split('-').map(Number);$('calMo').textContent=String(y);
 $('calYr').innerHTML=by.map((x,i)=>{const col=x.p>0?'var(--win)':x.p<0?'var(--loss)':null,a=x.n?Math.min(1,Math.abs(x.p)/mx):0;
  return `<button type="button" class="pf-mt${x.n?' has':''}${y===t[0]&&i===t[1]-1?' now':''}" data-m="${i}" style="--i:${i}${col?`;background:color-mix(in srgb,${col} ${Math.round(16+a*58)}%,var(--panel))`:''}" title="${x.n?`${x.n} bets, ${x.w}–${x.l}, ${smoney(x.p)}. Open this month`:'Open this month'}">
   <span class="pf-mt-h"><b>${MON[i]}</b>${x.w+x.l?`<em>${x.w}–${x.l}</em>`:''}</span><strong>${x.n?(short(x.p)||'$0'):'—'}</strong><small>${x.n?`${x.n} bet${x.n>1?'s':''} · ${x.s?((x.p/x.s>=0?'+':'')+(x.p/x.s*100).toFixed(1)+'%'):'0%'}`:'No bets'}</small></button>`}).join('');
 const tot=by.reduce((s,x)=>s+x.p,0),nb=by.reduce((s,x)=>s+x.n,0),up=by.filter(x=>x.p>0).length,dn=by.filter(x=>x.p<0).length,bi=by.reduce((b,x,i)=>x.n&&(b<0||x.p>by[b].p)?i:b,-1);
 $('calSum').innerHTML=nb?`${y}: <b class="${cls(tot)}">${smoney(tot)}</b> on ${nb} bet${nb>1?'s':''} · ${up} up month${up===1?'':'s'}, ${dn} down${bi>=0&&by[bi].p>0?` · best ${MON[bi]} ${smoney(by[bi].p)}`:''}`:`No settled bets in ${y}.`}
function setByMo(on){if(!!V.byMo===on)return;V.byMo=on;const card=$('cal').closest('.pf-card'),dy=$('byDay'),two=card.parentNode,T=$('calMoTog');
 T.setAttribute('aria-pressed',on);$('calCap').textContent=on?'Profit by month, by the day each game was played. Click a month to open it.':'Profit by the day each game was played.';$('calPrev').setAttribute('aria-label',on?'Previous year':'Previous month');$('calNext').setAttribute('aria-label',on?'Next year':'Next month');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,side=getComputedStyle(two).gridTemplateColumns.split(' ').length>1&&!calm;
 const swap=()=>{$('cal').hidden=on;$('calYr').hidden=!on;if(on){V.ym=V.mo[0];months(sel())}else calendar(sel())};
 const slide=(w0,done)=>{const w1=card.getBoundingClientRect().width;card.style.width=w0+'px';void card.offsetWidth;card.classList.add('pf-sliding');card.style.width=w1+'px';
  setTimeout(()=>{card.classList.remove('pf-sliding');card.style.width='';done&&done()},480)};
 if(on){dy.classList.add('pf-out');setTimeout(()=>{const w0=card.getBoundingClientRect().width;dy.hidden=true;card.classList.add('pf-wide');swap();if(side)slide(w0)},side?260:200)}
 else{const w0=card.getBoundingClientRect().width;card.classList.remove('pf-wide');dy.hidden=false;swap();if(side)slide(w0,()=>dy.classList.remove('pf-out'));else requestAnimationFrame(()=>dy.classList.remove('pf-out'))}}
$('calMoTog').addEventListener('click',()=>setByMo(!V.byMo));
$('calYr').addEventListener('click',e=>{const b=e.target.closest('.pf-mt');if(!b)return;V.mo=[V.ym,+b.dataset.m];setByMo(false)});

// ---------- P&L table ----------
const GROUPS={
 league:b=>[b.sp,NAME[b.sp]||b.sp],
 market:b=>{const m=b.rule&&b.rule.m,T={ml:['a','Moneyline'],sp:['b','Spread'],tot:['c','Total'],rng:['c','Total'],prop:['d','Player prop'],parlay:['e','Parlay'],mov:['f','Method of victory'],dist:['g','Rounds'],rnd:['g','Rounds']};if(T[m])return T[m];
  // no rule (an imported CSV row): read the bet's wording
  const t=String(b.label||'');return /\b(ML|moneyline|to win)\b/i.test(t)?T.ml:/\b(over|under|[ou]\s?\d)/i.test(t)?T.tot:/(^|\s)[+\-−]\d+(\.5)?\b/.test(t)?T.sp:['h','Other']},
 pick:b=>BT.isModel(b)?['a','Model picks']:['b','My own picks'],
 power:b=>!BT.isModel(b)?['y','My own picks']:!fin(b.power)?['z','No score']:b.power>=8?['a','Power 8–10']:b.power>=6?['b','Power 6–8']:b.power>=4?['c','Power 4–6']:['d','Power under 4'],
 // edge in probability points (model chance minus the price) when the bet was logged, for model picks and your own alike
 edge:b=>!fin(b.edge)?['z','No edge logged']:b.edge>=.1?['a','10+ pts']:b.edge>=.06?['b','6–10 pts']:b.edge>=.03?['c','3–6 pts']:b.edge>=0?['d','0–3 pts']:['e','Negative'],
 timing:b=>b.pre?['a','Pregame']:['b','Live'],
 contract:b=>b.ct==='yes'?['a','YES']:b.ct==='no'?['b','NO']:['c','Sportsbook'],
 month:b=>{const d=new Date(when(b)),[py,pm]=ptKey(d).split('-').map(Number);return[`${9999-py}-${String(99-(pm-1)).padStart(2,'0')}`,d.toLocaleDateString([],{month:'short',year:'numeric'})]}};
const COLS=[['name','Split',0],['n','Bets',1],['rec','W–L–P',0],['wr','Win %',1],['be','Break-even',1],['staked','Staked',1],['pnl','P&L',1],['roi','ROI',1],['edge','Avg edge',1]];
function rowOf(name,list){const S=BT.stats(list);return{name,n:S.wins+S.losses+S.pushes,rec:`${S.wins}–${S.losses}–${S.pushes}`,wr:S.win_rate,be:S.break_even_win_rate,staked:S.staked,pnl:S.profit,roi:S.roi,edge:S.avg_edge}}
function table(L){const D=settled(L),g=GROUPS[V.by],by=new Map();for(const b of D){const[k,name]=g(b);if(!by.has(k))by.set(k,{name,list:[]});by.get(k).list.push(b)}
 document.querySelectorAll('#brBy button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b===V.by));
 if(!D.length){$('brT').innerHTML='<tbody><tr><td class="pf-none">No settled bets in this range.</td></tr></tbody>';return}
 let rows=[...by].map(([k,x])=>({k,...rowOf(x.name,x.list)}));const{k,d}=V.sort;
 rows.sort((a,b)=>k==='name'?(V.by==='month'||V.by==='power'||V.by==='edge'||V.by==='timing'||V.by==='contract'?String(a.k).localeCompare(String(b.k))*d*-1:String(a.name).localeCompare(String(b.name))*d*-1):((fin(a[k])?a[k]:-1e18)-(fin(b[k])?b[k]:-1e18))*d);
 const mx=Math.max(1,...rows.map(r=>Math.abs(r.pnl))),T=rowOf('All',D);
 const cell=(r,c)=>{const v=r[c];switch(c){case 'name':return `<th scope="row">${esc(v)}</th>`;case 'n':return `<td>${v}</td>`;case 'rec':return `<td class="c-rec">${v}</td>`;
  case 'wr':return `<td class="${fin(r.wr)&&fin(r.be)?cls(r.wr-r.be):''}">${pct(v)}</td>`;case 'be':return `<td class="mute c-be">${pct(v)}</td>`;case 'staked':return `<td class="c-staked">${money(v)}</td>`;
  case 'pnl':return `<td class="pl"><div class="plw"><span class="pf-bar"><i class="${v>=0?'p':'n'}" style="width:${Math.abs(v)/mx*50}%"></i></span><b class="${cls(v)}">${smoney(v)}</b></div></td>`;
  case 'roi':return `<td class="${cls(v)}">${fin(v)?pts(v)+'%':'—'}</td>`;case 'edge':return `<td class="c-edge">${fin(v)?pts(v):'—'}</td>`}};
 $('brT').innerHTML=`<thead><tr>${COLS.map(([c,t,num])=>`<th scope="col" class="c-${c} ${num?'num':''}${V.sort.k===c?' on':''}" data-k="${c}" aria-sort="${V.sort.k===c?(V.sort.d<0?'descending':'ascending'):'none'}"><button type="button">${t}${V.sort.k===c?(V.sort.d<0?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead>
 <tbody>${rows.map(r=>`<tr>${COLS.map(([c])=>cell(r,c)).join('')}</tr>`).join('')}</tbody><tfoot><tr>${COLS.map(([c])=>cell(T,c)).join('')}</tr></tfoot>`}
// Stats at a glance: league, bet type, month and edge size side by side (same date range and league filter as above)
const GL4=[['league','By league'],['market','By bet type'],['month','By month'],['edge','By edge size']];
function glance(L){const el=$('pfGl');if(!el)return;const D=settled(L);
 if(!D.length){el.innerHTML='<p class="pf-none">No settled bets in this range.</p>';return}
 const ord=k=>k==='league'?(a,b)=>b.n-a.n||String(a.name).localeCompare(String(b.name)):(a,b)=>String(a.k).localeCompare(String(b.k));
 el.innerHTML=GL4.map(([k,t])=>{const g=GROUPS[k],by=new Map();for(const b of D){const[kk,name]=g(b);if(!by.has(kk))by.set(kk,{name,list:[]});by.get(kk).list.push(b)}
  let rows=[...by].map(([kk,x])=>({k:kk,...rowOf(x.name,x.list)})).sort(ord(k));const more=k==='month'&&rows.length>6?rows.length-6:0;if(more)rows=rows.slice(0,6);
  return `<div class="gl-c"><h3>${t}</h3><table class="pf-t gl-t"><thead><tr><th scope="col">${t.replace('By ','').replace(/^./,c=>c.toUpperCase())}</th><th scope="col" class="num">Bets</th><th scope="col" class="num">Win %</th><th scope="col" class="num">ROI</th><th scope="col" class="num">P&amp;L</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.name)}</th><td>${r.n}</td><td class="${fin(r.wr)&&fin(r.be)?cls(r.wr-r.be):''}">${pct(r.wr)}</td><td class="${cls(r.roi)}">${fin(r.roi)?pts(r.roi)+'%':'—'}</td><td class="${cls(r.pnl)}">${smoney(r.pnl)}</td></tr>`).join('')}</tbody></table>${more?`<p class="cap">${more} earlier month${more>1?'s':''} in the P&amp;L Table (Month).</p>`:''}</div>`}).join('')}
$('brT').addEventListener('click',e=>{const th=e.target.closest('th[data-k]');if(!th)return;const k=th.dataset.k;V.sort=V.sort.k===k?{k,d:-V.sort.d}:{k,d:k==='name'?1:-1};table(sel())});

// ---------- streaks, best and worst ----------
function streaks(L){const D=settled(L).filter(b=>b.res==='win'||b.res==='loss');
 if(!D.length){$('streak').innerHTML='<p class="pf-none">No wins or losses yet.</p>';$('bw').innerHTML='<p class="pf-none">No settled bets yet.</p>';return}
 let cur=0,curT='',bw=0,bl=0,run=0,rt='';for(const b of D){if(b.res===rt)run++;else{rt=b.res;run=1}if(rt==='win')bw=Math.max(bw,run);else bl=Math.max(bl,run)}cur=run;curT=rt;
 const last=D.slice(-12);
 $('streak').innerHTML=`<div class="pf-sk"><div><small>Current</small><strong class="${curT==='win'?'pos':'neg'}">${curT==='win'?'W':'L'}${cur}</strong></div><div><small>Longest win run</small><strong>${bw}</strong></div><div><small>Longest losing run</small><strong>${bl}</strong></div></div>
  <p class="pf-lh">Last ${last.length}, oldest first</p><div class="pf-last">${last.map(b=>`<span class="${b.res==='win'?'w':'l'}" title="${esc(fdate(when(b)))} · ${esc(b.label)} · ${smoney(+b.pnl||0)}">${b.res==='win'?'W':'L'}</span>`).join('')}</div>${numbers(L)}`;
 const S=settled(L).filter(b=>fin(+b.pnl)),top=S.filter(b=>b.pnl>0).sort((a,b)=>b.pnl-a.pnl).slice(0,3),bot=S.filter(b=>b.pnl<0).sort((a,b)=>a.pnl-b.pnl).slice(0,3);
 const li=b=>`<li><div><b>${esc(b.label)}</b><span>${esc(NAME[b.sp]||b.sp)} · ${gameTxt(b)} · ${esc(fdate(when(b)))} · paid ${pct(b.cost)}</span></div><strong class="${cls(b.pnl)}">${smoney(b.pnl)}</strong></li>`;
 $('bw').innerHTML=`<p class="pf-lh">Best</p><ul class="pf-bl">${top.map(li).join('')||'<li class="pf-none">No wins yet.</li>'}</ul><p class="pf-lh">Worst</p><ul class="pf-bl">${bot.map(li).join('')||'<li class="pf-none">No losses yet.</li>'}</ul>`}

// the everyday numbers: what a typical bet looks like, best and worst days, pregame against live
function numbers(L){const D=settled(L),avg=f=>{const v=D.map(f).filter(fin);return v.length?v.reduce((s,x)=>s+x,0)/v.length:NaN};
 const by=new Map();for(const b of D){const k=BT.dayOf(b);by.set(k,(by.get(k)||0)+(+b.pnl||0))}const days=[...by].sort((a,b)=>b[1]-a[1]);
 const part=f=>{const S=BT.stats(D.filter(f));return S.wins+S.losses+S.pushes?`${smoney(S.profit)} · ${S.wins}–${S.losses}`:'—'};
 const span=D.length?Math.max(1,(Date.parse(when(D[D.length-1]))-Date.parse(when(D[0])))/864e5):0;
 const R=[['Avg stake',money(avg(b=>+b.stake))],['Avg price paid',`${pct(avg(b=>b.cost))} · ${toAm(avg(b=>b.cost))}`],['Avg model chance',pct(avg(b=>BT.isModel(b)?b.mp:NaN))],['Model picks',`${D.filter(BT.isModel).length} of ${D.length}`],
  ['Best day',days.length&&days[0][1]>0?`${fdate(days[0][0]+'T20:00:00Z')} · <b class="pos">${smoney(days[0][1])}</b>`:'—'],['Worst day',days.length&&days[days.length-1][1]<0?`${fdate(days[days.length-1][0]+'T20:00:00Z')} · <b class="neg">${smoney(days[days.length-1][1])}</b>`:'—'],
  ['Pregame bets',part(b=>b.pre)],['Live bets',part(b=>!b.pre)],['Bets per day',span?(D.length/span).toFixed(1):'—']];
 return `<p class="pf-lh">By the numbers</p><dl class="pf-num">${R.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`}

// model pick or your own pick: a small switch on each bet; flipping it saves (and the bet file autosaves)
const pickBtn=b=>`<button type="button" class="pk${BT.isModel(b)?' on':''}" data-pk="${esc(b.id)}" aria-pressed="${BT.isModel(b)}" title="${BT.isModel(b)?'Counts toward the model stats. Click if you didn\'t go by the model.':'Your own pick: left out of the model stats. Click if you went by the model.'}">${BT.isModel(b)?'Model pick':'Own pick'}</button>`;
document.addEventListener('click',e=>{const k=e.target.closest('.pk[data-pk]');if(!k)return;const b=ALL.find(x=>x.id===k.dataset.pk);if(!b)return;
 b.mdl=!BT.isModel(b);b.mod=new Date().toISOString();saveAll(ALL);render();window.dispatchEvent(new CustomEvent('sa-bets'))});
// the game, as a link into the lab when the bet knows its ESPN game
const gameTxt=b=>BT.isParlay(b)?`Parlay · ${b.rule.legs.length} legs`:b.gid&&b.sp?`<button type="button" class="bt-go" data-game="${esc(b.id)}" title="Open this game in the lab">${esc(b.away)} @ ${esc(b.home)} <i aria-hidden="true">›</i></button>`:`${esc(b.away)} @ ${esc(b.home)}`;
document.addEventListener('click',e=>{const g=e.target.closest('.bt-go[data-game]');if(!g)return;const b=ALL.find(x=>x.id===g.dataset.game);if(!b)return;e.preventDefault();e.stopPropagation();g.classList.add('busy');g.textContent='Opening…';GL.openBet(b)});
// ---------- bets by day: pick a day, see every bet you made that day ----------
const dKey=v=>ptKey(v);
const DY={day:dKey(Date.now())};
const dShift=(k,n)=>ptShift(k,n);
function byDay(){const today=dKey(Date.now()),k=DY.day,L=ALL.filter(b=>BT.dayOf(b)===k).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
 if(document.activeElement!==$('dyDate'))$('dyDate').value=k;$('dyNext').disabled=k>=today;$('dyToday').hidden=k===today;
 const lab=new Date(k+'T20:00Z').toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});$('dyDay').textContent=(k===today?'Today, ':'')+lab;
 const S=BT.stats(L),done=S.wins+S.losses+S.pushes,st=L.reduce((t,b)=>t+(+b.stake||0),0);
 $('dySum').innerHTML=L.length?`<b>${L.length} ${PAPER?'pick':'bet'}${L.length===1?'':'s'}</b> · ${money(st)} staked${done?` · ${S.wins}–${S.losses}${S.pushes?'–'+S.pushes:''} · <b class="${cls(S.profit)}">${smoney(S.profit)}</b>${S.staked>0?` <span class="dy-pct ${cls(S.profit)}" title="Profit as a share of what was staked on the settled bets">(${S.profit>0?'+':S.profit<0?'−':''}${(Math.abs(S.profit)/S.staked*100).toFixed(1)}%)</span>`:''}`:''}${S.open?` · ${S.open} open`:''}${PAPER?(X=>`<br><span class="dy-bank">Bankroll: started <b>${X.start}</b>, ${X.word} <b>${X.end}</b> <b class="dy-pct ${X.cls}">(${X.pct})</b></span>`)(PB.dayLine(PB.day(k,ALL),k===today)):''}`:'';
 $('dyList').innerHTML=L.length?L.map(b=>{const q=BT.qtyOf(b),res=!b.res?'<span class="bt-r">Open</span>':b.res==='void'?'<span class="bt-r">Void</span>':`<span class="bt-r ${b.res}">${b.res==='win'?'Won':b.res==='loss'?'Lost':'Push'} ${smoney(+b.pnl||0)}</span>`;
  return `<div class="dy-r"><span class="dy-t">${esc(new Date(b.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}</span><div class="dy-m"><b>${esc(b.label)}${pickBtn(b)}</b><small>${esc(NAME[b.sp]||b.sp)} · ${gameTxt(b)}${b.state?` · ${esc(b.state.split(' · ').slice(1).join(' · '))}`:''}</small></div><div class="dy-k"><span>Price <b>${pct(b.cost)}</b></span><span>Stake <b>${money(+b.stake||0)}</b></span><span>Contracts <b>${+q.toFixed(2)}</b></span><span>Edge <b class="${cls(b.edge)}">${pts(b.edge)}</b></span></div><div class="dy-res">${res}${b.fin?`<small>${b.fin.how?esc(b.fin.how):`Final ${scoreTxt(b.fin.as,b.fin.hs)}`}</small>`:''}</div></div>`}).join('')
  :`<p class="pf-none">No bets on ${esc(lab)}.</p>`}
function dySet(k){DY.day=k;const[ky,km]=k.split('-').map(Number);if(V.mo&&(V.mo[0]!==ky||V.mo[1]!==km-1)){V.mo=[ky,km-1];render()}else{byDay();$('cal').querySelectorAll('.cd').forEach(c=>{const on=c.dataset.k===k;c.classList.toggle('sel',on);c.setAttribute('aria-pressed',on)})}}
$('cal').addEventListener('click',e=>{const c=e.target.closest('.cd[data-k]');if(c&&c.dataset.k<=dKey(Date.now()))dySet(c.dataset.k)});
$('cal').addEventListener('keydown',e=>{const c=e.target.closest('.cd[data-k]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(c.dataset.k<=dKey(Date.now()))dySet(c.dataset.k)}});
$('dyPrev').addEventListener('click',()=>dySet(dShift(DY.day,-1)));
$('dyNext').addEventListener('click',()=>{const n=dShift(DY.day,1);if(n<=dKey(Date.now()))dySet(n)});
$('dyToday').addEventListener('click',()=>dySet(dKey(Date.now())));
$('dyDate').addEventListener('change',()=>{const v=$('dyDate').value;if(/^\d{4}-\d{2}-\d{2}$/.test(v)){const t=dKey(Date.now());dySet(v>t?t:v)}});

// ---------- bet history ----------
const HCOLS=[['at','Date'],['sp','League'],['game','Game'],['label','Bet'],['cost','Paid'],['mp','Model'],['edge','Edge'],['power','Power'],['stake','Stake'],['res','Result'],['pnl','P&L']];
const PER=25;
function hlist(){const L=sel().filter(b=>V.hx==='all'?true:V.hx==='open'?!b.res:b.res===V.hx).filter(b=>!V.pk||(V.pk==='model')===BT.isModel(b)).filter(b=>!V.q||`${b.label} ${b.away} ${b.home} ${NAME[b.sp]||''}`.toLowerCase().includes(V.q));
 const{k,d}=V.hs,val=b=>k==='game'?`${b.away} ${b.home}`:k==='res'?(b.res||'open'):k==='at'?String(b.at):b[k];
 return L.sort((a,b)=>{const x=val(a),y=val(b);return(typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??'')))*d})}
function history_(){const L=hlist(),pages=Math.max(1,Math.ceil(L.length/PER));V.page=Math.min(V.page,pages-1);const P=L.slice(V.page*PER,V.page*PER+PER);
 document.querySelectorAll('#hiRes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.x===V.hx));
 document.querySelectorAll('#hiPk button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pk===V.pk));
 $('hiCap').textContent=`${L.length} ${V.pk==='model'?'model pick':V.pk==='own'?'own pick':'bet'}${L.length===1?'':'s'}${V.q?` matching “${V.q}”`:''}.`;
 const res=b=>!b.res?'<span class="bt-r">Open</span>':b.res==='void'?'<span class="bt-r">Void</span>':`<span class="bt-r ${b.res}">${b.res==='win'?'Won':b.res==='loss'?'Lost':'Push'}</span>`;
 $('hiT').innerHTML=`<thead><tr>${HCOLS.map(([c,t])=>`<th scope="col" data-k="${c}" class="${['cost','mp','edge','power','stake','pnl'].includes(c)?'num':''}${V.hs.k===c?' on':''}" aria-sort="${V.hs.k===c?(V.hs.d<0?'descending':'ascending'):'none'}"><button type="button">${t}${V.hs.k===c?(V.hs.d<0?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead><tbody>${P.length?P.map(b=>`<tr>
  <td class="nw c-at">${esc(fdate(b.at))}<small>${esc(new Date(b.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}</small></td><td class="c-sp">${esc(NAME[b.sp]||b.sp)}</td><td class="nw c-game"><span class="mob">${esc(NAME[b.sp]||b.sp)} · ${esc(fdate(b.at))} · </span>${gameTxt(b)}${b.state?`<small>${esc(b.state.split(' · ').slice(1).join(' · '))}</small>`:''}</td>
  <td class="c-label"><b>${esc(b.label)}</b>${pickBtn(b)}</td><td class="num c-cost"><span class="feep">${pct(b.cost)}</span><small>${toAm(b.cost)}</small></td><td class="num c-mp">${pct(b.mp)}</td><td class="num c-edge ${cls(b.edge)}">${pts(b.edge)}</td><td class="num c-power">${fin(b.power)?b.power.toFixed(1):'—'}</td><td class="num c-stake">${money(+b.stake||0)}</td><td class="c-res">${res(b)}${b.fin?`<small>${scoreTxt(b.fin.as,b.fin.hs)}</small>`:''}</td><td class="num c-pnl"><b class="${cls(b.pnl)}">${b.res?smoney(+b.pnl||0):'—'}</b></td>
  <td class="c-meta"><span>Paid <b class="feep">${pct(b.cost)}</b> ${toAm(b.cost)}</span><span>Model <b>${pct(b.mp)}</b></span><span>Edge <b>${pts(b.edge)}</b></span>${fin(b.power)?`<span>Power <b>${b.power.toFixed(1)}</b></span>`:''}<span>Stake <b>${money(+b.stake||0)}</b></span></td></tr>`).join(''):`<tr><td colspan="${HCOLS.length}" class="pf-none">No bets here.</td></tr>`}</tbody>`;
 $('hiPg').innerHTML=pages>1?`<button type="button" data-p="-1" ${V.page?'':'disabled'}>‹ Newer</button><span>Page ${V.page+1} of ${pages}</span><button type="button" data-p="1" ${V.page<pages-1?'':'disabled'}>Older ›</button>`:''}
$('hiT').addEventListener('click',e=>{const th=e.target.closest('th[data-k]');if(!th)return;const k=th.dataset.k;V.hs=V.hs.k===k?{k,d:-V.hs.d}:{k,d:['at','pnl','stake','edge','mp','power','cost'].includes(k)?-1:1};history_()});
$('hiPg').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){V.page+= +b.dataset.p;history_()}});
$('hiCsv').addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([BT.csv(hlist())],{type:'text/csv'}));a.download=`sports-algo-bets_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)});
// Import CSV: the file picker opens in your Logs folder; the bets are merged into your profile (same bet twice is kept once)
// and saved into the Logs files (bets-open.json, bets-settled.json) like any other change
async function impText(){const pick=window.showOpenFilePicker;
 if(pick&&!BT.FRAMED){let startIn='documents';try{const r=await PCHIP.remembered();if(r&&r.kind==='dir'&&r.h)startIn=r.h}catch(e){}
  try{const[h]=await pick({id:'sa-csv',startIn,types:[{description:'CSV',accept:{'text/csv':['.csv']}}]});const f=await h.getFile();return{name:f.name,text:await f.text()}}catch(e){if(e&&e.name==='AbortError')return null}}
 return new Promise(res=>{const inp=$('hiImpF');inp.value='';inp.onchange=async()=>{const f=inp.files&&inp.files[0];res(f?{name:f.name,text:await f.text()}:null)};inp.click()})}
function impMsg(t,bad){const m=$('hiImpMsg');m.hidden=!t;m.textContent=t||'';m.classList.toggle('bad',!!bad)}
$('hiImp').addEventListener('click',async()=>{if(PAPER){impMsg('Switch to your own bets to import a CSV.',true);return}
 const f=await impText();if(!f)return;let r;try{r=BT.fromCsv(f.text)}catch(e){impMsg(`Couldn't read ${f.name}: ${e.message}`,true);return}
 if(!r.bets.length){impMsg(`No bets found in ${f.name}${r.skipped?` (${r.skipped} row${r.skipped>1?'s':''} skipped: each needs bet, price and stake)`:''}.`,true);return}
 const have=new Set(ALL.map(b=>b.id)),fresh=r.bets.filter(b=>!have.has(b.id)).length;
 take({bets:r.bets,deleted:[]});render();window.dispatchEvent(new CustomEvent('sa-bets'));
 const saved=PCHIP.loggedIn&&PCHIP.loggedIn()?' Saved into your profile files.':'';
 impMsg(`${f.name}: ${fresh} new bet${fresh===1?'':'s'} added, ${r.bets.length-fresh} already in your profile${r.skipped?`, ${r.skipped} row${r.skipped>1?'s':''} skipped`:''}.${saved}`)});

// ---------- open bets: every unsettled bet, grouped by game, with the live score and whether it's winning right now ----------
const OPN={games:new Map(),busy:false,at:0,timer:null};
const openList=()=>ALL.filter(b=>!b.res&&(V.l==='all'||b.sp===V.l));
// the ESPN game behind each open bet (same lookup the lab uses: the game's Pacific day, then a day either side)
async function openFetch(){if(OPN.busy||typeof GL==='undefined')return;OPN.busy=true;
 try{const need=new Map();for(const b of ALL.filter(x=>!x.res&&x.gid&&x.sp)){const day=BT.dayOf(b);const k=b.sp+'|'+day;if(!need.has(k))need.set(k,{sp:b.sp,day,ids:new Set()});need.get(k).ids.add(String(b.gid))}
  await Promise.all([...need.values()].map(async n=>{const left=new Set(n.ids);
   for(const d of[n.day,GL.shiftDay(n.day,-1),GL.shiftDay(n.day,1)]){if(!left.size)break;try{const r=await GL.fetchDay(n.sp,d,null,true);for(const g of r.games||[])if(left.has(String(g.id))){OPN.games.set(n.sp+':'+g.id,g);left.delete(String(g.id))}}catch(e){}}}));
  OPN.at=Date.now()}finally{OPN.busy=false}
 if(V.tab==='open')openRender()}
const gKey=b=>b.sp+':'+b.gid;
function liveRes(b,g){if(!g||g.st==='pre'||!b.rule||g.mma)return null;const as=g.a&&g.a.score,hs=g.h&&g.h.score;if(as==null||hs==null)return null;
 const r=BT.outcome(b.rule,as,hs);if(!r)return null;
 // totals: an over that's already through can't lose
 return{r,locked:g.st==='post'||(b.rule.m==='tot'&&b.rule.p==='o'&&as+hs>b.rule.L)}}
function openStatus(g){if(!g)return{cls:'',txt:'Looking up the game…'};if(g.st==='in')return{cls:'live',txt:g.sd||'Live'};
 if(g.st==='post')return{cls:'done',txt:`${g.sd||'Final'} · settling`};
 const t=new Date(g.t);return{cls:'pre',txt:isNaN(t)?(g.sd||'Upcoming'):t.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+' · '+t.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}}
function openRender(){const L=openList();$('pfOpenN').textContent=L.length;
 if(!L.length){$('poSum').innerHTML='';$('poList').innerHTML=`<div class="pf-card po-none"><h2>No open ${PAPER?'picks':'bets'}</h2><p class="cap">${V.l==='all'?'Everything you logged has settled.':`No open ${esc(NAME[V.l]||V.l)} ${PAPER?'picks':'bets'}.`} ${PAPER?'Live Picks records new ones while games are on.':'Log one from the <a href="lab.html">lab</a>.'}</p></div>`;return}
 const win=b=>Math.max(0,BT.qtyOf(b)-(+b.stake||0));
 const risk=L.reduce((s,b)=>s+(+b.stake||0),0),pay=L.reduce((s,b)=>s+win(b),0),ev=L.reduce((s,b)=>s+(fin(b.mp)&&b.cost>0?(+b.stake||0)*(b.mp/b.cost-1):0),0);
 let up=0,down=0;const groups=new Map();
 for(const b of L){const k=BT.isParlay(b)?'parlay':b.gid&&b.sp?gKey(b):'other:'+b.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(b)}
 const G=[...groups.entries()].map(([k,bets])=>({k,bets,g:OPN.games.get(k)||null}));
 const rk=x=>x.k==='parlay'?3:!x.g?2:x.g.st==='in'?0:x.g.st==='pre'?1:2;
 G.sort((a,b)=>rk(a)-rk(b)||String(a.g?a.g.t:a.bets[0].gt||'').localeCompare(String(b.g?b.g.t:b.bets[0].gt||'')));
 const rows=G.map(({k,bets,g})=>{const b0=bets[0],st=k==='parlay'?{cls:'',txt:'Each leg settles with its game'}:openStatus(g);
  const sc=g&&g.st!=='pre'&&g.a&&g.a.score!=null?`<span class="po-sc">${esc(g.a.abbr||b0.away)} <b>${g.a.score}</b> – <b>${g.h.score}</b> ${esc(g.h.abbr||b0.home)}${scoreTot(g.a.score,g.h.score)}</span>`:'';
  const tot=bets.reduce((s,b)=>s+(+b.stake||0),0),tw=bets.reduce((s,b)=>s+win(b),0);
  const head=k==='parlay'?`<b class="po-g">Parlays</b>`:`<span class="po-lg">${esc(NAME[b0.sp]||b0.sp||'')}</span>${gameTxt(b0)}`;
  return `<article class="pf-card po-game ${st.cls}"><header class="po-h"><div class="po-ht">${head}<span class="po-st ${st.cls}">${st.cls==='live'?'<i class="po-dot" aria-hidden="true"></i>':''}${esc(st.txt)}</span></div>${sc}<span class="po-tot" title="${money(tot)} staked, pays ${money(tot+tw)} if it wins (${money(tw)} profit)">${money(tot)} <i aria-hidden="true">→</i> <b>${money(tot+tw)}</b></span></header>
   <ul class="po-bets">${bets.map(b=>{const lr=liveRes(b,g);if(lr){if(lr.r==='win')up++;else if(lr.r==='loss')down++}
    const legs=BT.isParlay(b)?`<span class="po-legs">${b.rule.legs.map(l=>`<span class="po-leg ${l.res||''}">${esc(l.label||'Leg')}${l.res?` · ${l.res==='win'?'won':l.res==='loss'?'lost':l.res}`:''}</span>`).join('')}</span>`:'';
    const now=lr?`<span class="po-now ${lr.r}" title="${lr.locked?'Already decided by the score':'If the game ended at this score'}">${lr.r==='win'?(lr.locked?'Cashing':'Winning'):lr.r==='loss'?'Losing':'Push'} now</span>`:'';
    return `<li class="po-b"><div class="po-bl"><b>${esc(b.label)}</b>${now}${legs}<small>Logged ${esc(fdate(b.at))} ${esc(new Date(b.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}${b.state?' · '+esc(b.state.split(' · ').slice(1).join(' · ')||b.state):''}${BT.isModel(b)?' · model pick':''}</small></div>
     <dl class="po-n"><div><dt>Paid</dt><dd>${pct(b.cost)} <small>${toAm(b.cost)}</small></dd></div><div><dt>Model</dt><dd>${pct(b.mp)}</dd></div><div><dt>Edge</dt><dd class="${cls(b.edge)}">${pts(b.edge)}</dd></div><div><dt>Stake</dt><dd>${money(+b.stake||0)}</dd></div><div><dt>To win</dt><dd class="pos">${money(win(b))}</dd></div></dl></li>`}).join('')}</ul></article>`}).join('');
 const live=G.filter(x=>x.g&&x.g.st==='in').length;
 $('poSum').innerHTML=[['Open',`${L.length}`,`${G.filter(x=>x.k!=='parlay').length} game${G.length===1?'':'s'}${live?` · <b class="po-lv">${live} live</b>`:''}`],['Staked → payout',`${money(risk)}<i class="po-ar" aria-hidden="true">→</i><span class="pos">${money(risk+pay)}</span>`,`paid back if every one hits (${money(pay)} profit)`],['Expected',smoney(ev),'by the model, at the prices paid',cls(ev)],['Right now',`${up}–${down}`,'winning – losing on the live score']]
  .map(([k,v,s,c])=>`<div class="pf-k"><span>${k}</span><strong class="${c||''}">${v}</strong><small>${s}</small></div>`).join('');
 $('poList').innerHTML=rows}
function setTab(v,push){V.tab=v==='open'?'open':'all';document.querySelectorAll('#pfTabs button').forEach(b=>{const on=b.dataset.v===V.tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
 const empty=!ALL.length;$('pfOpen').hidden=V.tab!=='open';$('pfBody').hidden=V.tab==='open'||empty;$('pfEmpty').hidden=V.tab==='open'||!empty;$('pfRange').hidden=V.tab==='open';
 if(push)history.replaceState(null,'',location.pathname+location.search+(V.tab==='open'?'#open':''));
 if(V.tab==='open'){openRender();if(Date.now()-OPN.at>20e3)openFetch()}else{render();requestAnimationFrame(draw)}}
$('pfTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b)setTab(b.dataset.v,true)});
$('pfTabs').addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;const v=V.tab==='open'?'all':'open';setTab(v,true);$(v==='open'?'tabOpen':'tabAll').focus()});
setInterval(()=>{if(!document.hidden&&V.tab==='open'&&openList().length)openFetch()},30e3);

// ---------- put it together ----------
function since(){const D=ALL.slice().sort((a,b)=>String(a.at).localeCompare(String(b.at)));if(!D.length)return PAPER?'No paper picks yet.':'No bets logged yet.';
 if(PAPER){const days=new Set(D.map(b=>BT.dayOf(b))).size;return `Paper picks since ${fdate(D[0].at,{month:'long',day:'numeric',year:'numeric'})} · ${D.length} over ${days} day${days>1?'s':''} · ¼ Kelly, $${PB.BANK} a day`}
 const lg=[...new Set(D.map(b=>NAME[b.sp]||b.sp))].join(', ');return `Betting since ${fdate(D[0].at,{month:'long',day:'numeric',year:'numeric'})} · ${D.length} bet${D.length>1?'s':''} · ${lg}`}
function draw(){if(V.tab==='open'||!$('pfBody').clientWidth)return;const L=sel();equity(L);calib(L)}
function render(){try{$('pfOpenN').textContent=openList().length}catch(e){}if(V.tab==='open'){document.querySelectorAll('#pfLg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===V.l));$('pfSince').textContent=since();openRender();return}try{byDay()}catch(e){}const L=sel();
 document.querySelectorAll('#pfRange button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===V.r));
 document.querySelectorAll('#pfLg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===V.l));
 $('pfSince').textContent=since();
 const empty=!ALL.length;$('pfEmpty').hidden=!empty;$('pfBody').hidden=empty;
 if(empty&&PAPER){$('pfEmpty').innerHTML=`<h2>No paper picks yet</h2><p>Open <a href="picks.html">Live Picks</a> while games are on. Every line it suggests is recorded here as a paper bet at that moment's price (¼ Kelly from $${PB.BANK} a day), and they settle from the final score.</p><p>Have a <b>${PB.FILE}</b> already? Use <b>Load file</b> above.</p>`;return}
 if(empty){$('pfEmpty').innerHTML=`<h2>No bets yet</h2><p>Open the <a href="lab.html">lab</a>, then press <b>Log this bet</b> on the Recommended Bet or <b>Log this line</b> in Rate a Line. Bets settle themselves from the final score, and everything adds up here.</p><p>Already have a <b>${BT.FILE}</b>? Use <b>Load file</b> above.</p>`;return}
 kpis(L);draw();if(V.byMo)months(L);else calendar(L);table(L);try{glance(L)}catch(e){console.warn('stats at a glance',e)}streaks(L);history_()}
let rz=0;new ResizeObserver(()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(draw)}).observe($('pfBody'));
document.querySelectorAll('#pfMode a').forEach(x=>{if((x.dataset.m==='paper')===PAPER)x.setAttribute('aria-current','page')});{const bk=$('pfBank').closest('.pf-bank');if(bk)bk.hidden=PAPER}document.body.classList.toggle('pf-paper',PAPER);
profileUI();srcUI();V.tab=location.hash==='#open'?'open':'all';setTab(V.tab);fileInit();if(ALL.some(b=>!b.res))setTimeout(openFetch,400);
setTimeout(()=>PAPER?PB.sweep().then(n=>{if(n)PB.autosave()}):BT.sweep(),1500);setInterval(()=>{if(document.hidden)return;if(PAPER)PB.sweep().then(n=>{if(n)PB.autosave()});else if(BT.openCount())BT.sweep()},120e3);
// log out: saves into your file if it's connected, then this browser forgets your bets and asks who's next
$('pfOut').addEventListener('click',()=>{$('pfOut').disabled=true;$('pfOut').textContent='Logging out…';PCHIP.logout()});
// the bottom card: who's logged in, from which file, and Log out
{const box=$('pfOutBox'),on=!BT.FRAMED&&PCHIP.loggedIn();box.hidden=!on;
 if(on){const n=(BT.profile().name||'').trim();$('pfOutName').textContent=n||'Logged in';PCHIP.avatar($('pfOutAv'),n);
  PCHIP.remembered().then(r=>{$('pfOutFile').textContent=r?(r.kind==='dir'?`Profile folder: ${r.h.name}`:'Passkey: '+PCHIP.fileLabel(r)):'Passkey: '+BT.FILE+' (not connected; download it to keep changes)'}).catch(()=>{})}}
}
