#!/usr/bin/env node
// Paper-track H-NBA-270 fitted totals formula. Logs bets at opening total when |correction|>=2,
// settles CLV + result when closing line/score known. Append-only Logs/paper-nba-fitted.jsonl
// Run daily: cd ~/Documents/SportbettingAlgo && node tools/paper-nba-fitted.js
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../model/build/common.js');
const W={pace_dev:0.214,eff_total_gap:0.176,b2b_count:-0.051,luck3_sum:-0.102,ou10_sum:0.072,ftr_sum_z:-0.106,alt_game:0.160,missing_sum:-0.676,tank_sum:0.529};
const THRESH=2,log=path.join(__dirname,'..','Logs','paper-nba-fitted.jsonl');
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
if(fs.existsSync(of))for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
 const to=C.num(o.total_open),tc=C.num(o.total_close);
 if(C.ok(to)&&to>=150)opens.set(o.game_id,{to,tc})}
const seen=new Set();
if(fs.existsSync(log))for(const l of fs.readFileSync(log,'utf8').split('\n')){if(!l)continue;
 try{seen.add(JSON.parse(l).game_id)}catch{}}
let added=0,settled=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){
 const g=games.get(r.game_id),o=opens.get(r.game_id);if(!g||!o)continue;
 const x={};for(const k in W)x[k]=C.num(r[k])||0;x.eff_total_gap+=C.num(g.total_line)-o.to;
 const corr=Object.keys(W).reduce((s,k)=>s+W[k]*x[k],0);
 if(Math.abs(corr)<THRESH)continue;
 const side=corr>0?'over':'under';
 const clv=C.ok(o.tc)?(side==='over'?o.tc-o.to:o.to-o.tc):null;
 const pts=C.num(g.total_points);
 const result=g.completed==='true'&&C.ok(pts)?(side==='over'?pts-o.to:o.to-pts):null;
 const rec={game_id:r.game_id,logged:new Date().toISOString(),side,open_total:o.to,
  correction:+corr.toFixed(2),close_total:C.ok(o.tc)?o.tc:null,clv:clv===null?null:+clv.toFixed(2),
  points:C.ok(pts)?pts:null,result:result===null?null:(result>0?'win':result<0?'loss':'push')};
 if(!seen.has(r.game_id)){fs.mkdirSync(path.dirname(log),{recursive:true});
  fs.appendFileSync(log,JSON.stringify(rec)+'\n');added++}
 if(rec.result)settled.push(rec)}
const clvs=settled.filter(r=>r.clv!==null).map(r=>r.clv);
const wins=settled.filter(r=>r.result==='win').length;
console.log(`paper H-NBA-270: +${added} new bets logged; settled ${settled.length}, wins ${wins} (${settled.length?(100*wins/settled.length).toFixed(1):0}%), mean CLV ${clvs.length?(clvs.reduce((a,b)=>a+b,0)/clvs.length).toFixed(2):'-'} pts`);
console.log('log:',log);
