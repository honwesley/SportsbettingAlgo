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
const NAME_MAX=25; // profile name limit everywhere (Wesley 2026-12-15)
const cleanName=n=>String(n==null?'':n).trim().slice(0,NAME_MAX);
const profile=()=>{let v={};try{const x=JSON.parse(localStorage.getItem(PKEY)||'{}');if(x&&typeof x==='object')v=x}catch(e){}v.name=cleanName(v.name)||OWNER;if(v.premiumName)v.premiumName=cleanName(v.premiumName);return v};
const setProfile=patch=>{patch=Object.assign({},patch);if('name'in patch)patch.name=cleanName(patch.name);if('premiumName'in patch)patch.premiumName=cleanName(patch.premiumName);const v=Object.assign(profile(),patch);try{localStorage.setItem(PKEY,JSON.stringify(v))}catch(e){}return v};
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
 // MMA: the fight goes the distance (y) or ends inside it (n)
 if(key==='dsY')return{m:'dist',p:'y',ex:'lose'};
 if(key==='dsN')return{m:'dist',p:'n',ex:'lose'};
 return null}
// from Rate a Line: market, the pick, its line (from the pick's side), and YES/NO in Yes/No mode
// a range (mkt 'rng') wins when the total lands strictly between lo and hi; NO in Yes/No mode wins outside it
function ruleFromRate(mkt,pick,line,side,yn,lo,hi){const no=yn&&side==='no';
 if(mkt==='rng')return{m:'rng',p:no?'out':'in',lo,hi,ex:'lose'};
 if(mkt==='dist')return{m:'dist',p:(pick==='n')!==no?'n':'y',ex:'lose'};
 // MMA fight bets: method of victory (how ko/sub/dec/fin) and round betting (r; pick 'x' = either fighter); not = the NO side
 if(mkt==='mov'||mkt==='rnd')return Object.assign({m:mkt,p:pick,ex:'lose'},mkt==='mov'?{how:lo}:{r:+lo},no?{not:true}:{});
 if(mkt==='ml')return{m:'ml',p:no?other(pick):pick,ex:'push'};
 const ex=yn?(no?'win':'lose'):'push';
 if(mkt==='sp')return{m:'sp',p:no?other(pick):pick,L:no?-line:line,ex};
 return{m:'tot',p:no?other(pick):pick,L:line,ex}}
// win / loss / push from the final score. For a fight, as/hs are 1 for the winner (0 and 0 for a draw or no contest)
// and x says how it ended: {end: rounds elapsed when it ended (2.37 = 1:51 into round 3), dec: went to the judges, nc}
function outcome(r,as,hs,x){if(!r||!['ml','sp','tot','rng','dist','mov','rnd'].includes(r.m)||!isFinite(as)||!isFinite(hs))return null;let v; // Other bets and parlays aren't settled from one score
 if(x&&x.nc)return 'push'; // a no contest voids every bet on the fight
 if(r.m==='dist'){if(!x||typeof x.dec!=='boolean')return null;return(r.p==='n')!==x.dec?'win':'loss'}
 // method of victory and round betting: the right fighter (or either, 'x'), the right way, the right round. A draw loses them
 if(r.m==='mov'||r.m==='rnd'){if(!x||typeof x.dec!=='boolean')return null;const w=hs>as?'h':as>hs?'a':'',who=!!w&&(r.p==='x'||r.p===w);let hit;
  if(r.m==='rnd'){if(!x.dec&&!isFinite(x.end))return null;hit=who&&!x.dec&&Math.max(1,Math.ceil(x.end-1e-9))===+r.r}
  else if(r.how==='dec')hit=who&&x.dec;
  else if(r.how==='fin')hit=who&&!x.dec;
  else{if(who&&!x.dec&&!/KO|Submission|DQ/i.test(x.method||''))return null; // a finish ESPN didn't name: settle it by hand
   hit=who&&!x.dec&&(r.how==='ko'?x.method==='KO/TKO':x.method==='Submission')}
  return hit!==!!r.not?'win':'loss'}
 if(r.m==='tot'&&x&&isFinite(x.end)){v=(x.end-r.L)*(r.p==='o'?1:-1);return Math.abs(v)<1e-9?(r.ex==='push'?'push':r.ex==='win'?'win':'loss'):v>0?'win':'loss'}
 if(r.m==='rng'){const t=as+hs,inside=t>r.lo&&t<r.hi;return(r.p==='out')!==inside?'win':'loss'}
 if(r.m==='tot')v=(as+hs-r.L)*(r.p==='o'?1:-1);
 else{const m=r.p==='h'?hs-as:as-hs;v=r.m==='sp'?m+r.L:m}
 if(Math.abs(v)<1e-9)return r.m==='ml'?'push':r.ex==='push'?'push':r.ex==='win'?'win':'loss';
 return v>0?'win':'loss'}
