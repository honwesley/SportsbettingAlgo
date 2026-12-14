#!/usr/bin/env node
// v6.2 paper tracking, one daily pass: refresh this season's NFL and college data, rebuild the tables and features,
// then log paper bets for upcoming games, settle finished ones and write the site's copy (model/reports/paper-v62.json). Paper only: nothing here places a bet.
//   node tools/paper-daily.js          run it now (tools/install-paper.sh schedules it every morning at 9 AM)
// It's Node, not a shell script, on purpose: macOS lets the scheduled job read ~/Documents through node (as the
// nightly digest does), while /bin/bash gets "Operation not permitted". Costs about 5 of the free 1,000
// CollegeFootballData calls a run. The recorder (tools/record-picks.command) must be running for PregameOdds/.
const {spawnSync}=require('child_process'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),NODE=process.execPath;
const d=new Date(),season=d.getMonth()>=7?d.getFullYear():d.getFullYear()-1; // football season = the year it starts
const run=(...a)=>spawnSync(NODE,a,{cwd:ROOT,stdio:'inherit'}).status===0;
const step=(name,...cmds)=>{for(const c of cmds)if(!run(...c)){console.log(`${name} refresh failed; using the data already here`);return}};
console.log(`=== ${d.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} paper pass, season ${season} ===`);
step('NFL',['model/ingest/nflverse.js','--from',String(season)],['model/build/nfl.js'],['model/features/nfl.js']);
step('College',['model/ingest/cfbd.js','--from',String(season),'--refresh','--only','games,lines,advanced,ppa'],['model/build/cfb.js'],['model/features/cfb.js']);
run('tools/paper-v62.js');
run('tools/paper-v62.js','--report');
run('tools/paper-v62.js','--summary'); // model/reports/paper-v62.json for the site's Model page (commit it to publish)
run('model/features/nfl-extra.js');
run('tools/paper-nfl.js');
run('tools/paper-nfl.js','--report');
