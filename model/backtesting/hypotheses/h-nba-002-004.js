#!/usr/bin/env node
// H-NBA-002 rest advantage ATS, H-NBA-003 B2B under, H-NBA-004 pace interaction vs pace sum.
// All seasons, tiny report each, HYPnnn=1/0. Run from repo root.
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).filter(g=>g.completed==='true'||g.completed===true)
  .sort((a,b)=>String(a.kickoff_utc||a.date).localeCompare(String(b.kickoff_utc||b.date)));
const feats=new Map(C.readCsv(path.join(C.DATA,'features/nba.csv')).map(r=>[r.game_id,r]));
// rest days per team from schedule
const last=new Map(),rows=[];
for(const g of games){
  const t=Date.parse(g.kickoff_utc||g.date),H=g.home_id||g.home_team_id,A=g.away_id||g.away_team_id;
  const restH=last.has(H)?(t-last.get(H))/864e5:9,restA=last.has(A)?(t-last.get(A))/864e5:9;
  last.set(H,t);last.set(A,t);
  const f=feats.get(g.game_id)||{};
  rows.push({season:g.season,margin:C.num(g.margin_home),points:C.num(g.total_points),
    spread:C.num(g.spread_home),total:C.num(g.total_line),restH,restA,
    b2b:C.num(f.b2b_count)||0,paceDev:C.num(f.pace_dev)||0})}
const out=path.join(__dirname,'..','results','hypotheses');fs.mkdirSync(out,{recursive:true});
function report(id,title,claim,lines,verdict){
  const L=[`# ${id} — ${title}`,'',`**Claim:** ${claim}`,'',...lines,'',`**Verdict: ${verdict}.**`,'',
   `Run ${new Date().toISOString().slice(0,16)}Z by model/backtesting/hypotheses/h-nba-002-004.js`];
  fs.writeFileSync(path.join(out,id+'.md'),L.join('\n')+'\n');
  console.log(L.join('\n'));console.log(`HYP${id.slice(6)}=${verdict==='Confirmed'?1:0}\n`)}
const pct=v=>(100*v).toFixed(1)+'%';
function coverStats(bets){ // bets: signed margin vs line, >0 cover
  const w=bets.filter(x=>x>0).length,l=bets.filter(x=>x<0).length;
  return{n:bets.length,rate:(w+0.5*(bets.length-w-l))/Math.max(1,bets.length)}}
// 002: rest advantage >=2 days, bet rested team ATS at close. spread_line = home spread (negative = home fav)
{const bets=[],byS={};
 for(const r of rows){if(!C.ok(r.spread))continue;const d=r.restH-r.restA;
   if(Math.abs(d)>=2){const homeCover=r.margin+r.spread;const v=d>0?homeCover:-homeCover;bets.push(v);
     (byS[r.season]=byS[r.season]||[]).push(v)}}
 const s=coverStats(bets),verdict=s.rate>=0.525?'Confirmed':s.rate<=0.50?'Rejected':'Inconclusive';
 report('H-NBA-002','Rest advantage moves the spread','Team with 2+ more rest days covers closing spread >=52.5%.',
  [`**Data:** ${rows.length} games, all seasons. Bets: ${s.n}. Cover rate: **${pct(s.rate)}** (52.4% breaks even).`,'',
   'Every season:',...Object.keys(byS).sort().map(k=>{const q=coverStats(byS[k]);return `- ${k}: ${q.n} bets, cover ${pct(q.rate)}`})],verdict)}
// 003: at least one B2B team -> under closing total
{const bets=[],byS={};
 for(const r of rows){if(!C.ok(r.total)||r.b2b<1)continue;const v=r.total-r.points;bets.push(v);
   (byS[r.season]=byS[r.season]||[]).push(v)}
 const s=coverStats(bets),verdict=s.rate>=0.525?'Confirmed':s.rate<=0.50?'Rejected':'Inconclusive';
 report('H-NBA-003','Back-to-back teams score less','Games with a B2B team go under closing total >=52.5%.',
  [`**Data:** ${rows.length} games, all seasons. Bets: ${s.n}. Under rate: **${pct(s.rate)}** (52.4% breaks even).`,'',
   'Every season:',...Object.keys(byS).sort().map(k=>{const q=coverStats(byS[k]);return `- ${k}: ${q.n} bets, under ${pct(q.rate)}`})],verdict)}
// 004: pace interaction: |pace_dev| large both ways -> total error; compare MAE of total line when pace_dev extreme vs correction 0.3*pace_dev (from H-NBA-001) — interaction proxy: squared pace term improves prediction
{const rs=rows.filter(r=>C.ok(r.total));
 const mae=f=>mean(rs.map(r=>Math.abs(r.points-(r.total+f(r)))));
 const base=mae(()=>0),lin=mae(r=>0.3*r.paceDev),quad=mae(r=>0.3*r.paceDev+0.02*r.paceDev*Math.abs(r.paceDev));
 const gain=lin-quad,verdict=gain>=0.05?'Confirmed':gain<=-0.05?'Rejected':'Inconclusive';
 report('H-NBA-004','Pace interaction beats pace sum','Adding a pace-interaction (squared) term to the totals correction lowers prediction error.',
  [`**Data:** ${rs.length} games, all seasons. MAE vs closing total: line alone ${base.toFixed(2)}, +linear pace ${lin.toFixed(2)}, +interaction ${quad.toFixed(2)} pts. Interaction gain: **${gain.toFixed(3)} pts**.`],verdict)}
