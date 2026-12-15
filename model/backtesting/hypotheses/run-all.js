#!/usr/bin/env node
// Run ALL hypothesis tests at once, print every HYPnnn=1/0, rebuild the big report.
// cd ~/Documents/SportbettingAlgo && node model/backtesting/hypotheses/run-all.js
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const dir=__dirname,root=path.join(dir,'..','..','..');
const scripts=fs.readdirSync(dir).filter(f=>/^h-nba-.*\.js$/.test(f)).sort();
const verdicts={};
for(const s of scripts){
  console.log(`\n===== ${s} =====`);
  try{const out=execFileSync('node',[path.join(dir,s)],{cwd:root,encoding:'utf8'});
    console.log(out.trim());
    for(const m of out.matchAll(/HYP(\d+)=([01])/g))verdicts[m[1]]=m[2];
  }catch(e){console.log('FAILED:',s,String(e.stdout||e.message).slice(0,500))}}
try{execFileSync('node',[path.join(dir,'build-report.js')],{cwd:root,encoding:'utf8'})}catch(e){}
const ids=Object.keys(verdicts).sort();
console.log(`\n===== SUMMARY: ${ids.filter(i=>verdicts[i]==='1').length}/${ids.length} passed =====`);
console.log(ids.map(i=>`HYP${i}=${verdicts[i]}`).join('  '));
