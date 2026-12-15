#!/usr/bin/env node
// Test flipped (negative-correlation) hypotheses H-NBA-1120..1152: reverse of rejected originals.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const pct=v=>(100*v).toFixed(1)+'%';
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).filter(g=>g.completed==='true')
 .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
const hist=new Map(),rows=[];
for(const g of games){const H=g.home_id,A=g.away_id,hh=hist.get(H)||[],aa=hist.get(A)||[];
 const f=feats.get(g.game_id)||{};
 rows.push({margin:C.num(g.margin_home),points:C.num(g.total_points),spread:C.num(g.spread_home),
  total:C.num(g.total_line),b2b:C.num(f.b2b_count)||0,paceDev:C.num(f.pace_dev)||0,
  luck3:C.num(f.luck3_sum)||0,missing:C.num(f.missing_sum)||0,tank:C.num(f.tank_sum)||0,
  prevH:hh.length?hh[hh.length-1].margin:0,prevA:aa.length?aa[aa.length-1].margin:0,
  date:new Date(g.kickoff_utc)});
 hh.push({margin:C.num(g.margin_home)});aa.push({margin:-C.num(g.margin_home)});hist.set(H,hh);hist.set(A,aa)}
const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'registry.json'),'utf8'));
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
const ats=r=>r.margin+r.spread,under=r=>r.total-r.points,over=r=>r.points-r.total;
function cover(bets){const w=bets.filter(x=>x>0).length,l=bets.filter(x=>x<0).length;
 return{n:bets.length,rate:(w+0.5*(bets.length-w-l))/Math.max(1,bets.length)}}
// original test per rejected id; flip negates bet value
const ORIG={
3:r=>r.b2b>=1?under(r):null,9:r=>r.prevH>=20?ats(r):(r.prevA>=20?-ats(r):null),
15:r=>r.luck3>=1?under(r):null,20:r=>r.b2b>=1?under(r):null,24:r=>r.b2b>=1?under(r):null,
30:r=>r.paceDev<=-2?under(r):null,77:r=>r.spread<=-12?-ats(r):null,78:r=>r.spread>0?ats(r):null,
84:r=>r.total<210?under(r):null,122:r=>-ats(r),125:r=>r.paceDev>=2?over(r):null,
126:r=>over(r),128:r=>r.spread<0&&r.paceDev<0?under(r):null,133:r=>under(r),135:r=>ats(r),
139:r=>under(r),140:r=>r.missing>=1?over(r):null,146:r=>ats(r),147:r=>r.spread>=10?ats(r):null,
148:r=>r.total>=240.5?under(r):null,149:r=>r.spread>0?ats(r):null,
159:r=>(r.date.getUTCMonth()===11&&r.date.getUTCDate()===25)?under(r):null,
161:r=>ats(r),162:r=>under(r),182:r=>ats(r),185:r=>r.b2b>=1?under(r):null,188:r=>under(r),
194:r=>under(r),207:r=>r.missing>=1?ats(r):null,209:r=>under(r),210:r=>r.spread>0?ats(r):null,
212:r=>Math.abs(r.spread)<=1?ats(r):null,213:r=>under(r)};
let passed=0;
for(const h of reg.hypotheses.filter(x=>x.category==='negative-correlation')){
 const origId=parseInt((h.source||'').replace(/\D/g,'').slice(-3))||0;
 const fn=ORIG[origId];
 let verdict,lines;
 if(!fn){verdict='Inconclusive';lines=['**Data:** no mapped original test.']}
 else{const bets=[];for(const r of rows){if(!C.ok(r.spread)||!C.ok(r.total))continue;
   const v=fn(r);if(v!==null&&C.ok(v))bets.push(-v)} // FLIP
  const s=cover(bets);
  verdict=s.n<50?'Inconclusive':s.rate>=0.525?'Confirmed':s.rate>=0.515?'Watchlist':s.rate<=0.50?'Rejected':'Inconclusive';
  lines=[`**Data:** ${rows.length} games; ${s.n} flipped bets; hit rate **${pct(s.rate)}** (52.4% breakeven).`]}
 if(verdict==='Confirmed')passed++;
 const L=[`# ${h.id} — ${h.plain}`,'',`**Claim:** ${h.claim}`,'',...lines,'',`**Verdict: ${verdict}.**`];
 fs.writeFileSync(path.join(out,h.id+'.md'),L.join('\n')+'\n');
 console.log(`${h.id} ${h.plain} -> ${verdict}`);console.log(`HYP${h.id.slice(6)}=${verdict==='Confirmed'?1:0}`)}
console.log(`flips: ${passed} confirmed`);
