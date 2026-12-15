#!/usr/bin/env node
// Bucket by halftime margin; 2H/Q3/Q4 vs 1H pace projection (=half_total).
// Run after build-quarter-data.js: node model/intra-game/analyze-blowout.js
'use strict';
const fs=require('fs'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'quarters.csv');
const lines=fs.readFileSync(file,'utf8').trim().split('\n');
const h=lines[0].split(','),idx=n=>h.indexOf(n);
const buckets=[['0-5',0,5],['6-10',6,10],['11-15',11,15],['16-20',16,20],['21+',21,999]];
const agg={};buckets.forEach(([k])=>agg[k]={n:0,half:0,q3:0,q4:0,sh:0,sm:0,smn:0,under:0});
for(let i=1;i<lines.length;i++){const c=lines[i].split(',');
 const m=+c[idx('half_margin_abs')],half=+c[idx('half_total')],sh=+c[idx('second_half_total')];
 const b=buckets.find(([,lo,hi])=>m>=lo&&m<=hi);if(!b||!isFinite(half))continue;
 const a=agg[b[0]];a.n++;a.half+=half;a.q3+=+c[idx('q3_total')];a.q4+=+c[idx('q4_total')];
 a.sh+=sh;if(sh<half)a.under++;
 const sm=parseFloat(c[idx('starter_min_mean')]);if(isFinite(sm)){a.sm+=sm;a.smn++}}
console.log('Halftime margin bucket | n | 1H total | Q3 | Q4 | 2H total | 2H-1H (vs pace proj) | %2H<1H | starter min mean');
for(const[k]of buckets){const a=agg[k];if(!a.n)continue;const d=v=>(v/a.n).toFixed(1);
 console.log(`${k} | ${a.n} | ${d(a.half)} | ${d(a.q3)} | ${d(a.q4)} | ${d(a.sh)} | ${((a.sh-a.half)/a.n).toFixed(2)} | ${(100*a.under/a.n).toFixed(1)}% | ${a.smn?(a.sm/a.smn).toFixed(1):'n/a'}`)}
console.log('\nRead: H1 supported if 2H-1H increasingly negative with margin;');
console.log('H2 if starter minutes fall with margin; H5 if 0-5 bucket 2H-1H >= others (fouling).');
console.log('Descriptive only — live edge needs 2H line/CLV test, paper only.');