// a win pays $1 per contract. With the number of contracts logged, profit is contracts − stake (exact, fees and
// rounding included); without it, the stake is assumed to buy stake ÷ price contracts
const qtyOf=b=>+b.qty>0?+b.qty:b.cost>0?(+b.stake||0)/b.cost:0;
const pnl=(res,stake,cost,qty)=>res==='win'?(+qty>0?qty-stake:stake*(1-cost)/cost):res==='loss'?-stake:0;
function settle(b,res,fin){if(fin&&fin.x){fin=Object.assign({as:fin.as,hs:fin.hs},fin.x)}b.mod=new Date().toISOString();b.res=res;b.fin=fin||null;b.setAt=new Date().toISOString();b.pnl=+pnl(res,+b.stake||0,b.cost,+b.qty).toFixed(2);return b}
function reopen(b){b.mod=new Date().toISOString();delete b.res;delete b.fin;delete b.setAt;delete b.pnl;return b}
// a model pick: you went by the model when you logged it. Your own picks count for money (P&L, record, ROI)
// but are left out of everything that grades the model (edge, Power, model expected, Model vs Results).
const isModel=b=>b.mdl!==false;
// the day a bet belongs to: the day its game was played (Pacific), so a bet logged after midnight on a late game
// still counts for that game's day. Parlays and bets without a game use the time they were placed.
const dayOf=b=>{const t=b&&(b.gt||b.at);if(!t)return'';return typeof ptKey==='function'?ptKey(t):String(t).slice(0,10)};
// totals for a list of bets
function summary(list){const S={n:list.length,open:0,w:0,l:0,p:0,v:0,staked:0,profit:0,risk:0,edge:0,ne:0,mv:0,mvSum:0,mvN:0,cl:0,clN:0,clPts:0,clPtsN:0,clPp:0,clPpN:0};
 for(const b of list){const st=+b.stake||0;
  if(isModel(b)&&isFinite(b.edge)){S.edge+=b.edge;S.ne++}
  if(b.mk&&isFinite(b.mk.p)&&isFinite(b.listed)){const d=b.mk.p-b.listed;S.mvSum+=d;S.mvN++;if(d>1e-9)S.mv++}
  if(b.cl&&!b.drop){const c=clv(b);if(c&&c.beat!=null){S.clN++;if(c.beat)S.cl++}if(c&&c.pts!=null){S.clPts+=c.pts;S.clPtsN++}if(c&&isFinite(c.pp)){S.clPp+=c.pp;S.clPpN++}}
  if(!b.res){S.open++;S.risk+=st;continue}
  if(b.res==='void'){S.v++;continue}
  S[b.res==='win'?'w':b.res==='loss'?'l':'p']++;S.staked+=st;S.profit+=+b.pnl||0}
 S.roi=S.staked>0?S.profit/S.staked:NaN;S.avgEdge=S.ne?S.edge/S.ne:NaN;S.beat=S.mvN?S.mv/S.mvN:NaN;S.beatClose=S.clN?S.cl/S.clN:NaN;S.avgClvPts=S.clPtsN?S.clPts/S.clPtsN:NaN;S.avgClvPp=S.clPpN?S.clPp/S.clPpN:NaN;S.avgMove=S.mvN?S.mvSum/S.mvN:NaN;
 return S}
// model chance vs how often those bets actually won, in bands
const BANDS=[[0,.5,'Under 50%'],[.5,.6,'50–60%'],[.6,.7,'60–70%'],[.7,.8,'70–80%'],[.8,1.01,'80%+']];
function calibration(list){return BANDS.map(([lo,hi,name])=>{const g=list.filter(b=>isModel(b)&&(b.res==='win'||b.res==='loss')&&b.mp>=lo&&b.mp<hi);
 const n=g.length,won=g.filter(b=>b.res==='win').length;return{name,n,model:n?g.reduce((s,b)=>s+b.mp,0)/n:NaN,actual:n?won/n:NaN}}).filter(x=>x.n)}
// the CSV has a column per field for spreadsheets, plus id and data (the bet itself, as in the bet file) so it imports back exactly
function csv(list){const cols=['logged','league','away','home','bet','game_state','price','price_with_fee','model','no_vig','edge','power','model_pick','stake','contracts','market_later','result','final','profit','id','data'];
 const q=v=>{const s=v==null?'':String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const f=v=>isFinite(v)?(+v).toFixed(4):'';
 return[cols.join(','),...list.map(b=>[b.at,b.sp,b.away,b.home,b.label,b.state,f(b.listed),f(b.cost),f(b.mp),f(b.fair),f(b.edge),isFinite(b.power)?b.power.toFixed(1):'',isModel(b)?'yes':'no',b.stake,Math.round(qtyOf(b)*100)/100,b.mk?f(b.mk.p):'',b.res||'open',b.fin?`${b.fin.as}-${b.fin.hs}`:'',b.pnl??'',b.id||'',JSON.stringify(toPublic(b))].map(q).join(','))].join('\n')}
// reading a CSV back: rows → bets. A row with the data column comes back exactly; any other row (a spreadsheet of
// your own) needs at least league, bet, price (0-1 or American odds like -110/+150) and stake. Returns {bets, skipped}.
function parseCsv(t){const rows=[];let row=[],f='',q=false;t=String(t||'').replace(/^﻿/,'');
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);f='';if(row.length>1||row[0]!=='')rows.push(row);row=[]}else f+=c}
 if(f!==''||row.length){row.push(f);rows.push(row)}return rows}
const priceOf=v=>{const s=String(v??'').trim();if(!s)return NaN;const n=+s.replace(/^\+/,'');if(!isFinite(n))return NaN;if(n>0&&n<1)return n;if(/^[+-]?\d{3,}$/.test(s)||Math.abs(n)>=100)return n<0?-n/(100-n):100/(100+n);return NaN};
function fromCsv(t){const R=parseCsv(t);if(!R.length)return{bets:[],skipped:0,rows:0};const H=R[0].map(h=>h.trim().toLowerCase()),col=k=>H.indexOf(k);const out=[];let skipped=0;
 for(const r of R.slice(1)){const g=k=>{const i=col(k);return i<0?'':String(r[i]??'').trim()};let b=null;
  const d=g('data');if(d){try{b=fromPublic(JSON.parse(d))}catch(e){b=null}}
  if(!b){const label=g('bet'),cost=priceOf(g('price_with_fee')||g('price')),stake=+g('stake').replace(/[$,]/g,'');
   if(label&&cost>0&&cost<1&&stake>0){const when0=g('logged')||g('date'),when=/^\d{4}-\d{2}-\d{2}$/.test(when0)?when0+'T12:00:00':when0,okd=when&&!isNaN(Date.parse(when)),at=okd?new Date(when).toISOString():new Date().toISOString(),res=(g('result')||'').toLowerCase();
    const key=[okd?at:'',g('league'),g('away'),g('home'),label,stake,cost].join('|');let h=2166136261;for(const ch of key){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}
    b={id:g('id')||'csv-'+h.toString(36),at,sp:g('league').toLowerCase(),away:g('away'),home:g('home'),label,listed:priceOf(g('price'))||cost,cost,stake,mdl:false,src:'csv'};
    if(['win','loss','push','void'].includes(res)){b.res=res;const pl=+g('profit');b.pnl=isFinite(pl)&&g('profit')!==''?pl:pnl(res,stake,cost,0);b.setAt=at}}}
  if(b&&b.id)out.push(b);else skipped++}
 return{bets:out,skipped,rows:R.length-1}}
