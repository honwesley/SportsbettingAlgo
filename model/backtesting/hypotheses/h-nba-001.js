#!/usr/bin/env node
// H-NBA-001: prior-weight totals correction beats the opening total (CLV > 0).
// Frozen claim (registry.json, 2026-12-14): bet the prior-weight correction at the opening total
// when |correction| >= 2.0; endpoint = mean CLV in points (open -> close, same book).
// Confirmed: mean CLV >= 0.3 with 95% CI excluding 0. Rejected: CI entirely <= 0. Else Inconclusive.
// Run: cd ~/Documents/SportbettingAlgo && node model/backtesting/hypotheses/h-nba-001.js
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js'),F=require('../../features/nba.js');
const PRIORS={pace_dev:0.3,eff_total_gap:0.05,b2b_count:-0.4,luck3_sum:-0.15,ou10_sum:-0.05,ftr_sum_z:0.2,alt_game:0.3,missing_sum:-0.3,tank_sum:0.5,postseason:0,neutral:0,early_season:0};
const THRESH=2.0,MIN_EFFECT=0.3;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))||0};
function load(){
  const games=new Map(C.readGames(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
  const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
  if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
    const to=C.num(o.total_open),tc=C.num(o.total_close);
    if(![to,tc].every(C.ok)||Math.abs(to-tc)>10||to<150)continue;
    opens.set(o.game_id,{total:to,totalClose:tc,book:o.book})}
  const rows=[],all=[];
  const feat=C.readCsv(path.join(C.DATA,'features/nba.csv'));
  for(const r of feat){const g=games.get(r.game_id),open=opens.get(r.game_id);if(!g||!g.completed||!C.ok(g.total_line))continue;
    const xa={};for(const k of Object.keys(PRIORS))xa[k]=C.num(r[k])||0;
    all.push({season:g.season,points:g.total_points,close:g.total_line,corr:Object.keys(PRIORS).reduce((a,k)=>a+PRIORS[k]*xa[k],0)});
    if(!open)continue;
    const x={};for(const k of Object.keys(PRIORS))x[k]=C.num(r[k])||0;
    // eff_total_gap was built against the closing total; rebuild it against the open (same as nba-v1.js)
    x.eff_total_gap=x.eff_total_gap+g.total_line-open.total;
    rows.push({season:g.season,open,points:g.total_points,corr:Object.keys(PRIORS).reduce((a,k)=>a+PRIORS[k]*x[k],0)})}
  return{rows,all}}
function main(){
  const{rows,all}=load(),bets=rows.filter(r=>Math.abs(r.corr)>=THRESH).map(r=>{
    const s=r.corr>0?1:-1;return{season:r.season,clv:s*(r.open.totalClose-r.open.total),
      win:s*(r.points-r.open.total)>0?1:s*(r.points-r.open.total)<0?0:0.5}});
  const clv=bets.map(b=>b.clv),n=clv.length,mu=mean(clv),se=n>1?sd(clv)/Math.sqrt(n):0;
  const lo=mu-1.96*se,hi=mu+1.96*se;
  const verdict=n&&mu>=MIN_EFFECT&&lo>0?'Confirmed':n&&hi<=0?'Rejected':'Inconclusive';
  const bySeason={};for(const b of bets){bySeason[b.season]=bySeason[b.season]||[];bySeason[b.season].push(b.clv)}
  const f2=v=>isFinite(v)?v.toFixed(2):'-';
  const L=['# H-NBA-001 — Prior-weight totals correction beats the opening total','',
   `**Claim:** bet the unfitted prior-weight correction at the opening total when |correction| >= ${THRESH}; it predicts open-to-close movement (mean CLV > 0).`,
   `**Data:** ${rows.length} NBA games with a same-book opening+closing total (ESPN core odds, Betfair and >10-pt moves excluded); ${n} bets.`,
   `**Result:** mean CLV **${f2(mu)} pts** (95% CI ${f2(lo)} to ${f2(hi)}), CLV > 0 on ${n?(100*clv.filter(x=>x>0).length/n).toFixed(0):'-'}% of bets, win rate at the open ${n?(100*mean(bets.map(b=>b.win))).toFixed(1):'-'}%.`,
   '','By season:','',...Object.keys(bySeason).sort().map(s=>`- ${s}: n=${bySeason[s].length}, mean CLV ${f2(mean(bySeason[s]))}`),
   '',`**All seasons vs the closing line:** ${all.length} games (${Math.min(...all.map(r=>r.season))}–${Math.max(...all.map(r=>r.season))}); bets at |correction| >= ${THRESH}: ${all.filter(r=>Math.abs(r.corr)>=THRESH).length}, win rate ${(100*mean(all.filter(r=>Math.abs(r.corr)>=THRESH).map(r=>{const s=r.corr>0?1:-1;return s*(r.points-r.close)>0?1:s*(r.points-r.close)<0?0:0.5}))).toFixed(1)}% (52.4% breaks even at -110). Opening-line CLV above is the primary endpoint because opens only exist from 2023-24; this closing-line check covers every season.`,'',
   'Every season (closing line):','',
   ...[...new Set(all.map(r=>r.season))].sort().map(s=>{const rs=all.filter(r=>r.season===s),bs=rs.filter(r=>Math.abs(r.corr)>=THRESH);
     const w=bs.length?(100*mean(bs.map(r=>{const sg=r.corr>0?1:-1;return sg*(r.points-r.close)>0?1:sg*(r.points-r.close)<0?0:0.5}))).toFixed(1):'-';
     return `- ${s}: ${rs.length} games, ${bs.length} bets, win rate ${w}%`}),
   '',`**Verdict: ${verdict}.** Bar was mean CLV >= ${MIN_EFFECT} with CI excluding 0 (Confirmed) or CI entirely <= 0 (Rejected).`,
   verdict==='Confirmed'?'Enters the NBA model as a component; paper-track live before any edge claim.':
   verdict==='Rejected'?'Does not enter the model. Stays in the registry; do not retest without a new hypothesis ID.':
   'Not enough evidence either way. Waits for more forward/paper data; does not enter the model yet.',
   '',`Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-001.js`];
  const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'H-NBA-001.md'),L.join('\n')+'\n');
  console.log(L.join('\n'));console.log(`HYP001=${verdict==='Confirmed'?1:0}`)}
if(require.main===module)main();
module.exports={PRIORS,THRESH,MIN_EFFECT};
