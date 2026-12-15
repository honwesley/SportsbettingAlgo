#!/usr/bin/env node
// NBA spread component: do features predict opening->closing spread movement / cover at open?
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map(),of=path.join(C.DATA,'clean/nba/open_lines.csv');
for(const o of C.readCsv(of)){if(/betfair/i.test(o.book))continue;
 const so=C.num(o.spread_open),sc=C.num(o.spread_close);
 if(C.ok(so)&&C.ok(sc))opens.set(o.game_id,{so,sc})}
const feats=['rest_diff','b2b_diff','missing_diff','pace_dev','eff_gap','home_edge','travel_diff','streak_diff'];
const rows=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){
 const g=games.get(r.game_id),o=opens.get(r.game_id);if(!g||!o)continue;
 const move=o.sc-o.so,cover=C.num(g.margin_home)+o.so;
 const x={};let any=false;for(const k of feats){x[k]=C.num(r[k]);if(C.ok(x[k]))any=true}
 if(any&&C.ok(move))rows.push({x,move,cover,season:g.season})}
console.log('games with opening spreads:',rows.length);
for(const k of feats){const d=rows.filter(r=>C.ok(r.x[k]));if(d.length<100){console.log(k,'n/a');continue}
 const mx=d.reduce((s,r)=>s+r.x[k],0)/d.length,my=d.reduce((s,r)=>s+r.move,0)/d.length;
 let num=0,den=0;for(const r of d){num+=(r.x[k]-mx)*(r.move-my);den+=(r.x[k]-mx)**2}
 console.log(k,'slope',(den?num/den:0).toFixed(3),'n',d.length)}