// ---------- the bet file: sports-algo-bets.json (format described in documentation/BETS_FORMAT.md) ----------
const FILE='sports-algo-bets.json',FORMAT='sports-algo-bets',VERSION=1;
const MK={ml:'moneyline',sp:'spread',tot:'total',rng:'total_range',dist:'distance',mov:'method_of_victory',rnd:'round',other:'other',parlay:'parlay',prop:'player_stat'},SD={h:'home',a:'away',o:'over',u:'under',in:'inside',out:'outside',y:'goes_distance',n:'inside_distance',x:'either'},EX={push:'push',win:'win',lose:'lose'};
const inv=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[v,k]));const MKi=inv(MK),SDi=inv(SD);
const r4=v=>isFinite(v)&&v!==null?Math.round(v*1e4)/1e4:null,r2=v=>isFinite(v)&&v!==null?Math.round(v*100)/100:null;
const amer=p=>!(p>0&&p<1)?null:p>=.5?String(Math.round(-100*p/(1-p))):'+'+Math.round(100*(1-p)/p);
const rr=c=>c>0&&c<1?(1-c)/c:NaN; // reward to risk: profit per $1 staked if it wins
const HOW={ko:'ko_tko',sub:'submission',dec:'decision',fin:'inside_distance'},HOWi=inv(HOW);
const fightOf=r=>Object.assign({},r.m==='mov'?{method:HOW[r.how]||null}:{round:+r.r||null},r.not?{no:true}:{});
const ruleOfFight=(m,side,f)=>Object.assign({m,p:SDi[side]||'h',ex:'lose'},m==='mov'?{how:HOWi[f&&f.method]||'fin'}:{r:+(f&&f.round)||1},f&&f.no?{not:true}:{});
function toPublic(b){const r=b.rule||{};return{
 id:b.id,placed_at:b.at,updated_at:b.mod||b.setAt||b.at,league:b.sp,
 game:{espn_id:b.gid||null,start:b.gt||null,away:b.away,home:b.home},
 bet:b.label,market:MK[r.m]||null,side:SD[r.p]||null,line:r.m==='ml'||r.m==='rng'||r.m==='dist'?null:r4(r.L),range:r.m==='rng'?{low:r4(r.lo),high:r4(r.hi)}:undefined,on_exact_line:EX[r.ex]||'push',
 contract:b.ct||null,mode:b.mode==='yn'?'yes_no':'sportsbook',
 price:r4(b.listed),price_with_fee:r4(b.cost),american_with_fee:amer(b.cost),stake:r2(+b.stake||0),contracts:r4(qtyOf(b)),to_win:r2(qtyOf(b)-(+b.stake||0)),reward_to_risk:r4(rr(b.cost)),
 model_pick:isModel(b),model:{prob:r4(b.mp),no_vig:r4(b.fair),edge:r4(b.edge),power:isFinite(b.power)&&b.power!==null?Math.round(b.power*10)/10:null},
 game_state:b.state||'',timing:b.pre?'pregame':'live',source:b.src==='rate'?'rate_a_line':b.src==='other'?'other':b.src==='parlay'?'parlay':b.src==='import'?'imported':'recommended',
 market_after:b.mk&&isFinite(b.mk.p)?{price:r4(b.mk.p),at:b.mk.at,when:b.mk.k==='start'?'last_before_start':'5_min_after'}:null,
 closing_line:b.cl?{line:b.cl.L==null?null:r4(b.cl.L),price:r4(b.cl.p),no_vig:r4(b.cl.f),at:b.cl.at||null,source:b.cl.src||null}:undefined,
 result:b.res?{outcome:b.res,final:b.fin?Object.assign({away:b.fin.as,home:b.fin.hs},b.fin.how?{ended:b.fin.how,rounds:r4(b.fin.end),decision:!!b.fin.dec}:{}):null,settled_at:b.setAt||null,settled_by:b.auto?'auto':'manual',profit:r2(b.pnl||0)}:null,
 fight:r.m==='mov'||r.m==='rnd'?fightOf(r):undefined,
 player:r.m==='prop'?{espn_id:r.pid||null,name:r.pname||'',stat:r.stat||'',line:r4(r.L),side:r.p==='u'?'under':'over'}:undefined,
 legs:isParlay(b)?b.rule.legs.map(l=>({bet:l.label,league:l.sp||null,game:{espn_id:l.gid||null,start:l.gt||null,away:l.away||'',home:l.home||''},market:MK[l.rule&&l.rule.m]||'other',side:SD[l.rule&&l.rule.p]||null,line:l.rule&&l.rule.m!=='ml'&&l.rule.L!=null?r4(l.rule.L):null,on_exact_line:EX[l.rule&&l.rule.ex]||'push',fight:l.rule&&(l.rule.m==='mov'||l.rule.m==='rnd')?fightOf(l.rule):undefined,player:l.rule&&l.rule.m==='prop'?{espn_id:l.rule.pid||null,name:l.rule.pname||'',stat:l.rule.stat||'',line:r4(l.rule.L),side:l.rule.p==='u'?'under':'over'}:undefined,result:l.res||null,final:l.fin?{away:l.fin.as,home:l.fin.hs}:null})):undefined,
 notes:b.notes||'',removed:b.drop||undefined,revision:b.rev||undefined}}
