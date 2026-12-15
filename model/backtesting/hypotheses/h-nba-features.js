#!/usr/bin/env node
// H-NBA-011..019: each ingredient of the H-NBA-001 totals formula, tested alone.
// Signed feature (sign = formula weight) vs open-to-close total movement: slope > 0 means the
// ingredient points the right way. Also CLV when its contribution |w*x| >= 0.5 pts.
// One tiny report per feature in results/hypotheses/. Run from repo root.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const FEATS=[['pace_dev',0.3],['eff_total_gap',0.05],['b2b_count',-0.4],['luck3_sum',-0.15],['ou10_sum',-0.05],['ftr_sum_z',0.2],['alt_game',0.3],['missing_sum',-0.3],['tank_sum',0.5]];
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function slopeCI(x,y){const mx=mean(x),my=mean(y);let sxy=0,sxx=0;for(let i=0;i<x.length;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2}
  const b=sxx?sxy/sxx:0;const resid=y.map((v,i)=>v-(my+b*(x[i]-mx)));const s2=resid.reduce((a,v)=>a+v*v,0)/Math.max(1,x.length-2);
  const se=sxx?Math.sqrt(s2/sxx):0;return{b,lo:b-1.96*se,hi:b+1.96*se}}
function load(){
  const games=new Map(C.readGames(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
  const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
  if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
    const to=C.num(o.total_open),tc=C.num(o.total_close);
    if(![to,tc].every(C.ok)||Math.abs(to-tc)>10||to<150)continue;opens.set(o.game_id,{total:to,totalClose:tc})}
  const rows=[];
  for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(r.game_id),open=opens.get(r.game_id);
    if(!g||!open||!g.completed)continue;const x={};for(const[k]of FEATS)x[k]=C.num(r[k])||0;
    x.eff_total_gap=x.eff_total_gap+g.total_line-open.total;
    rows.push({season:g.season,move:open.totalClose-open.total,x})}
  return rows}
const rows=load(),out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
FEATS.forEach(([k,w],i)=>{
  const id='H-NBA-'+String(11+i).padStart(3,'0'),sgn=Math.sign(w);
  const xs=rows.map(r=>sgn*r.x[k]),ys=rows.map(r=>r.move),s=slopeCI(xs,ys); // signed feature vs raw move: slope>0 = ingredient points the right way
  const bets=rows.filter(r=>Math.abs(w*r.x[k])>=0.5);
  const clv=bets.map(r=>Math.sign(w*r.x[k])*r.move),mu=mean(clv);
  const verdict=s.lo>0?'Confirmed':s.hi<=0?'Rejected':'Inconclusive';
  const f3=v=>isFinite(v)?v.toFixed(3):'-',f2=v=>isFinite(v)?v.toFixed(2):'-';
  const seasons=[...new Set(rows.map(r=>r.season))].sort();
  const L=[`# ${id} — Single feature: ${k} (H-NBA-001 weight ${w})`,'',
   `**Claim:** ${k} alone, signed by its formula weight, predicts open-to-close total movement (slope > 0).`,
   `**Data:** ${rows.length} games with opening+closing totals (${seasons[0]}–${seasons[seasons.length-1]}).`,
   `**Result:** slope **${f3(s.b)}** (95% CI ${f3(s.lo)} to ${f3(s.hi)}); when its contribution was >= 0.5 pts (${bets.length} bets), mean CLV ${f2(mu)} pts.`,
   '',`**Verdict: ${verdict}.**`,verdict==='Confirmed'?'Ingredient points the right way; weight size is a separate hypothesis.':
   verdict==='Rejected'?'Ingredient points the wrong way or not at all; candidate to drop or flip in a new hypothesis.':
   'Cannot tell yet; ingredient stays unproven.',
   '',`Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-features.js`];
  fs.writeFileSync(path.join(out,id+'.md'),L.join('\n')+'\n');
  console.log(`${id} ${k}: slope ${f3(s.b)} (${f3(s.lo)} to ${f3(s.hi)}), bets ${bets.length}, CLV ${f2(mu)} -> ${verdict}`);
  console.log(`HYP${id.slice(6)}=${verdict==='Confirmed'?1:0}`)});
