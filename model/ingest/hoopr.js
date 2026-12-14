// Sports Algo model data: NBA and men's college basketball from the sportsdataverse (hoopR) releases: ESPN
// play-by-play, player and team box scores and schedules, one parquet file per season (free; ESPN data compiled
// by sportsdataverse). Season = the year it ends (2026 = 2025-26). No betting lines: those come from espn-odds.js.
//   node model/ingest/hoopr.js                    NBA and CBB, 2012 (2011-12) to this season
//   node model/ingest/hoopr.js --sport nba --from 2020 --only pbp
const{args,run}=require('./cli.js');
const REL='https://github.com/sportsdataverse/sportsdataverse-data/releases/download/';
const LIC='sportsdataverse (ESPN data via hoopR); free, credit sportsdataverse/hoopR';
const SP={nba:{tag:'nba',sch:'nba_schedule'},cbb:{tag:'mens_college_basketball',sch:'mbb_schedule'}};
const FAM={pbp:(t,y)=>`espn_${t.tag}_pbp/play_by_play_${y}.parquet`,player_box:(t,y)=>`espn_${t.tag}_player_boxscores/player_box_${y}.parquet`,
 team_box:(t,y)=>`espn_${t.tag}_team_boxscores/team_box_${y}.parquet`,schedule:(t,y)=>`espn_${t.tag}_schedules/${t.sch}_${y}.parquet`};
// the basketball season a date belongs to, by the year it ends (it starts in October/November)
const seasonOf=(d=new Date())=>d.getMonth()>=9?d.getFullYear()+1:d.getFullYear();
function jobs({sports=['nba','cbb'],from=2012,to=seasonOf(),only=null,now=seasonOf()}={}){const out=[];
 for(const sp of sports)for(let y=from;y<=to;y++)for(const[f,u]of Object.entries(FAM))if(!only||only.includes(f))
  out.push({source:'hoopr',sport:sp,family:f,season:y,url:REL+u(SP[sp],y),dest:`raw/hoopr/${sp}/${y}/${f}.parquet`,license:LIC,refresh:y>=now,minBytes:100,
   check:b=>b.slice(0,4).toString()==='PAR1'?null:'not a parquet file'});
 return out}
if(require.main===module){const a=args();process.exitCode=0;run('hoopR',jobs({sports:a.sport?[a.sport]:undefined,from:a.from??2012,to:a.to??seasonOf(),only:a.only}),a).then(c=>process.exit(c))}
module.exports={jobs,seasonOf,FAM};
