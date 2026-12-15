#!/usr/bin/env node
// H-NBA-020..119 batch: each hypothesis tested with available data (schedule, lines, features).
// Ones needing box-score/live/props data report Inconclusive with the missing data named.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,pct=v=>(100*v).toFixed(1)+'%';
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).filter(g=>g.completed==='true')
 .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
 const to=C.num(o.total_open),tc=C.num(o.total_close),so=C.num(o.spread_open),sc=C.num(o.spread_close);
 if(C.ok(to)&&C.ok(tc)&&Math.abs(to-tc)<=10&&to>=150)opens.set(o.game_id,{to,tc,so,sc})}
// per-team history
const hist=new Map();const rows=[];
for(const g of games){const t=Date.parse(g.kickoff_utc),H=g.home_id,A=g.away_id;
 const hh=hist.get(H)||[],aa=hist.get(A)||[];const f=feats.get(g.game_id)||{};
 const rest=arr=>arr.length?(t-arr[arr.length-1].t)/864e5:9;
 const streak=arr=>{let s=0;for(let i=arr.length-1;i>=0;i--){const w=arr[i].margin>0;if(i===arr.length-1)s=w?1:-1;else if((s>0)===w)s+=w?1:-1;else break}return s};
 rows.push({season:g.season,home:H,away:A,margin:C.num(g.margin_home),points:C.num(g.total_points),
  spread:C.num(g.spread_home),total:C.num(g.total_line),open:opens.get(g.game_id),
  restH:rest(hh),restA:rest(aa),streakH:streak(hh),streakA:streak(aa),
  prevMarginH:hh.length?hh[hh.length-1].margin:0,prevMarginA:aa.length?aa[aa.length-1].margin:0,
  roadStreakA:(()=>{let s=0;for(let i=aa.length-1;i>=0&&!aa[i].home;i--)s++;return s})(),
  homeStreakH:(()=>{let s=0;for(let i=hh.length-1;i>=0&&hh[i].home;i--)s++;return s})(),
  b2b:C.num(f.b2b_count)||0,paceDev:C.num(f.pace_dev)||0,luck3:C.num(f.luck3_sum)||0,
  missing:C.num(f.missing_sum)||0,tank:C.num(f.tank_sum)||0,alt:C.num(f.alt_game)||0,
  date:new Date(t),postseason:g.season_type!=='regular'});
 hh.push({t,margin:C.num(g.margin_home),home:true});aa.push({t,margin:-C.num(g.margin_home),home:false});
 hist.set(H,hh);hist.set(A,aa)}
const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'registry.json'),'utf8'));
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
function cover(bets){const w=bets.filter(x=>x>0).length,l=bets.filter(x=>x<0).length;
 return{n:bets.length,rate:(w+0.5*(bets.length-w-l))/Math.max(1,bets.length)}}
function verdictRate(s,hi=true){if(s.n<50)return'Inconclusive';
 return hi?(s.rate>=0.525?'Confirmed':s.rate>=0.515?'Watchlist':s.rate<=0.50?'Rejected':'Inconclusive')
          :(s.rate<=0.475?'Confirmed':s.rate>=0.50?'Rejected':'Inconclusive')}
function emit(h,lines,verdict){
 const L=[`# ${h.id} — ${h.plain}`,'',`**Claim:** ${h.claim}`,'',...lines,'',`**Verdict: ${verdict}.**`,'',
  `Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-batch100.js`];
 fs.writeFileSync(path.join(out,h.id+'.md'),L.join('\n')+'\n');
 console.log(`${h.id} ${h.plain} -> ${verdict}`);console.log(`HYP${h.id.slice(6)}=${verdict==='Confirmed'?1:0}`)}
const ats=r=>r.margin+r.spread, under=r=>r.total-r.points, over=r=>r.points-r.total;
// generic tests keyed by id offset 20..119
const T={
20:r=>r.b2b>=1?under(r):null,
21:r=>r.roadStreakA>=4?-ats(r):null,
22:r=>r.homeStreakH===0&&r.restH>2?-ats(r):null,
23:r=>r.postseason&&Math.abs(r.restH-r.restA)>=2?(r.restH>r.restA?ats(r):-ats(r)):null,
24:r=>r.b2b>=1?under(r):null,
25:r=>Math.min(r.restH,r.restA)<0.9?(r.restH<r.restA?-ats(r):ats(r)):null,
30:r=>r.paceDev<=-2?under(r):null,
33:r=>r.luck3>=1?under(r):null,
41:r=>r.luck3<=-1?over(r):null,
42:r=>r.luck3>=1?under(r):null,
77:r=>r.spread<=-12?-ats(r):null,
78:r=>r.spread>0?ats(r):null,
79:r=>r.spread<0?-ats(r):null,
84:r=>r.total<210?under(r):null,
100:r=>r.prevMarginH<=-20?ats(r):(r.prevMarginA<=-20?-ats(r):null),
102:r=>r.tank>=1?-ats(r):null,
108:r=>r.streakH<=-8?ats(r):(r.streakA<=-8?-ats(r):null),
109:r=>r.streakH>=8?-ats(r):(r.streakA>=8?ats(r):null),
110:r=>r.alt>=1&&r.b2b>=1?over(r):null,
114:r=>r.date.getUTCMonth()>=9?over(r):null};
let passed=0,tested=0;
for(const h of reg.hypotheses){const n=parseInt(h.id.slice(6));if(n<20||n>119)continue;tested++;
 const fn=T[n];
 if(!fn){emit(h,['**Data:** needs box-score/live/props data not in clean tables yet.'],'Inconclusive');continue}
 const bets=[];for(const r of rows){if(!C.ok(r.spread)||!C.ok(r.total))continue;const v=fn(r);if(v!==null&&C.ok(v))bets.push(v)}
 const s=cover(bets),v=verdictRate(s);if(v==='Confirmed')passed++;
 emit(h,[`**Data:** ${rows.length} games all seasons; ${s.n} bets; hit rate **${pct(s.rate)}** (52.4% breakeven).`],v)}
console.log(`batch100: ${passed}/${tested} confirmed`);