function fromPublic(p){if(!p||!p.id)return null;const g=p.game||{},m=p.model||{},R=p.result||null,ma=p.market_after||null;
 const b={id:String(p.id),at:p.placed_at,mod:p.updated_at||p.placed_at,sp:p.league,gid:g.espn_id||null,gt:g.start||null,away:g.away||'Away',home:g.home||'Home',label:p.bet||'',
  rule:{m:MKi[p.market],p:SDi[p.side],L:p.line==null?undefined:+p.line,ex:p.on_exact_line==='lose'?'lose':p.on_exact_line==='win'?'win':'push'},
  ct:p.contract||null,mode:p.mode==='yes_no'?'yn':'book',listed:+p.price,cost:+(p.price_with_fee??p.price),stake:+p.stake||0,qty:+p.contracts>0?+p.contracts:undefined,mdl:p.model_pick===false?false:true,
  mp:m.prob==null?NaN:+m.prob,fair:m.no_vig??null,edge:m.edge==null?NaN:+m.edge,power:m.power??null,state:p.game_state||'',pre:p.timing==='pregame',src:p.source==='rate_a_line'?'rate':p.source==='other'?'other':p.source==='parlay'?'parlay':p.source==='imported'?'import':'rec',notes:p.notes||''};
 if(p.market==='distance')b.rule={m:'dist',p:p.side==='inside_distance'?'n':'y',ex:'lose'};
 if(p.market==='method_of_victory'||p.market==='round')b.rule=ruleOfFight(MKi[p.market],p.side,p.fight);
 if(p.market==='total_range'&&p.range)b.rule={m:'rng',p:p.side==='outside'?'out':'in',lo:+p.range.low,hi:+p.range.high,ex:'lose'};
 if(p.player)b.rule={m:'prop',pid:p.player.espn_id||null,pname:p.player.name||'',stat:p.player.stat||'',L:+p.player.line,p:p.player.side==='under'?'u':'o'};
 if(b.rule.m==='parlay')b.rule.legs=(Array.isArray(p.legs)?p.legs:[]).map(l=>{const g=l.game||{},x={label:l.bet||'',sp:l.league||null,gid:g.espn_id||null,gt:g.start||null,away:g.away||'',home:g.home||'',
  rule:(l.market==='method_of_victory'||l.market==='round')?ruleOfFight(MKi[l.market],l.side,l.fight):l.player?{m:'prop',pid:l.player.espn_id||null,pname:l.player.name||'',stat:l.player.stat||'',L:+l.player.line,p:l.player.side==='under'?'u':'o'}:{m:MKi[l.market]||'other',p:SDi[l.side],L:l.line==null?undefined:+l.line,ex:l.on_exact_line==='lose'?'lose':l.on_exact_line==='win'?'win':'push'}};if(l.result)x.res=l.result;if(l.final)x.fin={as:+l.final.away,hs:+l.final.home};return x});
 if(p.removed){b.drop=String(p.removed);b.res='void'}if(p.revision)b.rev=+p.revision;
 if(ma&&isFinite(ma.price))b.mk={p:+ma.price,at:ma.at,k:ma.when==='last_before_start'?'start':'5m'};
 const cl=p.closing_line;if(cl&&typeof cl==='object')b.cl={L:cl.line==null?null:+cl.line,p:cl.price==null?NaN:+cl.price,f:cl.no_vig==null?NaN:+cl.no_vig,at:cl.at||null,src:cl.source||null};
 if(R&&R.outcome){b.res=R.outcome;b.fin=R.final?Object.assign({as:+R.final.away,hs:+R.final.home},R.final.ended?{how:R.final.ended,end:+R.final.rounds,dec:!!R.final.decision}:{}):null;b.setAt=R.settled_at||null;b.auto=R.settled_by==='auto';b.pnl=isFinite(R.profit)?+R.profit:+pnl(R.outcome,b.stake,b.cost,b.qty).toFixed(2)}
 return b}
// everything worth knowing about a record of bets
function stats(list){const S=summary(list),done=list.filter(b=>b.res&&b.res!=='void'),wl=done.filter(b=>b.res!=='push');
 let gw=0,gl=0,exp=0,sc=0,ss=0,rrs=0,nr=0;
 for(const b of done){const st=+b.stake||0,pr=+b.pnl||0;if(pr>0)gw+=pr;else gl-=pr;
  if(b.res!=='push'&&b.cost>0){ss+=st;sc+=st/b.cost;if(isModel(b)&&isFinite(b.mp))exp+=st*(b.mp/b.cost-1)}
  if(isFinite(rr(b.cost))){rrs+=rr(b.cost);nr++}}
 // biggest drop from a high point in running profit, in the order bets settled
 let run=0,peak=0,dd=0;for(const b of done.slice().sort((x,y)=>String(x.setAt||x.at).localeCompare(String(y.setAt||y.at)))){run+=+b.pnl||0;peak=Math.max(peak,run);dd=Math.max(dd,peak-run)}
 return{bets:S.n,model_picks:list.filter(isModel).length,open:S.open,settled:done.length+S.v,wins:S.w,losses:S.l,pushes:S.p,voids:S.v,
  win_rate:wl.length?S.w/wl.length:NaN,break_even_win_rate:sc>0?ss/sc:NaN,
  staked:S.staked,profit:S.profit,roi:S.roi,avg_reward_to_risk:nr?rrs/nr:NaN,profit_factor:gl>0?gw/gl:gw>0?Infinity:NaN,
  expected_profit:ss>0?exp:NaN,max_drawdown:dd,at_risk:S.risk,avg_edge:S.avgEdge,beat_market_rate:S.beat,avg_market_move:S.avgMove,beat_close_rate:S.beatClose,beat_close_n:S.clN,avg_clv_points:S.avgClvPts,avg_clv_price:S.avgClvPp}}
