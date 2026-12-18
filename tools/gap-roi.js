#!/usr/bin/env node
// Sports Algo: D (Reset-Line Gap) after Q3, ROI by minimum gap (Wesley 2026-12-18), for the Building Site's Information
// page (gap-roi/index.html). For each x from 1.5 to 10: every after-Q3 break whose Kalshi main line sat x+ points off the
// reset line, one contract on the side D takes (Under when the line is above the reset, Over when below), at the real
// order book ~90 s after Q3 with the Robinhood fee. Source: model/intra-game/results/kalshi-breaks.json.
//   node tools/gap-roi.js     -> gap-roi/data.js
'use strict';
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..');
const L=require(path.join(ROOT,'model/combined/lib.js')),KB=JSON.parse(fs.readFileSync(path.join(ROOT,'model/intra-game/results/kalshi-breaks.json'),'utf8'));
const bets=[];for(const r of KB){if(r.k!==3)continue;const m=r.quotes.find(x=>x[0]===r.main);if(!m)continue;const side=r.gap>0?-1:1,price=side>0?m[2]:1-m[1];
 if(!(price>.02&&price<.98)||r.F===r.main)continue;bets.push({gap:Math.abs(r.gap),season:r.season,win:side>0?r.F>r.main:r.F<r.main,cost:price+L.rhFee(price)})}
const r4=v=>Math.round(v*1e4)/1e4,sum=B=>{const n=B.length,w=B.filter(b=>b.win).length,c=B.reduce((s,b)=>s+b.cost,0),p=B.reduce((s,b)=>s+(b.win?1:0)-b.cost,0);return{n,w,win:n?r4(w/n):null,cost:n?r4(c/n):null,roi:c?r4(p/c):null}};
const seasons=[...new Set(bets.map(b=>b.season))].sort(),rows=[];
for(let t=1.5;t<=10.001;t+=.5){const B=bets.filter(b=>b.gap>=t);rows.push({x:t,...sum(B),bySeason:Object.fromEntries(seasons.map(s=>[s,sum(B.filter(b=>b.season===s))]))})}
const dates=KB.map(r=>r.date).sort();
const out={built:new Date().toISOString(),from:dates[0],to:dates[dates.length-1],seasons,note:'One contract per break on the side D takes, Kalshi order book ~90 s after Q3, Robinhood fee included. ROI = profit / money paid.',rows};
fs.writeFileSync(path.join(ROOT,'gap-roi','data.js'),'// built by tools/gap-roi.js · do not edit by hand\nconst GAP_ROI='+JSON.stringify(out,null,1)+';\nif(typeof module!==\'undefined\')module.exports=GAP_ROI;\n');
console.table(rows.map(r=>({'gap >=':r.x,bets:r.n,won:r.w,'win %':r.win==null?'-':(r.win*100).toFixed(1),'avg cost':r.cost==null?'-':(r.cost*100).toFixed(1),ROI:r.roi==null?'-':(r.roi*100).toFixed(1)+'%'})));
