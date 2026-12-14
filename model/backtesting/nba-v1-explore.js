#!/usr/bin/env node
// NBA v1 exploration: everything here is EXPLORATION, not a finding. Many tests are run, so read each p-value
// next to the Benjamini-Hochberg q-value (q < 0.10 = worth a pre-registered follow-up, nothing more).
// Same walk-forward and same games as model/backtesting/nba-v1.js.
//   1. each feature alone (ridge, walk-forward): does it predict anything beyond the line?
//   2. feature-group ablation: drop one group from the full ridge model, how much worse does it get?
//   3. threshold sweep: picks and ROI at different minimum corrections
//   4. subsets: playoffs, early season, big spreads, back-to-backs
//   5. simple market biases with no model: home/away, favorite/underdog, overs/unders by line size and by season
//   cd ~/Documents/SportbettingAlgo && node model/backtesting/nba-v1-explore.js
// Writes model/backtesting/results/nba-v1-explore.md.
'use strict';
const fs=require('fs'),path=require('path');
const V=require('./nba-v1.js');
const GROUPS={
 schedule:['b2b_home','b2b_away','g3in4_diff','rest_diff','tz_diff','alt_b2b','road_trip_away','b2b_count','alt_game'],
 strength:['net_gap','form_gap','eff_total_gap','pace_dev'],
 streaks:['ats10_diff','ou10_sum'],
 shooting:['luck3_diff','luck3_sum','ftr_sum_z'],
 availability:['missing_diff','missing_sum'],
 motivation:['tank_diff','tank_sum'],
 context:['postseason','neutral','early_season']};
const f2=(v,d=2)=>v==null||!isFinite(v)?'-':v.toFixed(d),pct=v=>v==null||!isFinite(v)?'-':(v>=0?'+':'')+(100*v).toFixed(1)+'%';
function bh(ps){const m=ps.length,o=ps.map((p,i)=>({p,i})).sort((a,b)=>a.p-b.p),q=new Array(m);let run=1;
 for(let k=m-1;k>=0;k--){run=Math.min(run,o[k].p*m/(k+1));q[o[k].i]=run}return q}
function binom(w,n){if(!n)return null;const p=w/n,se=Math.sqrt(0.25/n),z=(p-0.5)/se;return{p,z}}
function twoSided(z){return 2*(1-normCdf(Math.abs(z)))}
function normCdf(z){const t=1/(1+0.2316419*Math.abs(z)),d=0.3989423*Math.exp(-z*z/2),p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p}

function walk(rows,keys,target,{prior=null,tests}){const out=[];
 for(const s of tests){const train=rows.filter(r=>r.season<s),test=rows.filter(r=>r.season===s);if(!train.length||!test.length)continue;
  const m=V.fitRidge(train,keys,target,prior||{})[prior?'ridge_prior':'ridge'];for(const r of test)out.push({r,p:m.predict(r)})}
 return out}
function score(pr,target){const P=pr.map(x=>V.clip(x.p)),Y=pr.map(x=>x.r[target]);const sl=V.slope(P,Y);
 const rmse=Math.sqrt(V.mean(Y.map((y,i)=>(y-P[i])**2))),base=Math.sqrt(V.mean(Y.map(y=>y*y)));return{sl,rmse,base,d:rmse-base}}
function bets(pr,target,th){const u=[];for(const x of pr){const v=V.clip(x.p);if(Math.abs(v)<th)continue;u.push(V.settle(v>0?1:-1,x.r[target]).units)}
 const [lo,hi]=V.bootRoi(u,1000);return{n:u.length,roi:u.length?V.mean(u):null,lo,hi}}

