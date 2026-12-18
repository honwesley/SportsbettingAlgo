#!/usr/bin/env node
// Sports Algo: D (Reset-Line Gap) at each break (after Q1, halftime, after Q3), ROI by minimum gap (Wesley 2026-12-18), for the Building Site's Information
// page (gap-roi/index.html). For each break and each x from 1.5 to 10: every break whose Kalshi main line sat x+ points off the
// reset line, one contract on the side D takes (Under when the line is above the reset, Over when below), at the real
// order book ~90 s after the quarter (5 min at halftime) with the Robinhood fee. Source: model/intra-game/results/kalshi-breaks.json.
//   node tools/gap-roi.js            -> gap-roi/data.js
//   node tools/gap-roi.js --reverse  -> gap-roi-reverse/data.js: the opposite side (Over when the line is above the reset, Under when below), same prices and fee
'use strict';
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..');
const L=require(path.join(ROOT,'model/combined/lib.js')),KB=JSON.parse(fs.readFileSync(path.join(ROOT,'model/intra-game/results/kalshi-breaks.json'),'utf8'));
const REV=process.argv.includes('--reverse'),OUT=REV?'gap-roi-reverse':'gap-roi';
const bets=[];for(const r of KB){if(![1,2,3].includes(r.k))continue;const m=r.quotes.find(x=>x[0]===r.main);if(!m)continue;const side=(r.gap>0?-1:1)*(REV?-1:1),price=side>0?m[2]:1-m[1];
 if(!(price>.02&&price<.98)||r.F===r.main)continue;bets.push({k:r.k,gap:Math.abs(r.gap),season:r.season,win:side>0?r.F>r.main:r.F<r.main,cost:price+L.rhFee(price)})}
const r4=v=>Math.round(v*1e4)/1e4,sum=B=>{const n=B.length,w=B.filter(b=>b.win).length,c=B.reduce((s,b)=>s+b.cost,0),p=B.reduce((s,b)=>s+(b.win?1:0)-b.cost,0);return{n,w,win:n?r4(w/n):null,cost:n?r4(c/n):null,roi:c?r4(p/c):null}};
const seasons=[...new Set(bets.map(b=>b.season))].sort(),STAGES={1:'endQ1',2:'halftime',3:'endQ3'},stages={};
for(const k of[1,2,3]){const rows=[];for(let t=1.5;t<=10.001;t+=.5){const B=bets.filter(b=>b.k===k&&b.gap>=t);rows.push({x:t,...sum(B),bySeason:Object.fromEntries(seasons.map(s=>[s,sum(B.filter(b=>b.season===s))]))})}stages[STAGES[k]]=rows}
const rows=stages.endQ3;
const dates=KB.map(r=>r.date).sort();
const out={built:new Date().toISOString(),from:dates[0],to:dates[dates.length-1],seasons,reverse:REV,note:(REV?'One contract per break on the side against D (Over when the line is above the reset, Under when below),':'One contract per break on the side D takes,')+' Kalshi order book ~90 s after the quarter (5 min at halftime), Robinhood fee included. ROI = profit / money paid. D\'s live rule: 4+ after Q1, 3+ at halftime and after Q3.',rule:{endQ1:4,halftime:3,endQ3:3},stages,rows};
fs.mkdirSync(path.join(ROOT,OUT),{recursive:true});fs.writeFileSync(path.join(ROOT,OUT,'data.js'),'// built by tools/gap-roi.js · do not edit by hand\nconst GAP_ROI='+JSON.stringify(out,null,1)+';\nif(typeof module!==\'undefined\')module.exports=GAP_ROI;\n');
for(const[k,R]of Object.entries(stages)){console.log(k);console.table(R.filter(r=>r.n).map(r=>({'gap >=':r.x,bets:r.n,won:r.w,'win %':r.win==null?'-':(r.win*100).toFixed(1),'avg cost':r.cost==null?'-':(r.cost*100).toFixed(1),ROI:r.roi==null?'-':(r.roi*100).toFixed(1)+'%'})))}
