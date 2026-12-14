// Sports Algo model data: the shared game-table contract. Every league's builder turns its raw downloads into
// rows with exactly these columns (data/clean/<sport>/games.csv), so backtests can treat all leagues the same.
// The contract itself, in words: model/contracts/games.md. Each column is PREGAME (known before kickoff) or RESULT.
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const {DATA}=require('../ingest/fetch.js');
const COLS=[
 // pregame: who, when, where
 ['game_id','pregame'],['sport','pregame'],['season','pregame'],['week','pregame'],['season_type','pregame'],['kickoff_utc','pregame'],
 ['home_team','pregame'],['away_team','pregame'],['home_id','pregame'],['away_id','pregame'],['neutral','pregame'],
 ['home_group','pregame'],['away_group','pregame'],['home_level','pregame'],['away_level','pregame'],
 // pregame: the market (spread is the HOME line, negative = home favored, as a sportsbook shows it)
 ['spread_home','pregame'],['total_line','pregame'],['ml_home','pregame'],['ml_away','pregame'],['line_source','pregame'],['line_books','pregame'],['line_spread_range','pregame'],
 // results: never use these as model inputs for the same game
 ['completed','result'],['home_score','result'],['away_score','result'],['margin_home','result'],['total_points','result'],['home_cover','result'],['went_over','result']];
const NAMES=COLS.map(c=>c[0]),RESULT=COLS.filter(c=>c[1]==='result').map(c=>c[0]),PREGAME=COLS.filter(c=>c[1]==='pregame').map(c=>c[0]);
const num=v=>v===''||v==null?null:(typeof v==='number'?v:Number(v));
const ok=n=>typeof n==='number'&&isFinite(n);
// fill in the result columns from the scores and the line
function finish(r){const hs=num(r.home_score),as=num(r.away_score),done=!!r.completed&&ok(hs)&&ok(as);
 r.completed=done;r.home_score=done?hs:null;r.away_score=done?as:null;r.margin_home=done?hs-as:null;r.total_points=done?hs+as:null;
 r.home_cover=done&&ok(r.spread_home)?(hs-as+r.spread_home>0?1:hs-as+r.spread_home<0?0:'push'):null;
 r.went_over=done&&ok(r.total_line)?(hs+as>r.total_line?1:hs+as<r.total_line?0:'push'):null;
 for(const k of NAMES)if(!(k in r))r[k]=null;return r}
// a game's pregame view: the row with every result column removed (what a model may see before kickoff)
function pregame(r){const o={};for(const k of PREGAME)o[k]=r[k];return o}
const median=a=>{const s=a.filter(ok).sort((x,y)=>x-y);if(!s.length)return null;const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const csvCell=v=>v==null?'':(/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v));
function toCsv(rows){return NAMES.join(',')+'\n'+rows.map(r=>NAMES.map(k=>csvCell(r[k])).join(',')).join('\n')+'\n'}
function splitCsv(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];
 if(q){if(c==='"'&&line[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}
 out.push(cur);return out}
function readCsv(file){const t=fs.readFileSync(file,'utf8').replace(/\r/g,'').split('\n').filter(Boolean),h=splitCsv(t[0]);
 return t.slice(1).map(l=>{const v=splitCsv(l),o={};h.forEach((k,i)=>o[k]=v[i]??'');return o})}
// a games.csv read back: numbers as numbers, flags as booleans
function readGames(file){return readCsv(file).map(o=>{for(const k of['season','week','home_score','away_score','margin_home','total_points','spread_home','total_line','ml_home','ml_away','line_books','line_spread_range'])o[k]=num(o[k]);
 o.completed=o.completed==='true';o.neutral=o.neutral==='true';return o})}
const readJson=f=>{const b=fs.readFileSync(f);return JSON.parse((f.endsWith('.gz')?zlib.gunzipSync(b):b).toString())};
// checks every builder's output must pass
function validate(rows){const bad=[],seen=new Set();
 for(const r of rows){const why=[];if(!r.game_id||seen.has(r.game_id))why.push('missing or duplicate game_id');seen.add(r.game_id);
  if(!r.home_team||!r.away_team||r.home_team===r.away_team)why.push('teams');if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(r.kickoff_utc||''))why.push('kickoff_utc');
  if(r.completed&&!(ok(r.home_score)&&ok(r.away_score)))why.push('completed without scores');
  if(ok(r.spread_home)&&Math.abs(r.spread_home)>80)why.push('spread out of range');if(ok(r.total_line)&&(r.total_line<1||r.total_line>(r.sport==='nba'||r.sport==='cbb'?400:150)))why.push('total out of range');
  for(const k of['ml_home','ml_away'])if(ok(r[k])&&Math.abs(r[k])<100)why.push(k+' not American odds');
  if(why.length)bad.push({game_id:r.game_id,why})}
 return bad}
// season-by-season summary for the coverage report
function coverage(rows,{level}={}){const by=new Map();for(const r of rows){if(level&&r.home_level!==level&&r.away_level!==level)continue;
 const s=by.get(r.season)||{season:r.season,games:0,completed:0,spread:0,total:0,ml:0,post:0};s.games++;if(r.completed)s.completed++;
 if(ok(r.spread_home))s.spread++;if(ok(r.total_line))s.total++;if(ok(r.ml_home)&&ok(r.ml_away))s.ml++;if(r.season_type==='postseason')s.post++;by.set(r.season,s)}
 return[...by.values()].sort((a,b)=>a.season-b.season)}
function report(title,rows,notes,opts){const pc=(a,b)=>b?Math.round(100*a/b)+'%':'-';const c=coverage(rows,opts);
 return `# ${title}\n\nBuilt ${new Date().toISOString().slice(0,10)} from the raw downloads. One row per game in \`data/clean/\`. Spread, total and moneyline columns are the share of games that have them.\n\n| Season | Games | Finished | Playoff/bowl | Spread | Total | Moneyline |\n|---|---|---|---|---|---|---|\n`+
  c.map(s=>`| ${s.season} | ${s.games} | ${s.completed} | ${s.post} | ${pc(s.spread,s.games)} | ${pc(s.total,s.games)} | ${pc(s.ml,s.games)} |`).join('\n')+'\n\n'+notes.map(n=>'- '+n).join('\n')+'\n'}
function write(sport,rows,reportText,dir=DATA){const out=path.join(dir,'clean',sport);fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'games.csv'),toCsv(rows));
 if(reportText){const rp=path.join(__dirname,'..','reports',`${sport}-games.md`);fs.mkdirSync(path.dirname(rp),{recursive:true});fs.writeFileSync(rp,reportText)}
 return path.join(out,'games.csv')}
module.exports={COLS,NAMES,RESULT,PREGAME,finish,pregame,median,toCsv,readCsv,readGames,splitCsv,readJson,validate,coverage,report,write,num,ok,DATA};