function main(){const {rows,F}=V.loadData(),L=[],t0=Date.now();
 const seasons=[...new Set(rows.map(r=>r.season))].sort(),tests=seasons.filter(s=>s>=V.FIRST_TEST&&s<V.LIVE_SEASON);
 const SK=[...F.SPREAD,...F.CONTEXT],TK=[...F.TOTAL,...F.CONTEXT];
 L.push('# NBA v1 exploration','',`Run ${new Date().toISOString().slice(0,16)}Z. Test seasons: ${tests.join(', ')} (season = the year it starts). ${rows.filter(r=>tests.includes(r.season)).length} test games. **Everything here is exploration**: many tests, so a single p < 0.05 means little. Benjamini-Hochberg q < 0.10 marks what is worth a pre-registered follow-up.`,'');

 // 1. single features
 L.push('## 1. Each feature alone','','Ridge on one feature, walk-forward. Slope = what happened beyond the line, per point of the feature\'s predicted correction.','','| Market | Feature | Slope (95% CI) | p (one-sided) | BH q | RMSE change |','|---|---|---|---|---|---|');
 const single=[];for(const [mk,keys,tg] of[['spread',F.SPREAD,'ys'],['total',F.TOTAL,'yt']])for(const k of keys){const sc=score(walk(rows,[k],tg,{tests}),tg);single.push({mk,k,sc,p:sc.sl?sc.sl.p:1})}
 const q1=bh(single.map(x=>x.p));single.forEach((x,i)=>x.q=q1[i]);
 for(const x of single.sort((a,b)=>a.p-b.p))L.push(`| ${x.mk} | ${x.k} | ${x.sc.sl?f2(x.sc.sl.b,3)+' ('+f2(x.sc.sl.lo,3)+' to '+f2(x.sc.sl.hi,3)+')':'-'} | ${f2(x.p,4)} | ${f2(x.q,3)}${x.q<0.1?' **':''} | ${f2(x.sc.d,4)} |`);
 L.push('');

 // 2. ablation
 L.push('## 2. Drop one feature group','','Full ridge model vs the same model without one group. A group that carries signal makes the slope fall and the RMSE rise when it is dropped.','','| Market | Without | Slope (95% CI) | RMSE vs line |','|---|---|---|---|');
 for(const [mk,keys,tg] of[['spread',SK,'ys'],['total',TK,'yt']]){const full=score(walk(rows,keys,tg,{tests}),tg);L.push(`| ${mk} | (nothing: full model) | ${f2(full.sl.b,3)} (${f2(full.sl.lo,3)} to ${f2(full.sl.hi,3)}) | ${f2(full.d,4)} |`);
  for(const [g,gk] of Object.entries(GROUPS)){const ks=keys.filter(k=>!gk.includes(k));if(ks.length===keys.length)continue;const sc=score(walk(rows,ks,tg,{tests}),tg);
   L.push(`| ${mk} | ${g} | ${sc.sl?f2(sc.sl.b,3)+' ('+f2(sc.sl.lo,3)+' to '+f2(sc.sl.hi,3)+')':'-'} | ${f2(sc.d,4)} |`)}}
 L.push('');

 // 3. threshold sweep
 L.push('## 3. Threshold sweep (ridge and ridge from the starting weights)','','| Market | Model | Min correction | Bets | ROI (95% CI) |','|---|---|---|---|---|');
 const cache={};for(const [mk,keys,tg,pr] of[['spread',SK,'ys',V.PRIORS.spread],['total',TK,'yt',V.PRIORS.total]])for(const m of['ridge','ridge_prior']){const p=walk(rows,keys,tg,{tests,prior:m==='ridge_prior'?pr:null});cache[mk+m]=p;
  for(const th of[0.5,1,1.5,2,3]){const b=bets(p,tg,th);L.push(`| ${mk} | ${m} | ${th} | ${b.n} | ${pct(b.roi)} (${pct(b.lo)} to ${pct(b.hi)}) |`)}}
 L.push('');

 // 4. subsets (ridge_prior, 1.5 / 2.0)
 L.push('## 4. Subsets (ridge from the starting weights)','','| Market | Subset | Games | Slope (95% CI) | Bets | ROI |','|---|---|---|---|---|---|');
 const SUB={'regular season':r=>!r.x.postseason,'playoffs and play-in':r=>!!r.x.postseason,'first 10 games':r=>!!r.x.early_season,'after game 10':r=>!r.x.early_season,
  'spread 7+ either way':r=>Math.abs(r.spread)>=7,'spread under 7':r=>Math.abs(r.spread)<7,'a team on a back-to-back':r=>r.x.b2b_count>0,'after Feb 15 (tanking season)':r=>r.kickoff_utc.slice(5,10)>='02-15'&&r.kickoff_utc.slice(5,10)<'07-01'};
 for(const [mk,tg,th] of[['spread','ys',1.5],['total','yt',2]])for(const [name,fn] of Object.entries(SUB)){const p=cache[mk+'ridge_prior'].filter(x=>fn(x.r));if(p.length<50)continue;const sc=score(p,tg),b=bets(p,tg,th);
  L.push(`| ${mk} | ${name} | ${p.length} | ${sc.sl?f2(sc.sl.b,3)+' ('+f2(sc.sl.lo,3)+' to '+f2(sc.sl.hi,3)+')':'-'} | ${b.n} | ${pct(b.roi)} |`)}
 L.push('');

 // 5. simple market biases (all seasons with lines, 2016 on; no model)
 L.push('## 5. Simple market biases, no model (every season with lines)','','Cover rate of one fixed side; 52.4% is break-even at -110. Pushes left out. p is two-sided against 50%.','','| Bet | Games | Cover % | p | BH q |','|---|---|---|---|---|');
 const all=rows.filter(r=>r.season<V.LIVE_SEASON),bias=[];
 const side=(name,filter,val)=>{let w=0,n=0;for(const r of all.filter(filter)){const v=val(r);if(v===0)continue;n++;if(v>0)w++}const b=binom(w,n);if(b)bias.push({name,n,p:b.p,pv:twoSided(b.z)})};
 side('home, every game',()=>true,r=>r.ys);
 for(const [lo,hi] of[[0,3],[3,7],[7,11],[11,99]]){side(`favorite, spread ${lo} to ${hi}`,r=>Math.abs(r.spread)>=lo&&Math.abs(r.spread)<hi&&r.spread!==0,r=>r.spread<0?r.ys:-r.ys);}
 side('home underdog',r=>r.spread>0,r=>r.ys);side('road underdog',r=>r.spread<0,r=>-r.ys);
 side('over, every game',()=>true,r=>r.yt);
 for(const [lo,hi] of[[0,210],[210,220],[220,230],[230,240],[240,999]])side(`over, total ${lo} to ${hi}`,r=>r.total>=lo&&r.total<hi,r=>r.yt);
 side('over, a team on a back-to-back',r=>r.x.b2b_count>0,r=>r.yt);side('over, playoffs',r=>!!r.x.postseason,r=>r.yt);
 side('home, a visitor on a back-to-back',r=>r.x.b2b_away>0&&!r.x.b2b_home,r=>r.ys);side('home, home team on a back-to-back',r=>r.x.b2b_home>0&&!r.x.b2b_away,r=>r.ys);
 for(const s of seasons.filter(s=>s<V.LIVE_SEASON)){side(`home, ${s}-${String(s+1).slice(2)}`,r=>r.season===s,r=>r.ys);side(`over, ${s}-${String(s+1).slice(2)}`,r=>r.season===s,r=>r.yt)}
 const q5=bh(bias.map(b=>b.pv));bias.forEach((b,i)=>L.push(`| ${b.name} | ${b.n} | ${(100*b.p).toFixed(1)} | ${f2(b.pv,4)} | ${f2(q5[i],3)}${q5[i]<0.1?' **':''} |`));
 L.push('','A fixed side needs more than 52.4% to make money, and a "bias" that appears in one season and not the next is noise.','');
 L.push(`_Took ${((Date.now()-t0)/1000).toFixed(0)}s._`);
 const out=path.join(__dirname,'results','nba-v1-explore.md');fs.writeFileSync(out,L.join('\n')+'\n');console.log(L.join('\n'))}
if(require.main===module)main();
