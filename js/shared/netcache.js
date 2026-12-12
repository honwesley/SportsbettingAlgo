// ESPN call cache: loaded first on every page, it wraps fetch() for ESPN's public APIs only.
// - The same URL asked for twice at the same time goes out once (in-flight requests are shared).
// - Answers are kept for a time that depends on how fast the data changes: live scores, game
//   summaries and odds only 15 seconds, so live games stay fresh; standings, rankings, rosters and
//   schedules for minutes; past seasons and past days for hours.
// - A call made with {cache:'no-store'} is never answered from the cache (it still shares an
//   identical request already on its way).
// - The raw text is kept (not parsed JSON), so numbers come back exactly as ESPN sent them.
// - Longer-lived answers are also kept in sessionStorage so moving between pages reuses them.
//   Errors are never cached.
(function(){
if(typeof window==='undefined'||typeof window.fetch!=='function'||window.__saNetCache)return;
const raw=window.fetch.bind(window),MEM=new Map(),FLY=new Map(),SKEY='sa-net:',MAXB=400000,MAXN=300;
const S=1e3,M=60*S,H=60*M;
const ESPN=/^https:\/\/([a-z0-9-]+\.)*espn\.com\//i;
const ymd=d=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
// how long an answer for this URL stays good, in ms (0 = don't keep)
function ttl(u){let p;try{p=new URL(u)}catch(e){return 0}const path=p.pathname,q=p.searchParams,now=new Date();
 const season=q.get('season')||q.get('seasons'),year=now.getFullYear();
 const past=season&&+String(season).slice(0,4)<year-1;
 if(/\/scoreboard$/.test(path)){const d=(q.get('dates')||'').split('-').filter(Boolean);
  // a day (or range) that ended before yesterday won't change any more
  if(d.length&&d.every(x=>/^\d{8}$/.test(x)&&x<ymd(new Date(now-36*H))))return 6*H;return 15*S}
 if(/\/summary$/.test(path)||/\/odds$|\/odds\/|\/probabilities/.test(path))return 15*S;
 if(/\/standings$/.test(path)||/\/rankings$/.test(path))return past?12*H:season?30*M:10*M;
 if(/\/schedule$/.test(path))return past?12*H:5*M;
 if(/\/roster$/.test(path)||/\/athletes\//.test(path)||/\/teams(\/[^/]+)?$/.test(path))return 6*H;
 if(/\/news/.test(path))return 10*M;
 return 60*S}
function remember(u,e){MEM.set(u,e);if(MEM.size>MAXN)MEM.delete(MEM.keys().next().value);
 if(e.exp-Date.now()>=5*M&&e.body.length<MAXB)try{sessionStorage.setItem(SKEY+u,JSON.stringify(e))}catch(err){
  // full: drop our own older entries and try once more
  try{Object.keys(sessionStorage).filter(k=>k.startsWith(SKEY)).slice(0,40).forEach(k=>sessionStorage.removeItem(k));sessionStorage.setItem(SKEY+u,JSON.stringify(e))}catch(e2){}}}
function recall(u){const now=Date.now();let e=MEM.get(u);
 if(!e)try{const s=sessionStorage.getItem(SKEY+u);if(s){e=JSON.parse(s);MEM.set(u,e)}}catch(err){}
 if(e&&e.exp>now&&typeof e.body==='string')return e;
 if(e){MEM.delete(u);try{sessionStorage.removeItem(SKEY+u)}catch(err){}}return null}
const answer=e=>new Response(e.body,{status:e.status,statusText:'OK',headers:{'content-type':e.type||'application/json','x-sa-cache':e.hit?'hit':'miss'}});
function abortable(p,signal){if(!signal)return p;if(signal.aborted)return Promise.reject(signal.reason||new DOMException('Aborted','AbortError'));
 return new Promise((res,rej)=>{const on=()=>rej(signal.reason||new DOMException('Aborted','AbortError'));signal.addEventListener('abort',on,{once:true});
  p.then(v=>{signal.removeEventListener('abort',on);res(v)},e=>{signal.removeEventListener('abort',on);rej(e)})})}
function cached(input,init){
 const u=typeof input==='string'?input:input instanceof URL?input.href:input&&input.url;
 const method=String((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
 if(!u||method!=='GET'||!ESPN.test(u)||(typeof input==='object'&&!(input instanceof URL)))return raw(input,init);
 const fresh=init&&(init.cache==='no-store'||init.cache==='reload'),signal=init&&init.signal;
 if(!fresh){const e=recall(u);if(e)return abortable(Promise.resolve(answer({...e,hit:true})),signal)}
 let fly=FLY.get(u);
 if(!fly){const opt=Object.assign({},init);delete opt.signal;
  fly=raw(u,opt).then(async r=>{const body=await r.text();const e={status:r.status,type:r.headers.get('content-type')||'',body,exp:Date.now()+(r.ok?ttl(u):0)};
   if(r.ok&&e.exp>Date.now())remember(u,e);return e}).finally(()=>FLY.delete(u));
  FLY.set(u,fly)}
 // a non-OK answer still goes back to the caller (with its status) but is never kept
 return abortable(fly.then(e=>e.status>=200&&e.status<300&&e.status!==204&&e.status!==205?answer(e):new Response([101,204,205,304].includes(e.status)?null:e.body,{status:e.status,headers:{'content-type':e.type||'text/plain'}})),signal)}
window.fetch=cached;
window.__saNetCache={ttl,clear(){MEM.clear();try{Object.keys(sessionStorage).filter(k=>k.startsWith(SKEY)).forEach(k=>sessionStorage.removeItem(k))}catch(e){}},size:()=>MEM.size};
})();
