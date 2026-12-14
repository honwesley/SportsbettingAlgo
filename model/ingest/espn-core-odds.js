// Sports Algo model data: ESPN's odds records per game (sports.core.api.espn.com .../competitions/<id>/odds), kept
// for their OPENING lines. Depending on the season, each book's record has "initialSpread"/"initialOverUnder"
// (NFL about 2014-2016, offshore books) or an "open" block with the opening total and spread (about 2023 on).
// Seasons in between usually have no opener. Free, unofficial ESPN API; it goes slowly and stores each record gzipped.
// Game ids: NFL from nflverse games.csv (its espn column), college football from the clean table (CFBD ids are ESPN ids).
//   node model/ingest/espn-core-odds.js --sport nfl                 2011 to now, about 285 calls a season
//   node model/ingest/espn-core-odds.js --sport cfb --from 2014     FBS games only, about 850 calls a season
//   node model/ingest/espn-core-odds.js --sport nba --from 2023     NBA (ids from data/clean/nba/games.csv), about 1,300 calls a season;
//     fills the 2023-24 and 2024-25 seasons, whose ESPN summaries have no lines, and adds opening lines
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{DATA}=require('./fetch.js'),{args,run}=require('./cli.js');
const BASE=process.env.SA_ESPN_CORE||'https://sports.core.api.espn.com/v2/sports/football/leagues/';
const BASE_NBA=process.env.SA_ESPN_CORE_NBA||'https://sports.core.api.espn.com/v2/sports/basketball/leagues/';
const LG={nfl:'nfl',cfb:'college-football',nba:'nba'},LIC='ESPN public API (unofficial; personal research use)';
const isJson=b=>{try{JSON.parse(b.toString());return null}catch(e){return 'not JSON'}};
function splitCsv(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];
 if(q){if(c==='"'&&line[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}out.push(cur);return out}
function readCsv(file){const t=fs.readFileSync(file,'utf8').replace(/\r/g,'').split('\n').filter(Boolean),h=splitCsv(t[0]);return t.slice(1).map(l=>{const v=splitCsv(l),o={};h.forEach((k,i)=>o[k]=v[i]??'');return o})}
// [{season, id}] of finished games
function games(sp,{dir=DATA,from=2011,to=2100}={}){let out=[];
 if(sp==='nfl'){const f=path.join(dir,'raw/nflverse/nfl/all/games.csv');if(!fs.existsSync(f))throw new Error('No nflverse games.csv: run node model/ingest/nflverse.js first.');
  out=readCsv(f).filter(g=>g.espn&&g.home_score!=='').map(g=>({season:+g.season,id:g.espn}))}
 else if(sp==='nba'){const f=path.join(dir,'clean/nba/games.csv');if(!fs.existsSync(f))throw new Error('No NBA game table: run node model/build/nba.js first.');
  out=readCsv(f).filter(g=>g.completed==='true').map(g=>({season:+g.season,id:g.game_id.replace(/^nba:/,'')}))}
 else{const f=path.join(dir,'clean/cfb/games.csv');if(!fs.existsSync(f))throw new Error('No college game table: run node model/build/cfb.js first.');
  out=readCsv(f).filter(g=>g.completed==='true'&&(g.home_level==='fbs'||g.away_level==='fbs')).map(g=>({season:+g.season,id:g.game_id.replace(/^cfb:/,'')}))}
 return out.filter(g=>g.season>=from&&g.season<=to)}
function jobs(sp,list){return list.map(g=>({source:'espn-core',sport:sp,family:'odds',season:g.season,url:`${sp==='nba'?BASE_NBA:BASE}${LG[sp]}/events/${g.id}/competitions/${g.id}/odds?limit=100`,
 dest:`raw/espn-core/${sp}/${g.season}/${g.id}.json.gz`,license:LIC,gzip:true,check:isJson,minBytes:2}))}
// one game's opening and closing lines by book. Spread is the HOME line (negative = home favored), total as listed.
// Old records: initialSpread / initialOverUnder. New records: open.total and homeTeamOdds.open.pointSpread
// (use alternateDisplayValue: in some records open.total.value holds the price, not the total).
const n=v=>{if(v==null||v==='')return null;const x=Number(String(v).replace('−','-'));return Number.isFinite(x)?x:null};
function lines(j){return(j&&j.items||[]).map(o=>{const op=o.open||{};
  const openTotal=n(o.initialOverUnder)??n(op.total&&(op.total.alternateDisplayValue??op.total.american)),ho=o.homeTeamOdds&&o.homeTeamOdds.open||{},openSpread=n(o.initialSpread)??n(ho.pointSpread&&(ho.pointSpread.alternateDisplayValue??ho.pointSpread.american));
  return{book:o.provider&&o.provider.name||'',total:n(o.overUnder),spread:n(o.spread),openTotal,openSpread}}).filter(x=>!/live odds/i.test(x.book))}
const readGz=f=>JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
if(require.main===module){const a=args();if(!LG[a.sport]){console.log('Pick --sport nfl, cfb or nba');process.exit(2)}
 let list;try{list=games(a.sport,{from:a.from??2011,to:a.to??2100})}catch(e){console.log(e.message);process.exit(1)}
 run(`ESPN odds records (${a.sport})`,jobs(a.sport,list),{dry:a.dry,pause:a.pause??400}).then(c=>process.exit(c))}
module.exports={games,jobs,lines,readGz,LG};
