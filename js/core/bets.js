// Sports Algo: bet tracker. Keeps the bets you log (in this browser), settles them from the final
// score, and adds up how the model is really doing: record, profit, return, whether the market
// moved your way after you bet, and whether bets the model called 60% win about 60% of the time.
// Pure functions apart from load/save, so it can be tested in Node.
const BT=(()=>{
const KEY='sa-bets';
const load=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
const save=list=>{try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){}};
const PKEY='sa-profile';
// the site's owner is the default name until one is typed on the Profile page
const OWNER='Wesley Hon';
const profile=()=>{let v={};try{const x=JSON.parse(localStorage.getItem(PKEY)||'{}');if(x&&typeof x==='object')v=x}catch(e){}if(v.name==null||!String(v.name).trim())v.name=OWNER;return v};
const setProfile=patch=>{const v=Object.assign(profile(),patch);try{localStorage.setItem(PKEY,JSON.stringify(v))}catch(e){}return v};
const loadDel=()=>{try{const v=JSON.parse(localStorage.getItem(KEY+'-deleted')||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
const saveDel=d=>{try{localStorage.setItem(KEY+'-deleted',JSON.stringify(d.slice(-500)))}catch(e){}};
// A rule says what wins, from the side you bet: market ml/sp/tot, pick h/a (team) or o/u (total),
// L the line from that side (spread) or the total, ex what happens if it lands exactly on the line.
const other=p=>({h:'a',a:'h',o:'u',u:'o'})[p];
// from a priced side in the lab (model.js price(): key mlA/mlH/spA/spH/ov/un), the home line s and total t
function ruleFromSide(key,yes,s,t,yn){
 if(key==='mlH'||key==='mlA')return{m:'ml',p:key==='mlH'?'h':'a',ex:'push'};
 const ex=yn?(yes?'lose':'win'):'push';
 if(key==='spH')return{m:'sp',p:'h',L:s,ex};
 if(key==='spA')return{m:'sp',p:'a',L:-s,ex};
 if(key==='ov')return{m:'tot',p:'o',L:t,ex};
 if(key==='un')return{m:'tot',p:'u',L:t,ex};
 return null}
// from Rate a Line: market, the pick, its line (from the pick's side), and YES/NO in Yes/No mode
function ruleFromRate(mkt,pick,line,side,yn){const no=yn&&side==='no';
 if(mkt==='ml')return{m:'ml',p:no?other(pick):pick,ex:'push'};
 const ex=yn?(no?'win':'lose'):'push';
 if(mkt==='sp')return{m:'sp',p:no?other(pick):pick,L:no?-line:line,ex};
 return{m:'tot',p:no?other(pick):pick,L:line,ex}}
// win / loss / push from the final score
function outcome(r,as,hs){if(!r||!isFinite(as)||!isFinite(hs))return null;let v;
 if(r.m==='tot')v=(as+hs-r.L)*(r.p==='o'?1:-1);
 else{const m=r.p==='h'?hs-as:as-hs;v=r.m==='sp'?m+r.L:m}
 if(Math.abs(v)<1e-9)return r.m==='ml'?'push':r.ex==='push'?'push':r.ex==='win'?'win':'loss';
 return v>0?'win':'loss'}
// a win pays $1 per contract. With the number of contracts logged, profit is contracts − stake (exact, fees and
// rounding included); without it, the stake is assumed to buy stake ÷ price contracts
const qtyOf=b=>+b.qty>0?+b.qty:b.cost>0?(+b.stake||0)/b.cost:0;
const pnl=(res,stake,cost,qty)=>res==='win'?(+qty>0?qty-stake:stake*(1-cost)/cost):res==='loss'?-stake:0;
function settle(b,res,fin){b.mod=new Date().toISOString();b.res=res;b.fin=fin||null;b.setAt=new Date().toISOString();b.pnl=+pnl(res,+b.stake||0,b.cost,+b.qty).toFixed(2);return b}
function reopen(b){b.mod=new Date().toISOString();delete b.res;delete b.fin;delete b.setAt;delete b.pnl;return b}
// totals for a list of bets
function summary(list){const S={n:list.length,open:0,w:0,l:0,p:0,v:0,staked:0,profit:0,risk:0,edge:0,ne:0,mv:0,mvSum:0,mvN:0};
 for(const b of list){const st=+b.stake||0;
  if(isFinite(b.edge)){S.edge+=b.edge;S.ne++}
  if(b.mk&&isFinite(b.mk.p)&&isFinite(b.listed)){const d=b.mk.p-b.listed;S.mvSum+=d;S.mvN++;if(d>1e-9)S.mv++}
  if(!b.res){S.open++;S.risk+=st;continue}
  if(b.res==='void'){S.v++;continue}
  S[b.res==='win'?'w':b.res==='loss'?'l':'p']++;S.staked+=st;S.profit+=+b.pnl||0}
 S.roi=S.staked>0?S.profit/S.staked:NaN;S.avgEdge=S.ne?S.edge/S.ne:NaN;S.beat=S.mvN?S.mv/S.mvN:NaN;S.avgMove=S.mvN?S.mvSum/S.mvN:NaN;
 return S}
// model chance vs how often those bets actually won, in bands
const BANDS=[[0,.5,'Under 50%'],[.5,.6,'50–60%'],[.6,.7,'60–70%'],[.7,.8,'70–80%'],[.8,1.01,'80%+']];
function calibration(list){return BANDS.map(([lo,hi,name])=>{const g=list.filter(b=>(b.res==='win'||b.res==='loss')&&b.mp>=lo&&b.mp<hi);
 const n=g.length,won=g.filter(b=>b.res==='win').length;return{name,n,model:n?g.reduce((s,b)=>s+b.mp,0)/n:NaN,actual:n?won/n:NaN}}).filter(x=>x.n)}
function csv(list){const cols=['logged','league','away','home','bet','game_state','price','price_with_fee','model','no_vig','edge','power','stake','contracts','market_later','result','final','profit'];
 const q=v=>{const s=v==null?'':String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const f=v=>isFinite(v)?(+v).toFixed(4):'';
 return[cols.join(','),...list.map(b=>[b.at,b.sp,b.away,b.home,b.label,b.state,f(b.listed),f(b.cost),f(b.mp),f(b.fair),f(b.edge),isFinite(b.power)?b.power.toFixed(1):'',b.stake,Math.round(qtyOf(b)*100)/100,b.mk?f(b.mk.p):'',b.res||'open',b.fin?`${b.fin.as}-${b.fin.hs}`:'',b.pnl??''].map(q).join(','))].join('\n')}
// ---------- the bet file: sports-algo-bets.json (format described in docs/BETS_FORMAT.md) ----------
const FILE='sports-algo-bets.json',FORMAT='sports-algo-bets',VERSION=1;
const MK={ml:'moneyline',sp:'spread',tot:'total'},SD={h:'home',a:'away',o:'over',u:'under'},EX={push:'push',win:'win',lose:'lose'};
const inv=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[v,k]));const MKi=inv(MK),SDi=inv(SD);
const r4=v=>isFinite(v)&&v!==null?Math.round(v*1e4)/1e4:null,r2=v=>isFinite(v)&&v!==null?Math.round(v*100)/100:null;
const amer=p=>!(p>0&&p<1)?null:p>=.5?String(Math.round(-100*p/(1-p))):'+'+Math.round(100*(1-p)/p);
const rr=c=>c>0&&c<1?(1-c)/c:NaN; // reward to risk: profit per $1 staked if it wins
function toPublic(b){const r=b.rule||{};return{
 id:b.id,placed_at:b.at,updated_at:b.mod||b.setAt||b.at,league:b.sp,
 game:{espn_id:b.gid||null,start:b.gt||null,away:b.away,home:b.home},
 bet:b.label,market:MK[r.m]||null,side:SD[r.p]||null,line:r.m==='ml'?null:r4(r.L),on_exact_line:EX[r.ex]||'push',
 contract:b.ct||null,mode:b.mode==='yn'?'yes_no':'sportsbook',
 price:r4(b.listed),price_with_fee:r4(b.cost),american_with_fee:amer(b.cost),stake:r2(+b.stake||0),contracts:r4(qtyOf(b)),to_win:r2(qtyOf(b)-(+b.stake||0)),reward_to_risk:r4(rr(b.cost)),
 model:{prob:r4(b.mp),no_vig:r4(b.fair),edge:r4(b.edge),power:isFinite(b.power)&&b.power!==null?Math.round(b.power*10)/10:null},
 game_state:b.state||'',timing:b.pre?'pregame':'live',source:b.src==='rate'?'rate_a_line':'recommended',
 market_after:b.mk&&isFinite(b.mk.p)?{price:r4(b.mk.p),at:b.mk.at,when:b.mk.k==='start'?'last_before_start':'5_min_after'}:null,
 result:b.res?{outcome:b.res,final:b.fin?{away:b.fin.as,home:b.fin.hs}:null,settled_at:b.setAt||null,settled_by:b.auto?'auto':'manual',profit:r2(b.pnl||0)}:null,
 notes:b.notes||''}}
function fromPublic(p){if(!p||!p.id)return null;const g=p.game||{},m=p.model||{},R=p.result||null,ma=p.market_after||null;
 const b={id:String(p.id),at:p.placed_at,mod:p.updated_at||p.placed_at,sp:p.league,gid:g.espn_id||null,gt:g.start||null,away:g.away||'Away',home:g.home||'Home',label:p.bet||'',
  rule:{m:MKi[p.market],p:SDi[p.side],L:p.line==null?undefined:+p.line,ex:p.on_exact_line==='lose'?'lose':p.on_exact_line==='win'?'win':'push'},
  ct:p.contract||null,mode:p.mode==='yes_no'?'yn':'book',listed:+p.price,cost:+(p.price_with_fee??p.price),stake:+p.stake||0,qty:+p.contracts>0?+p.contracts:undefined,
  mp:m.prob==null?NaN:+m.prob,fair:m.no_vig??null,edge:m.edge==null?NaN:+m.edge,power:m.power??null,state:p.game_state||'',pre:p.timing==='pregame',src:p.source==='rate_a_line'?'rate':'rec',notes:p.notes||''};
 if(ma&&isFinite(ma.price))b.mk={p:+ma.price,at:ma.at,k:ma.when==='last_before_start'?'start':'5m'};
 if(R&&R.outcome){b.res=R.outcome;b.fin=R.final?{as:+R.final.away,hs:+R.final.home}:null;b.setAt=R.settled_at||null;b.auto=R.settled_by==='auto';b.pnl=isFinite(R.profit)?+R.profit:+pnl(R.outcome,b.stake,b.cost,b.qty).toFixed(2)}
 return b}
// everything worth knowing about a record of bets
function stats(list){const S=summary(list),done=list.filter(b=>b.res&&b.res!=='void'),wl=done.filter(b=>b.res!=='push');
 let gw=0,gl=0,exp=0,sc=0,ss=0,rrs=0,nr=0;
 for(const b of done){const st=+b.stake||0,pr=+b.pnl||0;if(pr>0)gw+=pr;else gl-=pr;
  if(b.res!=='push'&&isFinite(b.mp)&&b.cost>0){exp+=st*(b.mp/b.cost-1);ss+=st;sc+=st/b.cost}
  if(isFinite(rr(b.cost))){rrs+=rr(b.cost);nr++}}
 // biggest drop from a high point in running profit, in the order bets settled
 let run=0,peak=0,dd=0;for(const b of done.slice().sort((x,y)=>String(x.setAt||x.at).localeCompare(String(y.setAt||y.at)))){run+=+b.pnl||0;peak=Math.max(peak,run);dd=Math.max(dd,peak-run)}
 return{bets:S.n,open:S.open,settled:done.length+S.v,wins:S.w,losses:S.l,pushes:S.p,voids:S.v,
  win_rate:wl.length?S.w/wl.length:NaN,break_even_win_rate:sc>0?ss/sc:NaN,
  staked:S.staked,profit:S.profit,roi:S.roi,avg_reward_to_risk:nr?rrs/nr:NaN,profit_factor:gl>0?gw/gl:gw>0?Infinity:NaN,
  expected_profit:ss>0?exp:NaN,max_drawdown:dd,at_risk:S.risk,avg_edge:S.avgEdge,beat_market_rate:S.beat,avg_market_move:S.avgMove}}
function toFile(list,deleted=[],owner=profile()){const st=stats(list),clean=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?(isFinite(v)?r4(v):null):v]));
 return{format:FORMAT,version:VERSION,spec:'docs/BETS_FORMAT.md in github.com/honwesley/SportsbettingAlgo',generator:'Sports Algo',updated_at:new Date().toISOString(),owner:owner&&owner.name?{name:String(owner.name).slice(0,60)}:null,currency:'USD',
  prices:'implied probability from 0 to 1 (a 46¢ contract is 0.46)',summary:clean(st),bets:list.map(toPublic),deleted:deleted.slice(-500)}}
