// Sports Algo model data: NHL from the league's own API (free, unofficial; no published terms, so it goes slowly)
// and MoneyPuck shot data (free for non-commercial use; credit MoneyPuck.com).
// For each season: the schedule week by week, then every finished regular-season and playoff game's play-by-play
// and shift chart, stored gzipped. About 1,400 games and 2,900 requests a season, so a full 15-season run takes
// hours. Stop it any time; the next run picks up where it left off.
//   node model/ingest/nhl.js                       2011-12 to this season
//   node model/ingest/nhl.js --from 2023 --only pbp,shifts
//   node model/ingest/nhl.js --only moneypuck      just the MoneyPuck shot files (fast)
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{download,DATA}=require('./fetch.js'),{args,run}=require('./cli.js');
const WEB=process.env.SA_NHL_WEB||'https://api-web.nhle.com/v1/',STATS=process.env.SA_NHL_STATS||'https://api.nhle.com/stats/rest/en/';
const MP=process.env.SA_MONEYPUCK||'https://peter-tanner.com/moneypuck/downloads/';
const LIC='NHL API (unofficial, no published terms; personal research use)',MPLIC='MoneyPuck.com: free for non-commercial use, credit MoneyPuck.com';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// a season by the year it starts (2011 = 2011-12); it starts in September/October
const seasonOf=(d=new Date())=>d.getMonth()>=8?d.getFullYear():d.getFullYear()-1;
const iso=d=>d.toISOString().slice(0,10);
const isJson=b=>{try{JSON.parse(b.toString());return null}catch(e){return 'not JSON'}};
// the finished games in a week of schedule
function gamesIn(j){const out=[];for(const d of(j&&j.gameWeek)||[])for(const g of d.games||[])if((g.gameType===2||g.gameType===3)&&/^(OFF|FINAL)$/.test(g.gameState||''))out.push({id:g.id,type:g.gameType,date:d.date});return out}
const readJson=f=>{const b=fs.readFileSync(f);return JSON.parse((f.endsWith('.gz')?zlib.gunzipSync(b):b).toString())};
async function season(y,{only,now=seasonOf(),dir=DATA,pause=300,log=console.log}){const want=f=>!only||only.includes(f),res=[];
 const cur=y>=now,common={source:'nhl',sport:'nhl',season:y,license:LIC,dir,gzip:true,check:isJson,minBytes:2};
 if(want('moneypuck'))res.push(await download({source:'moneypuck',sport:'nhl',family:'shots',season:y,url:`${MP}shots_${y}.zip`,dest:`raw/moneypuck/nhl/${y}/shots.zip`,license:MPLIC,dir,refresh:cur,minBytes:100,check:b=>b.slice(0,2).toString()==='PK'?null:'not a zip file'}));
 if(!want('pbp')&&!want('shifts')&&!want('schedule'))return res;
 // the schedule, a week at a time from September 1 to July 1
 const games=new Map();
 for(let d=new Date(Date.UTC(y,8,1));d<Date.UTC(y+1,6,1)&&d<=Date.now()+7*864e5;d=new Date(d.getTime()+7*864e5)){
  const r=await download({...common,family:'schedule',url:`${WEB}schedule/${iso(d)}`,dest:`raw/nhl/nhl/${y}/schedule/${iso(d)}.json.gz`,refresh:cur&&Date.now()-d.getTime()<21*864e5});res.push(r);
  if(r.status==='complete'){for(const g of gamesIn(readJson(path.join(dir,r.raw_path))))if(String(g.id).startsWith(String(y)))games.set(g.id,g)}
  if(!r.skipped)await sleep(pause)}
 log(`NHL ${y}-${String(y+1).slice(2)}: ${games.size} finished games`);
 for(const g of[...games.values()].sort((a,b)=>a.id-b.id)){
  for(const[f,url]of[['pbp',`${WEB}gamecenter/${g.id}/play-by-play`],['shifts',`${STATS}shiftcharts?cayenneExp=gameId=${g.id}`]]){if(!want(f))continue;
   const r=await download({...common,family:f,url,dest:`raw/nhl/nhl/${y}/${f}/${g.id}.json.gz`});res.push(r);if(r.status==='failed')log(`FAILED  ${r.raw_path} ${r.error}`);if(!r.skipped)await sleep(pause)}}
 return res}
async function main(o){const from=o.from??2011,to=o.to??seasonOf();let all=[];
 for(let y=from;y<=to;y++)all=all.concat(await season(y,{only:o.only,pause:o.pause??300}));
 const n=s=>all.filter(x=>x.status===s&&!x.skipped).length;console.log(`done: ${n('complete')} downloaded, ${all.filter(x=>x.skipped).length} already had, ${n('missing')} not published, ${n('failed')} failed${n('failed')?' (run it again to retry)':''}`);return n('failed')?1:0}
if(require.main===module){const a=args();if(a.dry){console.log('The NHL downloader reads each week of schedule first, so it has no dry run.');process.exit(0)}main(a).then(c=>process.exit(c))}
module.exports={season,gamesIn,seasonOf,main};
