#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const WT={pace_dev:0.214,eff_total_gap:0.176,b2b_count:-0.051,luck3_sum:-0.102,ou10_sum:0.072,ftr_sum_z:-0.106,alt_game:0.160,missing_sum:-0.676,tank_sum:0.529};
const games=new Map(C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).map(g=>[g.game_id,g]));
const opens=new Map();
for(const o of C.readCsv(path.join(C.DATA,'clean/nba/open_lines.csv'))){if(/betfair/i.test(o.book))continue;
 const to=C.num(o.total_open),tc=C.num(o.total_close),so=C.num(o.spread_open),sc=C.num(o.spread_close);
 if(C.ok(to)&&C.ok(tc)&&C.ok(so)&&C.ok(sc))opens.set(o.game_id,{to,tc,so,sc})}
const rows=[];
for(const r of C.readCsv(path.join(C.DATA,'features/nba.csv'))){const g=games.get(r.game_id),o=opens.get(r.game_id);
 if(!g||!o||+g.season<2025)continue;
 const x={};for(const k in WT)x[k]=C.num(r[k])||0;x.eff_total_gap+=C.num(g.total_line)-o.to;
 const tc=Object.keys(WT).reduce((s,k)=>s+WT[k]*x[k],0);
 const sc=-0.286*(C.num(r.rest_diff)||0)+0.771*(C.num(r.missing_diff)||0)+0.338*(C.num(r.missing_sum)||0)-0.165*(C.num(r.tank_sum)||0);
 rows.push({tc,sc,tWin:Math.sign(tc)*(C.num(g.total_points)-o.to)>0,sWin:-Math.sign(sc)*(C.num(g.margin_home)+o.so)>0,
  tclv:Math.sign(tc)*(o.tc-o.to),sclv:Math.sign(sc)*(o.sc-o.so)})}
for(const [name,key,win,clv] of [['totals','tc','tWin','tclv'],['spread','sc','sWin','sclv']])
 for(const th of [0.5,1,1.5,2,2.5,3]){const b=rows.filter(r=>Math.abs(r[key])>=th);if(!b.length)continue;
  console.log(name,'th',th,'n',b.length,'win%',(100*b.filter(r=>r[win]).length/b.length).toFixed(1),'CLV',(b.reduce((s,r)=>s+r[clv],0)/b.length).toFixed(2),
   'ROI@-110%',(100*(b.filter(r=>r[win]).length*0.909-(b.length-b.filter(r=>r[win]).length))/b.length).toFixed(1))}
