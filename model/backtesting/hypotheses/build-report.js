#!/usr/bin/env node
// Accumulate every tiny hypothesis report into one big report:
// model/backtesting/results/hypotheses/NBA-HYPOTHESES-REPORT.md
// Run: cd ~/Documents/SportbettingAlgo && node model/backtesting/hypotheses/build-report.js
'use strict';
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','results','hypotheses');
const reg=JSON.parse(fs.readFileSync(path.join(__dirname,'registry.json'),'utf8'));
const L=['# NBA hypotheses — accumulated report','','One section per hypothesis, in ID order. Only Confirmed (HYPnnn=1) enter the model.','',
'| ID | In plain words | Verdict |','|---|---|---|'];
for(const h of reg.hypotheses)L.push(`| ${h.id} | ${h.plain||h.title} | ${h.status} |`);
L.push('');
for(const h of reg.hypotheses){const f=path.join(dir,h.id+'.md');
  L.push('---','',fs.existsSync(f)?fs.readFileSync(f,'utf8').trim():`# ${h.id} — ${h.title}\n\nNot tested yet. Status: ${h.status}.`,'')}
const out=path.join(dir,'NBA-HYPOTHESES-REPORT.md');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(out,L.join('\n')+'\n');console.log('wrote',out);
