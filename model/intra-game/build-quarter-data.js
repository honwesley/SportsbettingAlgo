#!/usr/bin/env node
// Extract quarter scores + starter-minutes proxy from ESPN summaries.
// Run: node model/intra-game/build-quarter-data.js
// Out: model/intra-game/quarters.csv
// Features (live-safe, <=halftime): q1/q2, half margin/total.
// Outcomes: q3/q4/2h/final, starter full-game minutes (mediation only).
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const ROOT=path.join(__dirname,'..','..');
function walk(dir,out=[]){if(!fs.existsSync(dir))return out;
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);
  if(e.isDirectory())walk(p,out);else if(/summary/.test(p)&&(p.endsWith('.json')||p.endsWith('.json.gz')))out.push(p)}return out}
// starter minutes from clean player_stats.csv
const starterMin=new Map();
try{const lines=fs.readFileSync(path.join(ROOT,'data/clean/nba/player_stats.csv'),'utf8').split('\n');
 const h=lines[0].split(','),gi=h.indexOf('game_id'),si=h.indexOf('starter'),mi=h.indexOf('min');
 for(let i=1;i<lines.length;i++){const c=lines[i].split(',');if(c[si]!=='1')continue;
  const m=parseFloat(c[mi]);if(!isFinite(m))continue;
  const a=starterMin.get(c[gi])||[];a.push(m);starterMin.set(c[gi],a)}}catch(e){console.log('player_stats:',e.message)}
const files=walk(path.join(ROOT,'data/raw/espn/nba'));
const rows=[];let parsed=0,skipped=0;
for(const f of files){let j;try{const b=fs.readFileSync(f);
  j=JSON.parse(f.endsWith('.gz')?zlib.gunzipSync(b).toString('utf8'):b.toString('utf8'))}catch{skipped++;continue}
 const comp=j.header?.competitions?.[0];const cs=comp?.competitors||[];
 const home=cs.find(c=>c.homeAway==='home')||cs[0],away=cs.find(c=>c.homeAway==='away')||cs[1];
 const ls=c=>(c?.linescores||[]).map(x=>parseFloat(x.value??x.displayValue));
 const H=ls(home),A=ls(away);
 if(H.length<4||A.length<4||H.slice(0,4).some(v=>!isFinite(v))){skipped++;continue}
 const gid='nba:'+(j.header?.id||path.basename(f).replace(/\.json(\.gz)?$/,''));
 const season=(f.match(/espn\/nba\/(\d{4})\//)||[])[1]||'';
 const q=[0,1,2,3].map(i=>H[i]+A[i]);
 const halfHome=H[0]+H[1],halfAway=A[0]+A[1];
 const sm=starterMin.get(gid)||[];
 rows.push([gid,season,H[0],A[0],H[1],A[1],H[2],A[2],H[3],A[3],
  q[0],q[1],q[2],q[3],halfHome+halfAway,Math.abs(halfHome-halfAway),halfHome-halfAway,
  q[2]+q[3],q.reduce((a,b)=>a+b,0),
  sm.length?(sm.reduce((a,b)=>a+b,0)/sm.length).toFixed(2):'',sm.length].join(','));
 parsed++}
const head='game_id,season,home_q1,away_q1,home_q2,away_q2,home_q3,away_q3,home_q4,away_q4,q1_total,q2_total,q3_total,q4_total,half_total,half_margin_abs,half_margin_home,second_half_total,final_total,starter_min_mean,starter_n';
fs.writeFileSync(path.join(__dirname,'quarters.csv'),head+'\n'+rows.join('\n')+'\n');
console.log(`parsed ${parsed} summaries, skipped ${skipped}, wrote ${rows.length} rows to model/intra-game/quarters.csv`);
