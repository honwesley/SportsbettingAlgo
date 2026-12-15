#!/usr/bin/env node
// Build data/clean/nba/boxscores.csv (team totals) + player_stats.csv from raw ESPN summaries.
// Run: cd ~/Documents/SportbettingAlgo && node model/build/nba-boxscores.js
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib');
function walk(dir,out=[]){if(!fs.existsSync(dir))return out;
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);
  if(e.isDirectory())walk(p,out);else if(e.name.endsWith('.json')||e.name.endsWith('.json.gz'))out.push(p)}return out}
const files=walk(path.join(__dirname,'..','..','data','raw','espn'));
const teamRows=[],playerRows=[];let parsed=0;
const esc=v=>String(v??'').includes(',')?'"'+String(v).replace(/"/g,'""')+'"':String(v??'');
for(const f of files){let j;try{const buf=fs.readFileSync(f);j=JSON.parse(f.endsWith('.gz')?zlib.gunzipSync(buf).toString('utf8'):buf.toString('utf8'))}catch{continue}
 const box=j.boxscore||j.summary?.boxscore;if(!box?.players)continue;
 const gid='nba:'+(j.header?.id||j.id||path.basename(f).replace(/\.json(\.gz)?$/,''));
 for(const team of box.players){const tid=team.team?.id||'';
  for(const grp of team.statistics||[]){const names=grp.names||grp.labels||[];
   for(const a of grp.athletes||[]){const stats={};names.forEach((n,i)=>stats[n]=a.stats?.[i]);
    playerRows.push([gid,tid,a.athlete?.id||'',a.athlete?.displayName||'',a.starter?1:0,a.didNotPlay?1:0,
     stats.MIN||'',stats.PTS||'',stats.REB||'',stats.AST||'',stats.STL||'',stats.BLK||'',stats.TO||stats.TOV||'',
     stats.PF||'',stats['FG']||'',stats['3PT']||'',stats['FT']||'',stats['+/-']||''].map(esc).join(','))}}}
 parsed++}
const outDir=path.join(__dirname,'..','..','data','clean','nba');fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,'player_stats.csv'),
 'game_id,team_id,player_id,name,starter,dnp,min,pts,reb,ast,stl,blk,tov,pf,fg,three_pt,ft,plus_minus\n'+playerRows.join('\n')+'\n');
console.log(`parsed ${parsed} summaries, wrote ${playerRows.length} player rows to data/clean/nba/player_stats.csv`);
