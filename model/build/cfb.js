// College football game table from CollegeFootballData (data/raw/cfbd/cfb/<season>/games.json.gz and lines.json.gz):
// one row per game, every division, 2011 to now. Lines: CFBD keeps several books per game; the table takes the
// MEDIAN spread and total across books (one stale book can't move it), the moneyline from the first book in BOOKS
// order that has one, and records how many books there were and how far apart their spreads were. CFBD's line is
// the book's last pregame number as CFBD stored it, usually the close but not guaranteed. CFBD has no lines for
// 2011-2012. Writes data/clean/cfb/games.csv and model/reports/cfb-games.md.   node model/build/cfb.js
const fs=require('fs'),path=require('path'),C=require('./common.js');
const BOOKS=['consensus','DraftKings','Bovada','ESPN Bet','William Hill (New Jersey)','teamrankings','numberfire','Caesars','SugarHouse'];
const rank=p=>{const i=BOOKS.indexOf(p);return i<0?99:i};
// a moneyline whose favorite isn't the spread's favorite is stored with home and away swapped (seen at neutral sites:
// 2021 Big Ten title, Iowa "-520" vs Michigan -12). Such a moneyline is dropped, never flipped: we can't tell which side is right.
const mlFavHome=l=>l.homeMoneyline<l.awayMoneyline;
const mlAgrees=(l,spread)=>!C.ok(spread)||Math.abs(spread)<1||l.homeMoneyline===l.awayMoneyline||mlFavHome(l)===(spread<0);
function lineOf(ls){ls=(ls||[]).filter(l=>C.ok(l.spread)||C.ok(l.overUnder)||C.ok(l.homeMoneyline));if(!ls.length)return{};
 const sp=ls.map(l=>l.spread).filter(C.ok),mid=C.median(sp);
 const ml=ls.filter(l=>C.ok(l.homeMoneyline)&&C.ok(l.awayMoneyline)&&mlAgrees(l,l.spread)&&mlAgrees(l,mid)).sort((a,b)=>rank(a.provider)-rank(b.provider))[0];
 return{spread_home:mid,total_line:C.median(ls.map(l=>l.overUnder)),ml_home:ml?ml.homeMoneyline:null,ml_away:ml?ml.awayMoneyline:null,
  line_source:'cfbd median of '+[...new Set(ls.map(l=>l.provider))].sort((a,b)=>rank(a)-rank(b)).join('/'),line_books:ls.length,line_spread_range:sp.length?Math.max(...sp)-Math.min(...sp):null}}
function rowOf(g,line){return C.finish(Object.assign({game_id:'cfb:'+g.id,sport:'cfb',season:g.season,week:g.week,season_type:g.seasonType==='regular'?'regular':'postseason',
  kickoff_utc:String(g.startDate||'').slice(0,16)+'Z',home_team:g.homeTeam,away_team:g.awayTeam,home_id:g.homeId,away_id:g.awayId,neutral:!!g.neutralSite,
  home_group:g.homeConference||null,away_group:g.awayConference||null,home_level:g.homeClassification||null,away_level:g.awayClassification||null,
  completed:!!g.completed,home_score:g.homePoints,away_score:g.awayPoints},lineOf(line&&line.lines)))}
function build({dir=C.DATA,from=2011,to=2100}={}){const rows=[];
 for(let y=from;y<=to;y++){const d=path.join(dir,'raw/cfbd/cfb',String(y));if(!fs.existsSync(path.join(d,'games.json.gz')))continue;
  const L=new Map();if(fs.existsSync(path.join(d,'lines.json.gz')))for(const l of C.readJson(path.join(d,'lines.json.gz')))L.set(l.id,l);
  for(const g of C.readJson(path.join(d,'games.json.gz')))if(/^(regular|postseason)$/.test(g.seasonType))rows.push(rowOf(g,L.get(g.id)))}
 return rows.sort((a,b)=>a.kickoff_utc.localeCompare(b.kickoff_utc)||a.game_id.localeCompare(b.game_id))}
if(require.main===module){const rows=build(),bad=C.validate(rows);if(bad.length){console.log(bad.length+' bad rows, first:',JSON.stringify(bad.slice(0,5)));process.exit(1)}
 const wide=rows.filter(r=>r.line_spread_range>=3).length;
 const f=C.write('cfb',rows,C.report('College football game table (games with an FBS team)',rows,['Source: CollegeFootballData games and lines. The table holds every division; this report counts games with at least one FBS team.',
  'Spread and total are the median across the books CFBD has for the game; moneyline from the first available of '+BOOKS.slice(0,4).join(', ')+'.',
  `${wide} games have books 3+ points apart on the spread (column line_spread_range); check those before trusting a backtest on them.`,'A moneyline whose favorite disagrees with the spread\'s favorite (home and away swapped in the source) is dropped.','CFBD has no lines for 2011-2012; ESPN summaries (model/ingest/espn-odds.js --sport cfb) can fill 2012.'],{level:'fbs'}));
 console.log(`College football: ${rows.length} games -> ${f}`)}
module.exports={build,rowOf,lineOf,mlAgrees,BOOKS};
