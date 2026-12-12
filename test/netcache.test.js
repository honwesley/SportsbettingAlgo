// ESPN call cache (js/shared/netcache.js): identical calls at the same time go out once, live data is only
// reused for seconds, standings for minutes, past seasons for hours, {cache:'no-store'} always goes out,
// errors are never kept, other sites are never cached, and an aborted caller doesn't break the others.
// Run: node test/netcache.test.js
const assert=require('assert'),fs=require('fs'),vm=require('vm');
const store=new Map(),ss={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
let calls=[],status=200,now=Date.parse('2026-12-12T20:00:00Z');
const net=async(u,o)=>{calls.push([u,o&&o.cache]);await new Promise(r=>setTimeout(r,5));return new Response(JSON.stringify({u,n:calls.length,x:NaN}),{status,headers:{'content-type':'application/json'}})};
class D extends Date{constructor(...a){a.length?super(...a):super(now)}static now(){return now}}
const ctx={window:{},fetch:net,Response,URL,DOMException,Promise,setTimeout,Date:D,Object,JSON,String,Map,console,sessionStorage:new Proxy(ss,{ownKeys:()=>[...store.keys()],getOwnPropertyDescriptor:(t,k)=>store.has(k)?{enumerable:true,configurable:true,value:store.get(k)}:undefined})};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../js/shared/netcache.js','utf8'),ctx);
const F=(u,o)=>ctx.fetch(u,o),E='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/',C=ctx.__saNetCache;
(async()=>{
 // two calls at once: one request, both get the same body
 let[a,b]=await Promise.all([F(E+'scoreboard'),F(E+'scoreboard')]);assert.strictEqual(calls.length,1);
 assert.strictEqual(await a.text(),await b.text());
 // live scores: reused for 15 s, then fetched again
 let r=await F(E+'scoreboard');assert.strictEqual(r.headers.get('x-sa-cache'),'hit');assert.strictEqual(calls.length,1);
 now+=16e3;await F(E+'scoreboard');assert.strictEqual(calls.length,2);
 // no-store always goes out (live odds / summaries ask this way)
 await F(E+'summary?event=1',{cache:'no-store'});await F(E+'summary?event=1',{cache:'no-store'});assert.strictEqual(calls.length,4);
 // standings: 10 min now, kept in sessionStorage for other pages; past season: 12 h
 const S='https://site.api.espn.com/apis/v2/sports/basketball/nba/standings';
 await F(S);now+=9*60e3;await F(S);assert.strictEqual(calls.length,5);assert.ok(store.has('sa-net:'+S));now+=2*60e3;await F(S);assert.strictEqual(calls.length,6);
 assert.strictEqual(C.ttl(S+'?season=2022'),12*3600e3);assert.strictEqual(C.ttl(E+'scoreboard?dates=20261201'),6*3600e3);
 assert.strictEqual(C.ttl(E+'scoreboard?dates=20261211-20261213'),15e3);
 // the body is the raw text: a NaN stays exactly as sent (no JSON round trip)
 assert.strictEqual(JSON.parse(await (await F(S)).text()).x,null);
 // errors are not kept
 status=500;r=await F(E+'teams/1/roster');assert.strictEqual(r.status,500);status=200;r=await F(E+'teams/1/roster');assert.strictEqual(r.status,200);assert.strictEqual(calls.length,8);
 // other sites pass straight through
 await F('https://api.jolpi.ca/x');await F('https://api.jolpi.ca/x');assert.strictEqual(calls.length,10);
 // one caller aborting doesn't stop the shared request for another
 const ac=new AbortController(),p1=F(E+'teams/2/schedule',{signal:ac.signal}),p2=F(E+'teams/2/schedule');ac.abort();
 await assert.rejects(p1,e=>e.name==='AbortError');assert.strictEqual((await p2).status,200);
 // clear() empties everything
 C.clear();await F(S);assert.strictEqual(calls.length,12);
 console.log('netcache: ok')})().catch(e=>{console.error(e);process.exit(1)});