function fromFile(o){if(typeof o==='string')o=JSON.parse(o);if(!o||o.format!==FORMAT||!Array.isArray(o.bets))throw new Error('Not a Sports Algo bet file');
 if(+o.version>VERSION)throw new Error('This bet file is from a newer version of Sports Algo');
 return{bets:o.bets.map(fromPublic).filter(Boolean),deleted:Array.isArray(o.deleted)?o.deleted.filter(d=>d&&d.id):[],owner:o.owner&&o.owner.name?{name:String(o.owner.name)}:null}}
// combine two copies (this browser and the file): newest edit of each bet wins, removed bets stay removed
function merge(a,da,b,db){const del=new Map();for(const d of[...(da||[]),...(db||[])]){const t=del.get(d.id);if(!t||String(d.deleted_at)>String(t))del.set(d.id,d.deleted_at)}
 const by=new Map();for(const x of[...a,...b]){const y=by.get(x.id);if(!y||String(x.mod||x.at)>String(y.mod||y.at))by.set(x.id,x)}
 const bets=[...by.values()].filter(x=>{const t=del.get(x.id);return!t||String(x.mod||x.at)>String(t)}).sort((x,y)=>String(y.at).localeCompare(String(x.at)));
 return{bets,deleted:[...del].map(([id,deleted_at])=>({id,deleted_at}))}}
