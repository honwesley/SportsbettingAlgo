// Sports Algo model data: what the NFL download actually holds, season by season. Reads data/raw/nflverse/nfl/
// and writes model/reports/nfl-coverage.md: games, finished games, closing spread / total / moneyline / prices,
// play-by-play games and plays (and games with no play-by-play), injury reports, participation and snap rows.
//   node model/ingest/coverage-nfl.js
const fs=require('fs'),path=require('path'),zlib=require('zlib'),readline=require('readline'),{DATA,ROOT}=require('./fetch.js');
// a CSV line with quoted fields
function splitCsv(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];
 if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
 else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}out.push(cur);return out}
async function eachRow(file,fn){if(!fs.existsSync(file))return null;let s=fs.createReadStream(file);if(file.endsWith('.gz'))s=s.pipe(zlib.createGunzip());
 const rl=readline.createInterface({input:s,crlfDelay:Infinity});let head=null,n=0;for await(const l of rl){if(!l)continue;const f=splitCsv(l);if(!head){head=f;continue}n++;fn&&fn(f,head)}return n}
function gamesBySeason(file){const by={};if(!fs.existsSync(file))return by;const L=fs.readFileSync(file,'utf8').split('\n').filter(Boolean),H=splitCsv(L[0]),ix=k=>H.indexOf(k);
 for(const l of L.slice(1)){const f=splitCsv(l),s=f[ix('season')],g=by[s]=by[s]||{games:0,done:0,spread:0,total:0,ml:0,prices:0,ids:new Set()};
  g.games++;if(f[ix('home_score')]!=='')g.done++;if(f[ix('spread_line')]!=='')g.spread++;if(f[ix('total_line')]!=='')g.total++;
  if(f[ix('home_moneyline')]!=='')g.ml++;if(f[ix('home_spread_odds')]!==''&&f[ix('over_odds')]!=='')g.prices++;if(f[ix('home_score')]!=='')g.ids.add(f[ix('game_id')])}return by}
async function report(dir=DATA){const base=path.join(dir,'raw','nflverse','nfl'),G=gamesBySeason(path.join(base,'all','games.csv'));
 const seasons=[...new Set([...Object.keys(G),...(fs.existsSync(base)?fs.readdirSync(base).filter(x=>/^\d{4}$/.test(x)):[])])].filter(s=>fs.existsSync(path.join(base,s))).sort();
 const rows=[];for(const s of seasons){const d=path.join(base,s),g=G[s]||{games:0,done:0,spread:0,total:0,ml:0,prices:0,ids:new Set()};
  const pg=new Set();const plays=await eachRow(path.join(d,'pbp.csv.gz'),(f,h)=>{pg.add(f[h.indexOf('game_id')])});
  const noPbp=[...g.ids].filter(id=>plays!=null&&!pg.has(id)).length;
  const cnt=async f=>await eachRow(path.join(d,f));
  rows.push({s,...g,plays,pbpGames:plays==null?null:pg.size,noPbp,inj:await cnt('injuries.csv'),part:await cnt('participation.csv'),snaps:await cnt('snap_counts.csv'),ros:await cnt('rosters.csv'),depth:await cnt('depth_charts.csv')})}
 const v=x=>x==null?'–':x,pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
 const md=`# NFL data coverage\n\nGenerated ${new Date().toISOString()} from \`data/raw/nflverse/nfl/\` by \`model/ingest/coverage-nfl.js\`. Source: nflverse (free). Lines are one closing number per game, not per book, with no observation time.\n\n`+
  `| Season | Games | Finished | Spread | Total | Moneyline | Prices | PBP games | Plays | Finished games without PBP | Injury rows | Participation rows | Snap rows | Roster rows | Depth rows |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n`+
  rows.map(r=>`| ${r.s} | ${r.games} | ${r.done} | ${pct(r.spread,r.games)} | ${pct(r.total,r.games)} | ${pct(r.ml,r.games)} | ${pct(r.prices,r.games)} | ${v(r.pbpGames)} | ${v(r.plays)} | ${r.plays==null?'–':r.noPbp} | ${v(r.inj)} | ${v(r.part)} | ${v(r.snaps)} | ${v(r.ros)} | ${v(r.depth)} |`).join('\n')+'\n\n– = file not downloaded or not published for that season.\n';
 return{rows,md}}
if(require.main===module)report().then(({md})=>{const out=path.join(ROOT,'model','reports','nfl-coverage.md');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,md);console.log(md);console.log('Wrote',path.relative(ROOT,out))});
module.exports={report,splitCsv,gamesBySeason};
