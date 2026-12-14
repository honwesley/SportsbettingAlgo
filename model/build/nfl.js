// NFL game table from nflverse's games.csv (data/raw/nflverse/nfl/all/games.csv): one row per game, 1999 to now,
// with the closing spread, total and moneylines nflverse records. Writes data/clean/nfl/games.csv and
// model/reports/nfl-games.md.   node model/build/nfl.js
const path=require('path'),C=require('./common.js');
// nflverse times are US Eastern; turn a local date + time into UTC
function etToUtc(date,time){const[h,m]=(time||'13:00').split(':').map(Number),[Y,M,D]=date.split('-').map(Number);
 const guess=Date.UTC(Y,M-1,D,h,m);const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
 const shown=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);return new Date(guess+(guess-shown)).toISOString().slice(0,16)+'Z'}
function rowOf(g){const n=C.num,spread=n(g.spread_line);
 return C.finish({game_id:'nfl:'+g.game_id,sport:'nfl',season:n(g.season),week:n(g.week),season_type:g.game_type==='REG'?'regular':'postseason',
  kickoff_utc:etToUtc(g.gameday,g.gametime),home_team:g.home_team,away_team:g.away_team,home_id:g.home_team,away_id:g.away_team,neutral:g.location==='Neutral',
  home_group:null,away_group:null,home_level:'nfl',away_level:'nfl',
  // nflverse's spread_line is the home team's expected margin (positive = home favored); a sportsbook shows the opposite sign
  spread_home:C.ok(spread)?-spread:null,total_line:n(g.total_line),ml_home:n(g.home_moneyline),ml_away:n(g.away_moneyline),
  line_source:C.ok(spread)?'nflverse closing':null,line_books:null,line_spread_range:null,
  completed:g.home_score!==''&&g.away_score!=='',home_score:g.home_score,away_score:g.away_score})}
function build({dir=C.DATA}={}){return C.readCsv(path.join(dir,'raw/nflverse/nfl/all/games.csv')).map(rowOf).sort((a,b)=>a.kickoff_utc.localeCompare(b.kickoff_utc)||a.game_id.localeCompare(b.game_id))}
if(require.main===module){const rows=build(),bad=C.validate(rows);if(bad.length){console.log(bad.length+' bad rows, first:',JSON.stringify(bad.slice(0,5)));process.exit(1)}
 const f=C.write('nfl',rows,C.report('NFL game table',rows.filter(r=>r.season>=2011),['Source: nflverse games.csv (closing lines as nflverse records them; no book named).','Spread is the home line, negative = home favored. Kickoff times converted from US Eastern.','Earlier seasons (1999-2010) are in the table too; the report starts at 2011.']));
 console.log(`NFL: ${rows.length} games -> ${f}`)}
module.exports={build,rowOf,etToUtc};