// the password: a random salt and the SHA-256 of salt:password, kept in the owner block (not the password itself)
const passOk=p=>!!(p&&p.salt&&p.sha256);
// premium auto-unlock hash carried by the bet file (hash only, never a plain code)
const premHash=h=>/^[0-9a-f]{64}$/i.test(String(h||'').trim())?String(h).trim().toLowerCase():null;
const premOf=o=>{const h=o&&premHash(o.premiumCodeHash||(o.owner&&o.owner.premiumCodeHash));return h?{premiumCodeHash:h,premiumName:cleanName(o.premiumName||(o.owner&&o.owner.premiumName)||(o.owner&&o.owner.name)||'')||undefined}:{}};
// everything else that's yours (My Teams, follows, settings and theme, views), kept in the file under "user"
const USER_KEYS=['lll','sa-myteams','sa-follow','sa-follow-auto','sa-cal','sa-eq-by','sa-picks-view','sa-cfp-picks'];
function userPrefs(){if(typeof localStorage==='undefined')return null;const u={};
 for(const k of USER_KEYS){let v=null;try{v=localStorage.getItem(k)}catch(e){}if(v==null)continue;try{u[k]=JSON.parse(v)}catch(e){u[k]=v}}return Object.keys(u).length?u:null}
// put a file's user block into this browser; clear=true first removes the last person's (all but the theme and settings)
function applyPrefs(u,clear){if(typeof localStorage==='undefined')return;
 if(clear)for(const k of USER_KEYS)if(k!=='lll')try{localStorage.removeItem(k)}catch(e){}
 if(u&&typeof u==='object')for(const k of USER_KEYS)if(k in u)try{localStorage.setItem(k,typeof u[k]==='string'?u[k]:JSON.stringify(u[k]))}catch(e){}}
function toFile(list,deleted=[],owner=profile()){const st=stats(list),prem=premOf(owner),clean=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?(isFinite(v)?r4(v):null):v]));
 return{format:FORMAT,version:VERSION,spec:'documentation/BETS_FORMAT.md in github.com/honwesley/SportsbettingAlgo',generator:'Sports Algo',updated_at:new Date().toISOString(),owner:owner&&owner.name?Object.assign({name:cleanName(owner.name)},owner.id?{id:String(owner.id).slice(0,80)}:{},passOk(owner.pass)?{pass:{salt:String(owner.pass.salt),sha256:String(owner.pass.sha256)}}:{},owner.bank>0?{bank:+owner.bank}:{}):null,user:userPrefs()||undefined,...prem,currency:'USD',
  prices:'implied probability from 0 to 1 (a 46¢ contract is 0.46)',summary:clean(st),bets:list.map(toPublic),deleted:deleted.slice(-500)}}
function fromFile(o){if(typeof o==='string')o=JSON.parse(o);if(!o||o.format!==FORMAT||!Array.isArray(o.bets))throw new Error('Not a Sports Algo bet file');
 if(+o.version>VERSION)throw new Error('This bet file is from a newer version of Sports Algo');
 return{bets:o.bets.map(fromPublic).filter(Boolean),deleted:Array.isArray(o.deleted)?o.deleted.filter(d=>d&&d.id):[],owner:o.owner&&o.owner.name?Object.assign({name:cleanName(o.owner.name)},o.owner.id?{id:String(o.owner.id)}:{},passOk(o.owner.pass)?{pass:{salt:String(o.owner.pass.salt),sha256:String(o.owner.pass.sha256)}}:{},+o.owner.bank>0?{bank:+o.owner.bank}:{}):null,user:o.user&&typeof o.user==='object'?o.user:null,...premOf(o)}}
// ---------- the profile folder (Logs): the same record, in separate files ----------
// Each person's profile is a folder (Documents/SportbettingAlgo/Logs). The bet file's parts each get a file, so
// they're easy to find and read: who you are, your password, your bankroll, open bets, settled bets, removed bets,
// the summary, and your settings, theme, My Teams, followed games, page views and CFP picks. FOLDER maps each part
// to its file. An older folder with only sports-algo-bets.json still loads; the next save splits it up.
const FOLDER={account:'account.json',password:'password.json',bankroll:'bankroll.json',open:'bets-open.json',settled:'bets-settled.json',removed:'bets-removed.json',summary:'bet-summary.json',
 settings:'settings.json',appearance:'appearance.json',teams:'my-teams.json',follow:'following.json',views:'views.json',cfp:'cfp-picks.json'};
