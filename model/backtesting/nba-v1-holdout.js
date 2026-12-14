// NBA v1 holdout confirmation on 2026-27 at the opening line. Run: node model/backtesting/nba-v1-holdout.js
// Pre-registered (written 2026-12-14 ~20:55Z, before looking at any 2026-27 open-line result):
// Holdout = 2026-27 games with a same-book opening line. Two tests, Holm-corrected, one-sided, primary metric mean CLV > 0:
//  T1 totals: Claude's starting total weights without missing_sum (live can't see who sits), bet at the open when |corr| >= 2.0
//  T2 spreads: frozen ridge spread model (model/nba/nba-v1-model.json, trained 2016-2025), corrected at the open, |corr| >= 1.5
const V=require('./nba-v1.js'),fs=require('fs');const {rows}=V.loadData();const M=JSON.parse(fs.readFileSync(require('path').join(__dirname,'..','nba','nba-v1-model.json')));
const H=rows.filter(r=>r.open&&r.season===2026);
const P=Object.assign({},V.PRIORS.total,{missing_sum:0});
const out=[];
for(const [name,mk,f] of[['T1 totals, starting weights','total',x=>Object.keys(P).reduce((a,k)=>a+P[k]*x[k],0)],['T2 spreads, frozen ridge','spread',x=>V.ridgeRaw(M.ridge.spread,x)]]){
 const clv=[],u=[];for(const r of H){const x=Object.assign({},r.x,{net_gap:r.x.net_gap-r.spread+r.open.spread,eff_total_gap:r.x.eff_total_gap+r.total-r.open.total});
  const v=Math.max(-4,Math.min(4,f(x)));if(Math.abs(v)<V.THRESH[mk])continue;const s=v>0?1:-1;
  clv.push(mk==='spread'?s*(r.open.spread-r.open.spreadClose):s*(r.open.totalClose-r.open.total));u.push(V.settle(s,mk==='spread'?r.margin+r.open.spread:r.points-r.open.total).units)}
 const n=clv.length,m=V.mean(clv),se=n>1?V.sd(clv)/Math.sqrt(n):NaN,z=m/se,p=n>1?1-0.5*(1+erf(z/Math.SQRT2)):1;
 out.push({name,n,m,lo:m-1.96*se,hi:m+1.96*se,pos:clv.filter(c=>c>0).length/n,roi:V.mean(u),p})}
function erf(x){const t=1/(1+0.3275911*Math.abs(x)),y=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return x>=0?y:-y}
const adj=V.holm(out.map(o=>o.p));out.forEach((o,i)=>console.log(`${o.name}: bets ${o.n}, mean CLV ${o.m.toFixed(2)} (${o.lo.toFixed(2)} to ${o.hi.toFixed(2)}), CLV>0 ${(100*o.pos).toFixed(0)}%, ROI at open ${(100*o.roi).toFixed(1)}%, p ${o.p.toFixed(4)}, Holm p ${adj[i].toFixed(4)}`));
console.log('holdout games with opens',H.length);
