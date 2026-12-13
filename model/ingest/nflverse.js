// Sports Algo model data: NFL from nflverse (free, MIT; FTN charting and 2023+ participation are CC-BY-SA 4.0,
// credit FTN Data via nflverse). Downloads into data/raw/nflverse/nfl/<season>/ and records every file in
// data/manifests/nflverse.jsonl. Run it again any time: files already downloaded are skipped, and the current
// season is fetched again (it changes every week).
//
//   node model/ingest/nflverse.js                 every family, 2011 to this season
//   node model/ingest/nflverse.js --from 2020 --only games,pbp
//   node model/ingest/nflverse.js --dry            list what it would fetch
const path=require('path'),{downloadAll}=require('./fetch.js');
const REL='https://github.com/nflverse/nflverse-data/releases/download/';
const LIC='nflverse (MIT); FTN charting and 2023+ participation CC-BY-SA 4.0, attribute FTN Data via nflverse';
// family: [first season, url for a season]
const FAM={
 pbp:[1999,y=>`${REL}pbp/play_by_play_${y}.csv.gz`,'csv.gz'],
 injuries:[2009,y=>`${REL}injuries/injuries_${y}.csv`,'csv'],
 rosters:[2002,y=>`${REL}weekly_rosters/roster_weekly_${y}.csv`,'csv'],
 depth_charts:[2001,y=>`${REL}depth_charts/depth_charts_${y}.csv`,'csv'],
 snap_counts:[2012,y=>`${REL}snap_counts/snap_counts_${y}.csv`,'csv'],
 participation:[2016,y=>`${REL}pbp_participation/pbp_participation_${y}.csv`,'csv']};
// the NFL season a date belongs to (it starts in September)
const seasonOf=(d=new Date())=>d.getMonth()>=8?d.getFullYear():d.getFullYear()-1;
function jobs({from=2011,to=seasonOf(),only=null,now=seasonOf()}={}){const out=[],want=f=>!only||only.includes(f);
 // schedules, results and closing lines: one file for every season, always refreshed
 if(want('games'))out.push({source:'nflverse',sport:'nfl',family:'games',season:null,url:'https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv',dest:'raw/nflverse/nfl/all/games.csv',license:LIC,refresh:true,minBytes:1000});
 for(let y=from;y<=to;y++)for(const[f,[first,url,ext]]of Object.entries(FAM))if(want(f)&&y>=first)
  out.push({source:'nflverse',sport:'nfl',family:f,season:y,url:url(y),dest:`raw/nflverse/nfl/${y}/${f}.${ext}`,license:LIC,refresh:y>=now,minBytes:100});
 return out}
if(require.main===module){const a=process.argv.slice(2),arg=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
 const o={from:+(arg('--from')||2011),to:+(arg('--to')||seasonOf()),only:arg('--only')?arg('--only').split(','):null};
 const J=jobs(o);if(a.includes('--dry')){J.forEach(j=>console.log(j.dest,'<-',j.url));process.exit(0)}
 console.log(`nflverse: ${J.length} files, ${o.from}-${o.to}. Data goes to ${path.join('data','raw','nflverse','nfl')}`);
 downloadAll(J).then(r=>{const n=s=>r.filter(x=>x.status===s&&!x.skipped).length;console.log(`done: ${n('complete')} downloaded, ${r.filter(x=>x.skipped).length} already had, ${n('missing')} not published, ${n('failed')} failed`);process.exit(n('failed')?1:0)})}
module.exports={FAM,jobs,seasonOf};