const has=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)&&o[k]!==undefined;
// a bet file (toFile's object) → {file name: content}. Parts it doesn't carry (no password, no settings) are left
// out, so their files stay as they are.
function toFolder(o){const ow=o.owner||null,u=o.user||null,B=o.bets||[],head={format:FORMAT,version:VERSION,spec:o.spec};const F={};
 if(ow&&ow.id){F[FOLDER.account]={kind:'sports-algo-account',name:cleanName(ow.name),id:ow.id,...premOf(o),note:'Your Sports Algo profile. The files in this folder are your account: keep them together.'};
  F[FOLDER.bankroll]={bank:ow.bank>0?+ow.bank:null,currency:'USD'};
  if(ow.pass&&ow.pass.salt)F[FOLDER.password]={salt:ow.pass.salt,sha256:ow.pass.sha256,note:'SHA-256 of salt:password. Delete this file to set a new password at the next log-in.'}}
 F[FOLDER.open]={...head,bets:B.filter(b=>!b.result)};F[FOLDER.settled]={...head,bets:B.filter(b=>b.result)};F[FOLDER.removed]={deleted:o.deleted||[]};
 F[FOLDER.summary]={summary:o.summary||null,bets:B.length};
 if(u){const lll=u.lll&&typeof u.lll==='object'?u.lll:{};
  {const{theme,...set}=lll;F[FOLDER.settings]=set;F[FOLDER.appearance]={theme:theme||'dark'}}
  F[FOLDER.teams]=has(u,'sa-myteams')?u['sa-myteams']:[];
  F[FOLDER.follow]={'sa-follow':has(u,'sa-follow')?u['sa-follow']:[],'sa-follow-auto':has(u,'sa-follow-auto')?u['sa-follow-auto']:null};
  F[FOLDER.views]={'sa-cal':has(u,'sa-cal')?u['sa-cal']:null,'sa-eq-by':has(u,'sa-eq-by')?u['sa-eq-by']:null,'sa-picks-view':has(u,'sa-picks-view')?u['sa-picks-view']:null};
  F[FOLDER.cfp]=has(u,'sa-cfp-picks')?u['sa-cfp-picks']:null}
 return F}
// {file name: content or undefined} → a bet file object, or null when the folder has no profile
function fromFolder(F){const g=n=>F[n],a=g(FOLDER.account);if(!a||!a.id)return null;const pw=g(FOLDER.password),bk=g(FOLDER.bankroll),u={};
 const set=g(FOLDER.settings),ap=g(FOLDER.appearance);if(set||ap)u.lll=Object.assign({},set||{},ap&&ap.theme?{theme:ap.theme}:{});
 if(Array.isArray(g(FOLDER.teams)))u['sa-myteams']=g(FOLDER.teams);
 const fo=g(FOLDER.follow);if(fo)for(const k of['sa-follow','sa-follow-auto'])if(fo[k]!=null)u[k]=fo[k];
 const vw=g(FOLDER.views);if(vw)for(const k of['sa-cal','sa-eq-by','sa-picks-view'])if(vw[k]!=null)u[k]=vw[k];
 if(g(FOLDER.cfp)!=null)u['sa-cfp-picks']=g(FOLDER.cfp);
 return{format:FORMAT,version:VERSION,owner:Object.assign({name:cleanName(a.name),id:a.id},pw&&pw.salt?{pass:{salt:pw.salt,sha256:pw.sha256}}:{},bk&&bk.bank>0?{bank:+bk.bank}:{}),
  bets:[...((g(FOLDER.open)||{}).bets||[]),...((g(FOLDER.settled)||{}).bets||[])],deleted:(g(FOLDER.removed)||{}).deleted||[],user:Object.keys(u).length?u:null,...premOf(a)}}
// combine two copies (this browser and the file): newest edit of each bet wins, removed bets stay removed
function merge(a,da,b,db){const del=new Map();for(const d of[...(da||[]),...(db||[])]){const t=del.get(d.id);if(!t||String(d.deleted_at)>String(t))del.set(d.id,d.deleted_at)}
 const by=new Map();for(const x of[...a,...b]){const y=by.get(x.id);if(!y||String(x.mod||x.at)>String(y.mod||y.at))by.set(x.id,x)}
 const bets=[...by.values()].filter(x=>{const t=del.get(x.id);return!t||String(x.mod||x.at)>String(t)}).sort((x,y)=>String(y.at).localeCompare(String(x.at)));
 return{bets,deleted:[...del].map(([id,deleted_at])=>({id,deleted_at}))}}
