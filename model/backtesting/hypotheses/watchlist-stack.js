#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path');
const C=require('../../build/common.js');
const games=C.readCsv(path.join(C.DATA,'clean/nba/games.csv')).sort((a,b)=>String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const streak=new Map();let n=0,w=0;
for(const g of games){if(g.completed!=='1'&&g.completed!==1)continue;
 for(const [team,cover] of [[g.away_team,C.num(g.margin_home)+C.num(g.spread_home)<0],[g.home_team,C.num(g.margin_home)+C.num(g.spread_home)>0]]){
  const s=streak.get(team)||0;
  if(s>=4){n++;if(cover)w++} // 5th+ straight road/home proxy: use sign streak
  streak.set(team,team===g.away_team?(s>0?s+1:1):(s<0?s-1:-1))}}
console.log('long-trip proxy games',n,'cover%',n?(100*w/n).toFixed(1):'-');
