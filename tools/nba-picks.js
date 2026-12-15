#!/usr/bin/env node
// Generate nba-picks.json (site root) from fitted totals formula for upcoming/recent NBA games.
// Run daily, then commit/push: cd ~/Documents/SportbettingAlgo && node tools/nba-picks.js
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../model/build/common.js');
const W={pace_dev:0.214,eff_total_gap:0.176,b2b_count:-0.051,luck3_sum:-0.102,ou10_sum:0.072,ftr_sum_z:-0.106,alt_game:0.160,missing_sum:-0.676,tank_sum:0.529};
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map(),sopens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
 const to=C.num(o.total_open);if(C.ok(to)&&to>=150)opens.set(o.game_id,to);const so=C.num(o.spread_open);if(C.ok(so))sopens.set(o.game_id,so)}
const picks={},cut=Date.now()-7*864e5;
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){
 const g=games.get(r.game_id),to=opens.get(r.game_id);if(!g||!to||new Date(g.kickoff_utc)<cut)continue;
 const x={};for(const k in W)x[k]=C.num(r[k])||0;x.eff_total_gap+=C.num(g.total_line)-to;
 const corr=Object.keys(W).reduce((s,k)=>s+W[k]*x[k],0);
 picks[String(r.game_id).replace(/^nba:/,'')]={side:corr>0?'over':'under',open_total:to,correction:+corr.toFixed(2),
  bet:Math.abs(corr)>=2,kickoff:g.kickoff_utc,
  spread_open:sopens.get(r.game_id)??null,
  spread_corr:+(-0.286*(C.num(r.rest_diff)||0)+0.771*(C.num(r.missing_diff)||0)+0.338*(C.num(r.missing_sum)||0)-0.165*(C.num(r.tank_sum)||0)).toFixed(2)}}
const out={generated:new Date().toISOString(),model:'H-NBA-270 fitted totals (paper)',picks};
fs.writeFileSync(path.join(__dirname,'..','nba-picks.json'),JSON.stringify(out,null,1));
console.log('nba-picks.json:',Object.keys(picks).length,'games,',Object.values(picks).filter(p=>p.bet).length,'paper bets');
