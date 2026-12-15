#!/usr/bin/env node
// Moneyline: does spread correction predict ML open->close / win at open price?
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map();
for(const o of C.readCsv(path.join(C.DATA,'clean/nba/open_lines.csv'))){if(/betfair/i.test(o.book))continue;
 const mo=C.num(o.ml_home_open),mc=C.num(o.ml_home_close),so=C.num(o.spread_open);
 if(C.ok(mo)&&C.ok(mc))opens.set(o.game_id,{mo,mc,so})}
const rows=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(r.game_id),o=opens.get(r.game_id);
 if(!g||!o||+g.season<2025)continue;
 const sc=-0.286*(C.num(r.rest_diff)||0)+0.771*(C.num(r.missing_diff)||0)+0.338*(C.num(r.missing_sum)||0)-0.165*(C.num(r.tank_sum)||0);
 rows.push({sc,move:o.mc-o.mo,homeWin:C.num(g.margin_home)>0})}
console.log('OOS games',rows.length);
for(const th of [0.5,1,1.5]){const b=rows.filter(r=>Math.abs(r.sc)>=th);
 // bet away if sc>0 (spread moves toward away), home if sc<0; CLV in prob pts toward bet
 const clv=b.map(r=>-Math.sign(r.sc)*r.move),wins=b.filter(r=>r.sc>0?!r.homeWin:r.homeWin).length;
 console.log('thresh',th,'bets',b.length,'ML CLV prob pts',b.length?(100*clv.reduce((a,x)=>a+x,0)/b.length).toFixed(2):'-','win%',b.length?(100*wins/b.length).toFixed(1):'-')}
