// Sports Algo: live Kalshi prices. Finds the Kalshi game, spread and total markets for the game the
// lab is following, and turns their order books into the lab's Live Lines (the price you'd pay to buy).
// Robinhood's prediction markets trade on Kalshi, so these are the same contracts.
// Public market data, no account or key. Pure functions apart from get(), so it can be tested in Node.
const KX=(()=>{
const API='https://api.elections.kalshi.com/trade-api/v2';
const PRE={mlb:'KXMLB',nhl:'KXNHL',nba:'KXNBA',nfl:'KXNFL',cbb:'KXNCAAMB',cfb:'KXNCAAF'};
const series=(sp,kind)=>PRE[sp]?PRE[sp]+kind:null; // kind: GAME, SPREAD, TOTAL
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
// Kalshi dates its game tickers by the US Eastern calendar day: 26DEC09
function dateCode(iso,shift=0){const d=new Date(iso);if(isNaN(d))return '';d.setUTCDate(d.getUTCDate()+shift);
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'2-digit',month:'numeric',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));
 return p.year+MON[+p.month-1]+p.day}
const norm=s=>String(s||'').toLowerCase().replace(/&/g,' and ').replace(/\bst\b\.?/g,'state').replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:NaN};
// the team a market is about: ticker ends in its code (with a strike number on spreads), title starts with its name
const code=m=>String(m.ticker||'').split('-').pop().replace(/\d+$/,'').toUpperCase();
const tname=m=>String(m.yes_sub_title||m.title||'').replace(/\s+wins?(\s+by.*)?$/i,'').trim();
function score(m,t){if(!t)return 0;let s=0;const c=code(m),ab=String(t.abbr||'').toUpperCase(),n=norm(tname(m));
 if(c&&ab){if(c===ab)s+=4;else if(c.length>=2&&ab.length>=2&&(c.startsWith(ab)||ab.startsWith(c)))s+=2}
 if(n){const opts=[t.loc,t.short,t.disp,t.name].map(norm).filter(Boolean);
  if(opts.includes(n))s+=3;else if(opts.some(o=>o.startsWith(n+' ')||n.startsWith(o+' ')))s+=2;
  else{const a=new Set(n.split(' ')),b=new Set(opts.join(' ').split(' '));const hit=[...a].filter(x=>b.has(x)).length;if(hit&&hit/a.size>=.5)s+=1}}
 return s}
// pick the event for this game out of a series' open markets
function findEvent(mkts,g){const days=[0,-1,1].map(k=>dateCode(g.date,k)).filter(Boolean),by=new Map();
 for(const m of mkts||[]){const e=m.event_ticker;if(!e)continue;if(!by.has(e))by.set(e,[]);by.get(e).push(m)}
 let best=null;
 for(const[e,ms]of by){const rest=e.split('-').slice(1).join('-'),di=days.findIndex(d=>rest.startsWith(d));if(di<0)continue;
  const codes=[...new Set(ms.map(code))].filter(Boolean);if(codes.length<2)continue;
  const pick=c=>ms.find(m=>code(m)===c);let top=null;
  for(const ch of codes)for(const ca of codes){if(ch===ca)continue;const sh=score(pick(ch),g.h),sa=score(pick(ca),g.a);if(sh<2||sa<2)continue;const v=sh+sa;if(!top||v>top.v)top={v,h:ch,a:ca}}
  if(top){const v=top.v*10-di;if(!best||v>best.v)best={v,event:e,h:top.h,a:top.a}}}
 return best?{event:best.event,h:best.h,a:best.a,tail:best.event.split('-').slice(1).join('-')}:null}
// price to buy each side; a side with no seller falls back to the last trade, and an untradeable one is dropped
const ok=p=>isFinite(p)&&p>=.01&&p<=.99;
function prices(m){if(!m||m.status&&!/^(active|open)$/.test(m.status))return null;
 let y=num(m.yes_ask_dollars),n=num(m.no_ask_dollars);const yb=num(m.yes_bid_dollars),nb=num(m.no_bid_dollars),lp=num(m.last_price_dollars);
 if(!ok(y)&&ok(nb))y=1-nb;if(!ok(n)&&ok(yb))n=1-yb;if(!ok(y)&&ok(lp))y=lp;if(!ok(n)&&ok(lp))n=1-lp;
 if(!ok(y)||!ok(n))return null;
 const mid=ok(yb)&&ok(num(m.yes_ask_dollars))?(yb+num(m.yes_ask_dollars))/2:(y+1-n)/2;
 return{yes:+y.toFixed(4),no:+n.toFixed(4),mid,ticker:m.ticker}}
