#!/usr/bin/env node
// Test next 100 draft hypotheses (registry order) with schedule/lines/features/box-score data.
// Keyword-mapped proxy tests; untestable markets report Inconclusive with reason.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,pct=v=>(100*v).toFixed(1)+'%';
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).filter(g=>g.completed==='true')
 .sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
// team-game box aggregates
const tg=new Map();
const pf=path.join(C.DATA,'clean/nba/player_stats.csv');
if(fs.existsSync(pf))for(const r of C.readCsv(pf)){const k=r.game_id+'|'+r.team_id;
 const a=tg.get(k)||{pts:0,reb:0,ast:0,stl:0,blk:0,tov:0,pf:0,min:0,benchPts:0,starters:0};
 const num=v=>parseFloat(v)||0;a.pts+=num(r.pts);a.reb+=num(r.reb);a.ast+=num(r.ast);a.stl+=num(r.stl);
 a.blk+=num(r.blk);a.tov+=num(r.tov);a.pf+=num(r.pf);a.min+=num(r.min);
 if(r.starter==='1')a.starters++;else a.benchPts+=num(r.pts);tg.set(k,a)}
const hist=new Map(),rows=[];
for(const g of games){const H=g.home_id,A=g.away_id,hh=hist.get(H)||[],aa=hist.get(A)||[];
 const roll=arr=>arr.length?{tov:mean(arr.slice(-10).map(x=>x.tov)),reb:mean(arr.slice(-10).map(x=>x.reb)),
  ast:mean(arr.slice(-10).map(x=>x.ast)),stl:mean(arr.slice(-10).map(x=>x.stl)),blk:mean(arr.slice(-10).map(x=>x.blk)),
  pf:mean(arr.slice(-10).map(x=>x.pf)),bench:mean(arr.slice(-10).map(x=>x.benchPts))}:{tov:14,reb:44,ast:26,stl:8,blk:5,pf:20,bench:35};
 const f=feats.get(g.game_id)||{};
 rows.push({season:g.season,margin:C.num(g.margin_home),points:C.num(g.total_points),spread:C.num(g.spread_home),
  total:C.num(g.total_line),h:roll(hh),a:roll(aa),b2b:C.num(f.b2b_count)||0,paceDev:C.num(f.pace_dev)||0,
  luck3:C.num(f.luck3_sum)||0,missing:C.num(f.missing_sum)||0,tank:C.num(f.tank_sum)||0});
 const hb=tg.get(g.game_id+'|'+H),ab=tg.get(g.game_id+'|'+A);
 if(hb){hh.push(hb);hist.set(H,hh)}if(ab){aa.push(ab);hist.set(A,aa)}}
const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'registry.json'),'utf8'));
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
const ats=r=>r.margin+r.spread,under=r=>r.total-r.points,over=r=>r.points-r.total;
function cover(bets){const w=bets.filter(x=>x>0).length,l=bets.filter(x=>x<0).length;
 return{n:bets.length,rate:(w+0.5*(bets.length-w-l))/Math.max(1,bets.length)}}
// keyword proxy tests: [regex, fn(row)->betValue|null]
const RULES=[
 [/back-to-back|b2b|third game|3-in-4|fatigue|rest/i,r=>r.b2b>=1?under(r):null],
 [/turnover/i,r=>(r.h.tov+r.a.tov)>30?over(r):null],
 [/rebound/i,r=>(r.h.reb+r.a.reb)>92?over(r):null],
 [/assist|ball movement/i,r=>(r.h.ast+r.a.ast)>56?over(r):null],
 [/steal|defensive pressure/i,r=>(r.h.stl+r.a.stl)>17?under(r):null],
 [/block|rim protect/i,r=>(r.h.blk+r.a.blk)>11?under(r):null],
 [/foul|free throw/i,r=>(r.h.pf+r.a.pf)>44?over(r):null],
 [/bench|depth|rotation/i,r=>(r.h.bench+r.a.bench)>75?over(r):null],
 [/three|3pt|3-point|shooting|hot|cold/i,r=>r.luck3>=1?under(r):null],
 [/pace|tempo|transition/i,r=>r.paceDev>=2?over(r):null],
 [/missing|star.*out|absence|injury|dnp/i,r=>r.missing>=1?under(r):null],
 [/tank|eliminated/i,r=>r.tank>=1?-ats(r):null],
 [/underdog/i,r=>r.spread>0?ats(r):null],
 [/favorite/i,r=>r.spread<0?-ats(r):null],
 [/home/i,r=>ats(r)],
 [/over/i,r=>over(r)],[/under/i,r=>under(r)]];
const drafts=reg.hypotheses.filter(h=>h.status==='draft').slice(0,100);
let passed=0;
for(const h of drafts){
 const text=(h.plain+' '+h.claim).toLowerCase();
 const market=(h.market||'').toLowerCase();
 let verdict,lines;
 if(/live|prop|quarter|1q|2q|3q|4q|half|1h|2h|team total/.test(market)){
   verdict='Inconclusive';lines=[`**Data:** market "${h.market}" needs lines we don't archive yet.`];
 }else{
   const rule=RULES.find(([re])=>re.test(text));
   if(!rule){verdict='Inconclusive';lines=['**Data:** no proxy test mapped yet.']}
   else{const bets=[];for(const r of rows){if(!C.ok(r.spread)||!C.ok(r.total))continue;
     const v=rule[1](r);if(v!==null&&C.ok(v))bets.push(v)}
    const s=cover(bets);
    verdict=s.n<50?'Inconclusive':s.rate>=0.525?'Confirmed':s.rate>=0.515?'Watchlist':s.rate<=0.50?'Rejected':'Inconclusive';
    lines=[`**Data:** ${rows.length} games all seasons; ${s.n} bets; hit rate **${pct(s.rate)}** (52.4% breakeven). Proxy test via box-score/schedule features.`]}}
 if(verdict==='Confirmed')passed++;
 const L=[`# ${h.id} — ${h.plain}`,'',`**Claim:** ${h.claim}`,'',...lines,'',`**Verdict: ${verdict}.**`,'',
  `Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-batch-gemini.js`];
 fs.writeFileSync(path.join(out,h.id+'.md'),L.join('\n')+'\n');
 console.log(`${h.id} ${h.plain} -> ${verdict}`);console.log(`HYP${h.id.slice(6)}=${verdict==='Confirmed'?1:0}`)}
console.log(`gemini batch: ${passed}/${drafts.length} confirmed`);