// ---------- settling: once ESPN calls a game final, every open bet on it is settled (any page can do this) ----------
const ESPN_PATH={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl',cbb:'basketball/mens-college-basketball',cfb:'football/college-football'};
const tell=d=>{try{window.dispatchEvent(new CustomEvent('sa-bets',{detail:d}))}catch(e){}};
// settle the open bets on one finished game; returns how many were settled
function settleGame(sp,gid,as,hs){if(!gid||!isFinite(as)||!isFinite(hs))return 0;const L=load();let n=0;
 for(const b of L)if(!b.res&&String(b.gid)===String(gid)&&b.sp===sp){const r=outcome(b.rule,+as,+hs);if(r){settle(b,r,{as:+as,hs:+hs});b.auto=true;n++}}
 if(n){save(L);tell({settled:n,sp,gid})}return n}
// the final score from ESPN's game summary, or null while the game isn't over
function finalFrom(j){const c=j&&j.header&&j.header.competitions&&j.header.competitions[0];if(!c)return null;const t=(c.status&&c.status.type)||{};
 if(!(t.completed||t.state==='post')||/postpon|cancel|suspend/i.test(String(t.name||t.description||'')))return null;
 const side=k=>(c.competitors||[]).find(x=>x.homeAway===k)||{},as=parseFloat(side('away').score),hs=parseFloat(side('home').score);return isFinite(as)&&isFinite(hs)?{as,hs}:null}
// check every game that still has open bets; settle the ones that have finished
let sweeping=false;
async function sweep(){if(sweeping||typeof fetch!=='function')return 0;sweeping=true;let n=0;
 try{const open=load().filter(b=>!b.res&&b.gid&&ESPN_PATH[b.sp]&&Date.now()>Date.parse(b.gt||b.at)-36e5);
  const games=[...new Map(open.map(b=>[b.sp+'|'+b.gid,b])).values()].slice(0,12);
  for(const g of games){try{const r=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${ESPN_PATH[g.sp]}/summary?event=${encodeURIComponent(g.gid)}`,{cache:'no-store'});if(!r.ok)continue;
   const f=finalFrom(await r.json());if(f)n+=settleGame(g.sp,g.gid,f.as,f.hs)}catch(e){}}}
 finally{sweeping=false}return n}
const openCount=()=>load().filter(b=>!b.res&&b.gid).length;
// where the page is running. Inside a preview (a Claude artifact, any iframe) the browser blocks folders, file
// pickers and downloads, and storage is separate from the real site's, so the bet file only works on the site itself.
const SITE='https://honwesley.github.io/SportsbettingAlgo/';
const FRAMED=(()=>{if(typeof window==='undefined')return false;try{return window.top!==window.self}catch(e){return true}})();
const canFolder=typeof window!=='undefined'&&typeof window.showDirectoryPicker==='function'&&!FRAMED;
const browserName=(()=>{const u=typeof navigator!=='undefined'?navigator.userAgent:'';return /Edg\//.test(u)?'Edge':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'This browser'})();
return{SITE,FRAMED,canFolder,browserName,qtyOf,settleGame,finalFrom,sweep,openCount,PKEY,profile,setProfile,loadDel,saveDel,FILE,FORMAT,VERSION,toPublic,fromPublic,stats,toFile,fromFile,merge,rr,KEY,load,save,ruleFromSide,ruleFromRate,outcome,pnl,settle,reopen,summary,calibration,csv,BANDS}})();
if(typeof module!=='undefined')module.exports={BT};