// keep the line already on screen while it's still a live coin-flip-ish market; otherwise jump to the most even one
function choose(list,prev){const L=list.filter(Boolean);if(!L.length)return null;
 const cur=prev&&L.find(x=>x.ticker===prev);if(cur&&cur.mid>=.2&&cur.mid<=.8)return cur;
 return L.slice().sort((a,b)=>Math.abs(a.mid-.5)-Math.abs(b.mid-.5))[0]}
// game, spread and total markets → what the lab fills in
function build(ev,game,spread,total,prev={}){const out={ml:null,sp:null,tot:null};
 const gh=(game||[]).find(m=>code(m)===ev.h),ga=(game||[]).find(m=>code(m)===ev.a),ph=prices(gh),pa=prices(ga);
 if(ph||pa)out.ml={h:ph,a:pa};
 const sl=(spread||[]).map(m=>{const c=code(m),side=c===ev.h?'h':c===ev.a?'a':null,s=num(m.floor_strike),p=prices(m);return side&&isFinite(s)&&p?{...p,side,s}:null});
 out.sp=choose(sl,prev.sp);
 const tl=(total||[]).map(m=>{const s=num(m.floor_strike),p=prices(m);return isFinite(s)&&p&&(!m.strike_type||/greater/.test(m.strike_type))?{...p,s}:null});
 out.tot=choose(tl,prev.tot);
 return out}
// what it costs right now to buy the side a tracked bet is on (rule from bets.js), from the event's markets
function quote(d,ev,r){if(!d||!ev||!r)return NaN;const team=p=>p==='h'?ev.h:ev.a,f=(ms,c,k)=>(ms||[]).find(m=>code(m)===c&&(k==null||Math.abs(num(m.floor_strike)-k)<1e-9));
 if(r.m==='ml'){const q=prices(f(d.game,team(r.p)));return q?q.yes:NaN}
 if(r.m==='sp'){const L=r.L;if(!isFinite(L))return NaN;const q=L<0?prices(f(d.spread,team(r.p),-L)):prices(f(d.spread,team(r.p==='h'?'a':'h'),L));return q?(L<0?q.yes:q.no):NaN}
 if(r.m==='tot'){const m=(d.total||[]).find(m=>Math.abs(num(m.floor_strike)-r.L)<1e-9),q=prices(m);return q?(r.p==='o'?q.yes:q.no):NaN}
 return NaN}
const url={series:(s)=>`${API}/markets?series_ticker=${encodeURIComponent(s)}&status=open&limit=1000`,
 event:(e)=>`${API}/markets?event_ticker=${encodeURIComponent(e)}`};
async function get(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return j.markets||[]}
// find the game on Kalshi; tries the winner series, then the spread series
async function locate(sp,g){for(const kind of['GAME','SPREAD']){const s=series(sp,kind);if(!s)return null;const ev=findEvent(await get(url.series(s)),g);if(ev)return ev}return null}
async function fetchAll(sp,ev){const t=k=>series(sp,k)+'-'+ev.tail;
 const[game,spread,total]=await Promise.all([get(url.event(t('GAME'))),get(url.event(t('SPREAD'))).catch(()=>[]),get(url.event(t('TOTAL'))).catch(()=>[])]);
 return{game,spread,total}}
// every open total strike for each game (Wesley 2026-12-18: totals show and bet only at the game's Kalshi strikes).
// Two requests for the whole slate (the winner series to find each game's event, the total series for the strikes).
// games: [{id, t|date, h, a}] -> Map(game id -> strikes, low to high). A game Kalshi hasn't listed is left out.
async function totalLadders(sp,games){const out=new Map(),S=series(sp,'TOTAL');if(!S||!(games||[]).length)return out;
 const[gm,tot]=await Promise.all([get(url.series(series(sp,'GAME'))),get(url.series(S))]),by=new Map();
 for(const m of tot){const k=num(m.floor_strike);if(!isFinite(k)||m.strike_type&&!/greater/.test(m.strike_type)||!m.event_ticker)continue;if(!by.has(m.event_ticker))by.set(m.event_ticker,[]);by.get(m.event_ticker).push(k)}
 for(const g of games){const ev=findEvent(gm,{date:g.date||g.t,h:g.h,a:g.a}),L=ev&&by.get(S+'-'+ev.tail);if(L&&L.length)out.set(String(g.id),[...new Set(L)].sort((a,b)=>a-b))}
 return out}
const link=(sp,ev)=>ev?`https://kalshi.com/events/${series(sp,'GAME')}-${ev.tail}`:'';
return{totalLadders,quote,API,series,dateCode,norm,code,tname,score,findEvent,prices,choose,build,locate,fetchAll,link,url}})();
if(typeof module!=='undefined')module.exports={KX};
