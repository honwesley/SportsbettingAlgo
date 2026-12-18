#!/usr/bin/env node
// Sports Algo: NBA scoring pace by season, per game and per minute (Wesley 2026-12-17), for the Building Site's Information page
// (scoring-pace/index.html). Average points per game in each quarter (both teams), each half, and overtime,
// regular season only (playoffs score less and would tilt the late seasons).
// Sources: model/intra-game/quarters.csv (Q1-Q4) and data/clean/nba/games.csv (final score, season type); OT points =
// final total minus the four quarters, for games that went to overtime.
//   node tools/scoring-pace.js     -> scoring-pace/data.js
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),ROOT=path.join(__dirname,'..');
// how many overtime periods a game had: from its ESPN summary (linescores past 4), else estimated from OT points (~23 a period)
let EST=0;
function otPeriods(gid,season,ot){const f=path.join(ROOT,'data/raw/espn/nba',String(season),'summary',gid.replace('nba:','')+'.json.gz');
 try{const j=JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()),c=((j.header||{}).competitions||[])[0]||{},n=Math.max(...(c.competitors||[]).map(x=>(x.linescores||[]).length));if(n>4)return n-4}catch(e){}
 EST++;return Math.max(1,Math.round(ot/23))}
const rd=f=>{const[h,...L]=fs.readFileSync(path.join(ROOT,f),'utf8').trim().split('\n');const H=h.split(',');return L.map(l=>{const v=l.split(',');return Object.fromEntries(H.map((k,i)=>[k,v[i]]))})};
const G=new Map(rd('data/clean/nba/games.csv').filter(g=>g.completed==='true').map(g=>[g.game_id,g]));
const by=new Map();
for(const q of rd('model/intra-game/quarters.csv')){const g=G.get(q.game_id);if(!g||g.season_type!=='regular')continue;
 const Q=[q.q1_total,q.q2_total,q.q3_total,q.q4_total].map(Number),fin=+g.total_points;if(Q.some(v=>!isFinite(v))||!isFinite(fin))continue;
 const reg=Q.reduce((a,b)=>a+b,0),ot=fin-reg;if(ot<0)continue; // a box score that doesn't add up
 const s=+q.season,b=by.get(s)||{n:0,q:[0,0,0,0],otN:0,ot:0,otP:0,fin:0};b.n++;Q.forEach((v,i)=>b.q[i]+=v);b.fin+=fin;if(ot>0){b.otN++;b.ot+=ot;b.otP+=otPeriods(q.game_id,s,ot)}by.set(s,b)}
const r1=v=>Math.round(v*10)/10,r3=v=>Math.round(v*1000)/1000;
const seasons=[...by.keys()].sort().map(s=>{const b=by.get(s),q=b.q.map(v=>r1(v/b.n));
 return{season:s,label:`${s}-${String(s+1).slice(2)}`,games:b.n,q,h1:r1((b.q[0]+b.q[1])/b.n),h2:r1((b.q[2]+b.q[3])/b.n),reg:r1(b.q.reduce((a,c)=>a+c,0)/b.n),
  final:r1(b.fin/b.n),otGames:b.otN,otPct:r1(100*b.otN/b.n),otPts:b.otN?r1(b.ot/b.otN):null,otPeriods:b.otP,
  // points per minute (both teams): a quarter is 12 minutes, a half 24, an OT period 5
  pm:{q:b.q.map(v=>r3(v/b.n/12)),h1:r3((b.q[0]+b.q[1])/b.n/24),h2:r3((b.q[2]+b.q[3])/b.n/24),reg:r3(b.q.reduce((a,c)=>a+c,0)/b.n/48),ot:b.otP?r3(b.ot/b.otP/5):null}}});
const out={built:new Date().toISOString(),note:'Regular season only. Points are both teams combined. Per minute: quarter / 12, half / 24, OT points / (OT periods x 5). OT periods from the ESPN summaries, estimated from OT points where a summary is missing.',otEstimated:EST,seasons};
fs.writeFileSync(path.join(ROOT,'scoring-pace','data.js'),'// built by tools/scoring-pace.js · do not edit by hand\nconst SCORING_PACE='+JSON.stringify(out,null,1)+';\nif(typeof module!==\'undefined\')module.exports=SCORING_PACE;\n');
console.table(seasons.map(s=>({season:s.label,games:s.games,Q1:s.pm.q[0],Q2:s.pm.q[1],Q3:s.pm.q[2],Q4:s.pm.q[3],H1:s.pm.h1,H2:s.pm.h2,OT:s.pm.ot,otGames:s.otGames,otPer:s.otPeriods})));console.log('OT periods estimated (no summary):',EST);