// ---------- settling: once ESPN calls a game final, every open bet on it is settled (any page can do this) ----------
const ESPN_PATH={mma:'mma',nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl',mlb:'baseball/mlb',cbb:'basketball/mens-college-basketball',cfb:'football/college-football'};
const tell=d=>{try{window.dispatchEvent(new CustomEvent('sa-bets',{detail:d}))}catch(e){}};
// settle the open bets on one finished game; returns how many were settled
// a parlay: every leg has to win. A lost leg loses it; pushed legs drop out (all pushed = push)
const isParlay=b=>!!(b&&b.rule&&b.rule.m==='parlay'&&Array.isArray(b.rule.legs));
function parlayCheck(b){if(!isParlay(b)||b.res)return false;const L=b.rule.legs;
 if(L.some(l=>l.res==='loss')){settle(b,'loss',null);return true}
 if(L.length&&L.every(l=>l.res)){settle(b,L.some(l=>l.res==='win')?'win':'push',null);return true}return false}
function setLeg(b,i,res){const l=isParlay(b)&&b.rule.legs[i];if(!l)return false;if(res)l.res=res;else delete l.res;b.mod=new Date().toISOString();
 if(b.res)reopen(b);return parlayCheck(b)}
const propOut=(rule,j)=>rule&&rule.m==='prop'&&j&&typeof PS!=='undefined'?PS.outcome(rule,j):null;
// x: how a fight ended (see outcome); null for team games
function settleGame(sp,gid,as,hs,j,x){if(!gid||!isFinite(as)||!isFinite(hs))return 0;const L=load();let n=0;
 for(const b of L){if(b.res)continue;
  if(isParlay(b)){let hit=false;for(const l of b.rule.legs)if(!l.res&&String(l.gid)===String(gid)&&l.sp===sp){const r=l.rule&&l.rule.m==='prop'?propOut(l.rule,j):outcome(l.rule,+as,+hs,x);if(r){l.res=r==='void'?'push':r;l.fin=Object.assign({as:+as,hs:+hs},x||{});hit=true}}
   if(hit){b.mod=new Date().toISOString();if(parlayCheck(b))b.auto=true;n++}continue}
  if(String(b.gid)===String(gid)&&b.sp===sp){const r=b.rule&&b.rule.m==='prop'?propOut(b.rule,j):outcome(b.rule,+as,+hs,x);if(r){settle(b,r,{as:+as,hs:+hs,x});b.auto=true;n++}}}
 if(n){save(L);tell({settled:n,sp,gid})}return n}
// the final score from ESPN's game summary, or null while the game isn't over
function finalFrom(j){const c=j&&j.header&&j.header.competitions&&j.header.competitions[0];if(!c)return null;const t=(c.status&&c.status.type)||{};
 if(!(t.completed||t.state==='post')||/postpon|cancel|suspend/i.test(String(t.name||t.description||'')))return null;
 const side=k=>(c.competitors||[]).find(x=>x.homeAway===k)||{},as=parseFloat(side('away').score),hs=parseFloat(side('home').score);return isFinite(as)&&isFinite(hs)?{as,hs}:null}
// ---------- the closing line: did a pregame bet beat it? ----------
// ESPN's odds record for a game (sports.core.api.espn.com .../competitions/<id>/odds) keeps each book's open, current
// and close. The close is the last line before the start, the market's best guess; beating it is the surest sign of a
// good bet, long before wins and losses mean anything. Same DraftKings close the live odds log (tools/live-odds.js) keeps.
const CORE_PATH={nba:'basketball/leagues/nba',mlb:'baseball/leagues/mlb',nfl:'football/leagues/nfl',nhl:'hockey/leagues/nhl',cbb:'basketball/leagues/mens-college-basketball',cfb:'football/leagues/college-football'};
const amProb=v=>{const x=parseFloat(String(v??'').replace('−','-'));return!isFinite(x)||x===0?NaN:x>0?100/(x+100):-x/(-x+100)};
const nv=v=>{if(v==null||v==='')return NaN;const x=parseFloat(String(v).replace('−','-'));return isFinite(x)?x:NaN};
const dv=o=>o&&(o.alternateDisplayValue??o.american);
// the pregame book's closing lines: home spread and its prices, total and its prices, moneylines (American)
function closeFrom(j){const items=((j&&j.items)||[]).filter(i=>!/live/i.test(String(i.provider&&i.provider.name||'')));
 for(const i of items){const c=i.close,h=(i.homeTeamOdds||{}).close,a=(i.awayTeamOdds||{}).close;if(!c&&!h&&!a)continue;
  const o={src:String(i.provider&&i.provider.name||'').replace('Draft Kings','DraftKings'),spH:nv(dv(h&&h.pointSpread)),spHo:nv(dv(h&&h.spread)),spAo:nv(dv(a&&a.spread)),
   tot:nv(dv(c&&c.total)),ov:nv(dv(c&&c.over)),un:nv(dv(c&&c.under)),mlH:nv(dv(h&&h.moneyLine)),mlA:nv(dv(a&&a.moneyLine))};
  if([o.spH,o.tot,o.mlH,o.mlA].some(isFinite))return o}
 return null}
// a bet's side at the close: the line from the bet's side, the price with the vig, and the no-vig price
function closeFor(r,c){if(!r||!c)return null;const two=(p,q)=>{const a=amProb(p),b=amProb(q);return{p:a,f:isFinite(a)&&isFinite(b)?a/(a+b):NaN}};
 if(r.m==='ml'){const x=r.p==='h'?two(c.mlH,c.mlA):two(c.mlA,c.mlH);return isFinite(x.p)?{L:null,p:x.p,f:x.f}:null}
 if(r.m==='sp'&&isFinite(c.spH)){const x=r.p==='h'?two(c.spHo,c.spAo):two(c.spAo,c.spHo);return{L:r.p==='h'?c.spH:-c.spH,p:x.p,f:x.f}}
 if(r.m==='tot'&&isFinite(c.tot)){const x=r.p==='o'?two(c.ov,c.un):two(c.un,c.ov);return{L:c.tot,p:x.p,f:x.f}}
 return null}
// closing line value of a bet with b.cl: pts = points better than the close (spreads, totals), pp = no-vig close
// minus the price paid (same line or moneyline), beat = true / false / null (a push on both)
function clv(b){const c=b&&b.cl,r=b&&b.rule;if(!c||!r)return null;let pts=null;
 if(r.m==='sp'&&isFinite(c.L)&&isFinite(r.L))pts=r.L-c.L;
 if(r.m==='tot'&&isFinite(c.L)&&isFinite(r.L))pts=r.p==='o'?c.L-r.L:r.L-c.L;
 if(pts!=null)pts=Math.round(pts*100)/100;
 const pp=isFinite(c.f)&&isFinite(b.cost)&&(pts==null||Math.abs(pts)<1e-9)?c.f-b.cost:NaN;
 const beat=pts!=null&&Math.abs(pts)>1e-9?pts>0:isFinite(pp)?(Math.abs(pp)<1e-9?null:pp>0):null;
 return{pts,pp,beat,close:c}}
// bets that can have a closing line: pregame moneyline, spread or total bets on a game that has started
const wantsClose=(b,now=Date.now())=>!!(b&&!b.cl&&b.pre&&b.gid&&CORE_PATH[b.sp]&&b.rule&&['ml','sp','tot'].includes(b.rule.m)&&!b.drop&&Date.parse(b.gt||'')<=now);
const closeTried=new Map();
async function closeSweep(){if(typeof fetch!=='function')return 0;const now=Date.now(),want=load().filter(b=>wantsClose(b,now));
 const games=[...new Map(want.map(b=>[b.sp+'|'+b.gid,b])).values()].filter(g=>!(now-(closeTried.get(g.sp+'|'+g.gid)||0)<30*60e3)).slice(0,8);let n=0;
 for(const g of games){closeTried.set(g.sp+'|'+g.gid,now);try{
  const r=await fetch(`https://sports.core.api.espn.com/v2/sports/${CORE_PATH[g.sp]}/events/${encodeURIComponent(g.gid)}/competitions/${encodeURIComponent(g.gid)}/odds`,{cache:'no-store'});if(!r.ok)continue;
  const c=closeFrom(await r.json());if(!c)continue;const L=load(),at=new Date().toISOString();let k=0;
  for(const b of L)if(wantsClose(b,now)&&b.sp===g.sp&&String(b.gid)===String(g.gid)){const x=closeFor(b.rule,c);if(x){b.cl=Object.assign(x,{at,src:c.src||'ESPN'});b.mod=at;k++}}
  if(k){save(L);n+=k}}catch(e){}}
 if(n)tell({closed:n});return n}
// check every game that still has open bets; settle the ones that have finished
let sweeping=false;
async function sweep(){if(sweeping||typeof fetch!=='function')return 0;sweeping=true;let n=0;
 try{const open=load().filter(b=>!b.res).flatMap(b=>isParlay(b)?b.rule.legs.filter(l=>!l.res&&l.gid&&l.rule&&l.rule.m!=='other').map(l=>({sp:l.sp,gid:l.gid,gt:l.gt,at:b.at})):[b]).filter(b=>b.gid&&ESPN_PATH[b.sp]&&Date.now()>Date.parse(b.gt||b.at)-36e5);
  const games=[...new Map(open.map(b=>[b.sp+'|'+b.gid,b])).values()].slice(0,12);
  for(const g of games){try{if(g.sp==='mma'){const f=typeof GL!=='undefined'&&GL.mmaFight?await GL.mmaFight(g.gid,g.gt||g.at):null;if(f&&f.final)n+=settleGame('mma',g.gid,f.as,f.hs,null,f.x);continue}
   const r=await fetch(`https://site.api.espn.com/apis/site/v2/sports/${ESPN_PATH[g.sp]}/summary?event=${encodeURIComponent(g.gid)}`,{cache:'no-store'});if(!r.ok)continue;
   const j=await r.json(),f=finalFrom(j);if(f)n+=settleGame(g.sp,g.gid,f.as,f.hs,j)}catch(e){}}}
 finally{sweeping=false}
 try{await closeSweep()}catch(e){}return n}
const openCount=()=>load().filter(b=>!b.res&&(b.gid||isParlay(b))).length;
// where the page is running. Inside a preview (a Claude artifact, any iframe) the browser blocks folders, file
// pickers and downloads, and storage is separate from the real site's, so the bet file only works on the site itself.
const SITE='https://honwesley.github.io/SportsbettingAlgo/';
const FRAMED=(()=>{if(typeof window==='undefined')return false;try{return window.top!==window.self}catch(e){return true}})();
const canFolder=typeof window!=='undefined'&&typeof window.showDirectoryPicker==='function'&&!FRAMED;
const browserName=(()=>{const u=typeof navigator!=='undefined'?navigator.userAgent:'';const n=/Edg\//.test(u)?'Edge':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'This browser';return(n==='Chrome'||n==='Edge')&&!canFolder?'This browser':n})();
// nobody logged in this visit: your teams and settings are put away (only the light/dark theme stays) until you log
// in, and come back from your file then. A file from before they were kept in it gets them from STASH instead.
const STASH='sa-prefs-stash';
function clearPrefs(){if(typeof localStorage==='undefined')return;let th=null;try{th=(JSON.parse(localStorage.getItem('lll')||'null')||{}).theme||null}catch(e){}
 const u=userPrefs(),me=profile();if(u&&me.id)try{localStorage.setItem(STASH,JSON.stringify({id:me.id||'',name:cleanName(me.name),u}))}catch(e){}
 applyPrefs(null,true);try{if(th)localStorage.setItem('lll',JSON.stringify({theme:th}));else localStorage.removeItem('lll')}catch(e){}}
const stashFor=who=>{try{const s=JSON.parse(localStorage.getItem(STASH)||'null');if(!s||!who)return null;return(s.id&&who.id?s.id===who.id:String(s.name).trim().toLowerCase()===String(who.name||'').trim().toLowerCase())?s.u:null}catch(e){return null}};
const dropStash=()=>{try{localStorage.removeItem(STASH)}catch(e){}};
if(typeof window!=='undefined'&&typeof sessionStorage!=='undefined'&&!FRAMED){try{if(!sessionStorage.getItem('sa-login'))clearPrefs()}catch(e){}}
return{NAME_MAX,cleanName,FOLDER,toFolder,fromFolder,premOf,clearPrefs,stashFor,dropStash,USER_KEYS,userPrefs,applyPrefs,passOk,OWNER,dayOf,isParlay,setLeg,parlayCheck,isModel,SITE,FRAMED,canFolder,browserName,qtyOf,settleGame,finalFrom,sweep,closeFrom,closeFor,clv,wantsClose,closeSweep,openCount,PKEY,profile,setProfile,loadDel,saveDel,FILE,FORMAT,VERSION,toPublic,fromPublic,stats,toFile,fromFile,merge,rr,KEY,load,save,ruleFromSide,ruleFromRate,outcome,pnl,settle,reopen,summary,calibration,csv,parseCsv,fromCsv,BANDS}})();
if(typeof module!=='undefined')module.exports={BT};
