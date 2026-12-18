// Sports Algo: Mod strategy logs (Wesley 2026-12-16). One log per Mod strategy / hypothesis, kept apart from the
// bet file and from each other, so each hypothesis has its own record:
//   Logs/mod/strength-of-teams.json, Logs/mod/unidirectional-total.json, Logs/mod/quarter-pace.json
// The browser keeps a copy (localStorage sa-mod-log). When the site has your Logs folder (the profile button's
// folder pick, IndexedDB lll/kv logDir), logging a fill reads that strategy's file, adds the fill and writes it back.
// Without the folder, "Download log" saves the file to put in Logs/mod/ yourself. Real fills only; nothing places a bet.
const MODLOG=(()=>{
const FORMAT='sports-algo-mod-log',VERSION=1,KEY='sa-mod-log';
const STRATS={
 'strength-of-teams':{name:'Strength of Teams',doc:'strategies/strength-of-teams.md',kind:'pregame'},
 'unidirectional-total':{name:'Unidirectional Total (H-NBA-115)',doc:'strategies/unidirectional-total.md',kind:'pregame'},
 'quarter-pace':{name:'Quarter Pace',doc:'strategies/quarter-pace.md',kind:'live'},
 'line-move':{name:'Line Move',doc:'strategies/line-move.md',kind:'pregame'},
 'combined-net':{name:'Combined Net',doc:'model/combined/README.md',kind:'pregame'}};
const slugOf=s=>{s=String(s||'').toLowerCase();return /strength/.test(s)?'strength-of-teams':/unidirect|h-nba-115/.test(s)?'unidirectional-total':/quarter|pace/.test(s)?'quarter-pace':/line.?move/.test(s)?'line-move':/combined.?net/.test(s)?'combined-net':s.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'other'};
const r2=v=>Math.round(v*100)/100;
function all(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}}
function saveAll(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
const list=slug=>(all()[slug]||[]);
// one fill: price in cents, fee in cents per contract
// total_cost (optional, dollars): what Robinhood actually charged. It replaces the assumed fee; the real fee per contract is worked out from it.
function entry(x){const n=Math.max(0,Math.floor(+x.contracts||0)),p=+x.price,tc=x.total_cost!=null&&x.total_cost!==''&&isFinite(+x.total_cost)&&+x.total_cost>0?r2(+x.total_cost):null,
  fee=tc!=null&&n?Math.round((tc*100/n-p)*1000)/1000:isFinite(+x.fee)?+x.fee:2;
 return Object.assign({id:x.id||(Date.now().toString(36)+Math.random().toString(36).slice(2,7)),logged_at:new Date().toISOString()},x,
  {contracts:n,price:p,fee,total_cost:tc,cost:tc!=null?tc:r2(n*(p+fee)/100),result:x.result||null,pnl:x.pnl==null?null:x.pnl})}
// settle: win pays $1 a contract; cost already includes the fee
function settle(e,result){e.result=result;e.pnl=result==='win'?r2(e.contracts-e.cost):result==='loss'?r2(-e.cost):result==='push'?0:null;e.settled_at=result?new Date().toISOString():null;return e}
function summary(L){const s={bets:L.length,open:0,wins:0,losses:0,pushes:0,contracts:0,staked:0,profit:0};
 for(const e of L){s.contracts+=e.contracts;s.staked+=e.cost;if(!e.result)s.open++;else if(e.result==='win')s.wins++;else if(e.result==='loss')s.losses++;else s.pushes++;if(isFinite(e.pnl))s.profit+=e.pnl}
 s.staked=r2(s.staked);s.profit=r2(s.profit);s.roi=s.staked?Math.round(s.profit/s.staked*1e4)/1e4:0;return s}
function file(slug,L){const st=STRATS[slug]||{name:slug};const bets=[...L].sort((a,b)=>String(a.logged_at).localeCompare(String(b.logged_at)));
 return{format:FORMAT,version:VERSION,strategy:st.name,slug,doc:st.doc,kind:st.kind,updated_at:new Date().toISOString(),
  notes:'Real fills for this Mod strategy only. price and fee in cents per $1 contract; cost and pnl in dollars (fee included).',
  summary:summary(bets),bets}}
// merge by id: the newer settled/updated copy wins
function merge(a,b){const m=new Map();for(const e of[...(a||[]),...(b||[])]){const o=m.get(e.id);if(!o||(String(e.settled_at||e.logged_at)>String(o.settled_at||o.logged_at)))m.set(e.id,e)}return[...m.values()]}
// ---------- the Logs folder ----------
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('lll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);r.onsuccess=()=>res(r.result)});
const kvGet=k=>idb().then(d=>new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
async function modDir(ask){if(typeof indexedDB==='undefined')return null;let d=null;try{d=await kvGet('logDir')}catch(e){}if(!d)return null;
 let p='prompt';try{p=await d.queryPermission({mode:'readwrite'})}catch(e){}
 if(p!=='granted'&&ask){try{p=await d.requestPermission({mode:'readwrite'})}catch(e){}}
 if(p!=='granted')return null;try{return await d.getDirectoryHandle('mod',{create:true})}catch(e){return null}}
async function readFile(dir,slug){try{const t=await(await(await dir.getFileHandle(slug+'.json')).getFile()).text();const o=JSON.parse(t);return o&&Array.isArray(o.bets)?o.bets:[]}catch(e){return[]}}
async function writeFile(dir,slug,L){const w=await(await dir.getFileHandle(slug+'.json',{create:true})).createWritable();await w.write(JSON.stringify(file(slug,L),null,2)+'\n');await w.close()}
// pull every strategy file into this browser (no prompt); true if the folder was readable
async function pull(){const dir=await modDir(false);if(!dir)return false;const A=all();
 for(const slug of Object.keys(STRATS)){const F=await readFile(dir,slug);if(F.length)A[slug]=merge(A[slug],F)}saveAll(A);toBets();return true}
// add a fill (and save to the folder when it can). Returns {e, saved}
async function add(slug,x){const A=all(),e=entry(x);A[slug]=merge(A[slug],[e]);saveAll(A);toBets();return{e,saved:await push(slug,true)}}
async function push(slug,ask){const dir=await modDir(ask);if(!dir)return false;try{const A=all(),L=merge(await readFile(dir,slug),A[slug]);A[slug]=L;saveAll(A);await writeFile(dir,slug,L);return true}catch(e){return false}}
function remove(slug,id){const A=all();A[slug]=(A[slug]||[]).filter(e=>e.id!==id);saveAll(A);return push(slug,false)}
// settle open pregame totals from a final score: over/under against the logged line
function settleTotals(games){const A=all();let n=0;const done=new Set();
 for(const slug of Object.keys(A))for(const e of A[slug]||[]){if(e.result||!isFinite(+e.line))continue;
  // by ESPN game id, or (a fill logged by hand) by the "AWY @ HOM" codes
  const[aw,hm]=String(e.game||'').split('@').map(x=>x.trim().toUpperCase());
  const g=(games||[]).find(g=>e.game_id?String(g.id)===String(e.game_id):(g.a.abbr||'').toUpperCase()===aw&&(g.h.abbr||'').toUpperCase()===hm);if(!g||g.st!=='post'||g.a.score==null||g.h.score==null)continue;
  const t=+g.a.score+ +g.h.score,L=+e.line,side=/under/i.test(e.side)?'under':'over';
  settle(e,t===L?'push':(side==='under'?t<L:t>L)?'win':'loss');e.final_total=t;n++;done.add(slug)}
 if(n){saveAll(A);toBets();for(const s of done)push(s,false)}return n}
// your Mod fills also show on the profile's "My bets" (Wesley 2026-12-18): each fill is copied into the bet tracker
// (js/core/bets.js) as one bet, id "modlog-<fill id>", settled by its ESPN game id like any bet. The paper picks
// (paper.js) never see them. A copy you delete on the profile stays deleted. Returns how many bets changed.
function toBets(){if(typeof BT==='undefined'||!BT.load||!BT.save)return 0;const B=BT.load(),by=new Map(B.map(b=>[b.id,b])),del=new Set((BT.loadDel?BT.loadDel():[]).map(d=>d&&typeof d==='object'?d.id:d));let n=0;
 for(const[slug,F]of Object.entries(all()))for(const e of F||[]){const id='modlog-'+e.id;if(del.has(id))continue;const b0=by.get(id);
  if(b0){if(e.result&&!b0.res&&BT.settle){BT.settle(b0,e.result,null);n++}continue}
  const side=/under/i.test(e.side)?'u':/over/i.test(e.side)?'o':null,L=+e.line,q=+e.contracts;if(!side||!isFinite(L)||!(q>0)||!(+e.cost>0))continue;
  const[away,home]=String(e.game||'').split(/\s*@\s*/),st=STRATS[slug]||{name:e.strategy||slug},at=e.logged_at||new Date().toISOString();
  const b={id,at,sp:'nba',gid:e.game_id?String(e.game_id):null,gt:null,away:away||'Away',home:home||'Home',label:`${side==='o'?'Over':'Under'} ${L}`,rule:{m:'tot',p:side,L,ex:'push'},
   listed:+e.price/100,cost:Math.round(e.cost/q*1e4)/1e4,mp:isFinite(+e.true_pct)?+e.true_pct/100:NaN,fair:null,edge:isFinite(+e.true_pct)?Math.round((+e.true_pct/100-e.cost/q)*1e4)/1e4:NaN,power:null,
   stake:r2(+e.cost),qty:q,mdl:false,state:st.kind==='live'?(e.state||'Live'):'Pregame',pre:st.kind!=='live',mode:'book',ct:null,src:'mod',notes:`Mod fill · ${st.name}${e.order?' · '+e.order:''}`,mod:at};
  if(e.result&&BT.settle)BT.settle(b,e.result,null);B.unshift(b);n++}
 if(n){BT.save(B);try{if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('sa-bets',{detail:{}}))}catch(e){}}return n}
function download(slug){const b=new Blob([JSON.stringify(file(slug,list(slug)),null,2)+'\n'],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download=slug+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
return{toBets,FORMAT,VERSION,STRATS,slugOf,list,all,entry,settle,summary,file,merge,pull,add,push,remove,settleTotals,download}})();
if(typeof module!=='undefined')module.exports={MODLOG};
