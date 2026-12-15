#!/usr/bin/env node
// Weight verification for H-NBA-001 formula:
// 1) Regress open-to-close total move on each feature: slope = market's implied weight.
// 2) Ridge-fit all weights on earlier seasons, test CLV on later seasons vs hand-set priors.
// 3) Threshold sweep 1.0/1.5/2.0/2.5/3.0.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const PRIORS={pace_dev:0.3,eff_total_gap:0.05,b2b_count:-0.4,luck3_sum:-0.15,ou10_sum:-0.05,ftr_sum_z:0.2,alt_game:0.3,missing_sum:-0.3,tank_sum:0.5};
const KEYS=Object.keys(PRIORS),mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
 const to=C.num(o.total_open),tc=C.num(o.total_close);
 if(C.ok(to)&&C.ok(tc)&&Math.abs(to-tc)<=10&&to>=150)opens.set(o.game_id,{to,tc})}
const rows=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(r.game_id),o=opens.get(r.game_id);
 if(!g||!o||g.completed!=='true')continue;const x={};for(const k of KEYS)x[k]=C.num(r[k])||0;
 x.eff_total_gap+=C.num(g.total_line)-o.to;
 rows.push({season:+g.season,x,move:o.tc-o.to})}
console.log(`games with opens: ${rows.length}`);
// 1) implied weights
console.log('\nfeature          prior   implied slope (move per unit)');
for(const k of KEYS){const xs=rows.map(r=>r.x[k]),ys=rows.map(r=>r.move),mx=mean(xs),my=mean(ys);
 let sxy=0,sxx=0;for(let i=0;i<xs.length;i++){sxy+=(xs[i]-mx)*(ys[i]-my);sxx+=(xs[i]-mx)**2}
 console.log(k.padEnd(16),String(PRIORS[k]).padStart(6),(sxx?(sxy/sxx):0).toFixed(3).padStart(10))}
// 2) ridge walk-forward: fit <=2024, test 2025-2026
function ridge(train,lambda=10){const n=KEYS.length;let A=Array.from({length:n},()=>Array(n).fill(0)),b=Array(n).fill(0);
 for(const r of train){const x=KEYS.map(k=>r.x[k]);for(let i=0;i<n;i++){b[i]+=x[i]*r.move;for(let j=0;j<n;j++)A[i][j]+=x[i]*x[j]}}
 for(let i=0;i<n;i++)A[i][i]+=lambda;
 // gaussian elimination
 for(let i=0;i<n;i++){let p=i;for(let r2=i;r2<n;r2++)if(Math.abs(A[r2][i])>Math.abs(A[p][i]))p=r2;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let r2=0;r2<n;r2++){if(r2===i)continue;const f=A[r2][i]/A[i][i];for(let c=i;c<n;c++)A[r2][c]-=f*A[i][c];b[r2]-=f*b[i]}}
 return KEYS.map((k,i)=>b[i]/A[i][i])}
const train=rows.filter(r=>r.season<=2024),test=rows.filter(r=>r.season>=2025);
const w=ridge(train);
console.log('\nfitted weights (train <=2024):');KEYS.forEach((k,i)=>console.log(k.padEnd(16),'prior',String(PRIORS[k]).padStart(6),'fitted',w[i].toFixed(3).padStart(8)));
function clv(rs,weights,thresh){const bets=rs.map(r=>({c:KEYS.reduce((s,k,i)=>s+weights[i]*r.x[k],0),m:r.move})).filter(b=>Math.abs(b.c)>=thresh);
 return{n:bets.length,clv:bets.length?mean(bets.map(b=>Math.sign(b.c)*b.m)):0}}
const priorW=KEYS.map(k=>PRIORS[k]);
for(const th of[1,1.5,2,2.5,3]){const a=clv(test,priorW,th),b=clv(test,w,th);
 console.log(`threshold ${th}: priors CLV ${a.clv.toFixed(2)} (n=${a.n}) | fitted CLV ${b.clv.toFixed(2)} (n=${b.n})`)}
const a2=clv(test,priorW,2),b2=clv(test,w,2);
const verdict=b2.clv>a2.clv+0.1?'Confirmed':b2.clv<a2.clv-0.1?'Rejected':'Inconclusive';
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'H-NBA-115.md'),
`# H-NBA-115 — Fitted weights beat hand-set weights\n\n**Claim:** ridge-fitted totals weights beat priors CLV out-of-sample.\n\n**Data:** train ${train.length} games (<=2024), test ${test.length} games (2025-2026). At threshold 2: priors CLV ${a2.clv.toFixed(2)} (n=${a2.n}), fitted CLV ${b2.clv.toFixed(2)} (n=${b2.n}).\n\n**Verdict: ${verdict}.**\n`);
console.log(`\nHYP115=${verdict==='Confirmed'?1:0}`);
