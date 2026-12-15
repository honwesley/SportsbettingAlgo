#!/usr/bin/env node
// Joint fit v0: totals correction + spread correction together, OOS 2025-26.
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
 rows.push({tc,sc,tclv:Math.sign(tc)*(o.tc-o.to),sclv:Math.sign(sc)*(o.sc-o.so)})}
const corr=(a,b)=>{const ma=a.reduce((s,v)=>s+v,0)/a.length,mb=b.reduce((s,v)=>s+v,0)/b.length;
 let n=0,da=0,db=0;a.forEach((v,i)=>{n+=(v-ma)*(b[i]-mb);da+=(v-ma)**2;db+=(b[i]-mb)**2});return n/Math.sqrt(da*db)};
console.log('OOS games',rows.length,'corr(totals,spread corrections)',corr(rows.map(r=>r.tc),rows.map(r=>r.sc)).toFixed(3));
const both=rows.filter(r=>Math.abs(r.tc)>=2&&Math.abs(r.sc)>=1);
console.log('both bet',both.length,'totals CLV',both.length?(both.reduce((s,r)=>s+r.tclv,0)/both.length).toFixed(2):'-','spread CLV',both.length?(both.reduce((s,r)=>s+r.sclv,0)/both.length).toFixed(2):'-');
const either=rows.filter(r=>Math.abs(r.tc)>=2||Math.abs(r.sc)>=1);
console.log('either bet',either.length);
