// Sports Algo model data: ESPN game summaries, kept for their betting lines. A finished game's summary carries
// "pickcenter" (pregame spread, total and moneyline from consensus, numberFire, TeamRankings or a sportsbook) and
// "odds", plus the box score, injuries and leaders. ESPN's public API is free but unofficial, so this goes
// slowly and stores each summary gzipped. Lines show up from about 2016 (NHL about 2020), so that's the default.
// Each season is a few thousand requests (college basketball far more); stop any time and run again to resume.
//   node model/ingest/espn-odds.js --sport nba                   2016 to now
//   node model/ingest/espn-odds.js --sport mlb --from 2018 --to 2019
//   sports: nba, cbb, nhl, mlb, nfl, cfb
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{download,DATA}=require('./fetch.js'),{args}=require('./cli.js');
const BASE=process.env.SA_ESPN_BASE||'https://site.api.espn.com/apis/site/v2/sports/';
const LIC='ESPN public API (unofficial; personal research use)';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// path, months the season covers (1-12), the season a month belongs to, extra scoreboard filters
const SP={
 nba:{p:'basketball/nba',m:[10,11,12,1,2,3,4,5,6,7,8,9],q:''}, // to September: the 2020 bubble playoffs ran Aug-Oct and the 2021 Finals into July
 cbb:{p:'basketball/mens-college-basketball',m:[11,12,1,2,3,4],q:'&groups=50'},
 nhl:{p:'hockey/nhl',m:[10,11,12,1,2,3,4,5,6],q:''},
 mlb:{p:'baseball/mlb',m:[3,4,5,6,7,8,9,10,11],q:''},
 nfl:{p:'football/nfl',m:[9,10,11,12,1,2],q:''},
 cfb:{p:'football/college-football',m:[8,9,10,11,12,1],q:'&groups=80'}};
// the months of a season, labeled by the year it starts (NBA 2016 = 2016-17, MLB 2016 = 2016)
function months(sp,y){const s=SP[sp];let yr=y,prev=0;return s.m.map(m=>{if(m<prev)yr++;prev=m;return `${yr}${String(m).padStart(2,'0')}`})}
const isJson=b=>{try{JSON.parse(b.toString());return null}catch(e){return 'not JSON'}};
const readJson=f=>{const b=fs.readFileSync(f);return JSON.parse((f.endsWith('.gz')?zlib.gunzipSync(b):b).toString())};
const done=e=>e&&e.status&&e.status.type&&e.status.type.completed;
async function season(sp,y,{dir=DATA,pause=400,log=console.log}={}){const s=SP[sp],res=[],ids=new Map(),nowM=new Date().toISOString().slice(0,7).replace('-','');
 const common={source:'espn',sport:sp,season:y,license:LIC,dir,gzip:true,check:isJson,minBytes:2};
 for(const ym of months(sp,y)){if(ym>nowM)break;
  const r=await download({...common,family:'scoreboard',url:`${BASE}${s.p}/scoreboard?dates=${ym}&limit=1000${s.q}`,dest:`raw/espn/${sp}/${y}/scoreboard/${ym}.json.gz`,refresh:ym>=nowM});res.push(r);
  if(r.status==='complete')for(const e of readJson(path.join(dir,r.raw_path)).events||[])if(done(e))ids.set(String(e.id),e.date);
  if(!r.skipped)await sleep(pause)}
 log(`ESPN ${sp} ${y}: ${ids.size} finished games`);
 for(const id of[...ids.keys()].sort()){const r=await download({...common,family:'summary',url:`${BASE}${s.p}/summary?event=${id}`,dest:`raw/espn/${sp}/${y}/summary/${id}.json.gz`});res.push(r);
  if(r.status==='failed')log(`FAILED  ${r.raw_path} ${r.error}`);if(!r.skipped)await sleep(pause)}
 return res}
// the season now: the year it started
const seasonOf=(sp,d=new Date())=>{const m=d.getMonth()+1,first=SP[sp].m[0];return m>=first?d.getFullYear():d.getFullYear()-1};
// a summary's pregame lines, one row per provider (used by the coverage report and, later, normalization)
function lines(j){return(j.pickcenter||[]).map(p=>({provider:p.provider&&p.provider.name||'',spread:p.spread??null,total:p.overUnder??null,
 homeML:p.homeTeamOdds&&p.homeTeamOdds.moneyLine!=null?p.homeTeamOdds.moneyLine:null,awayML:p.awayTeamOdds&&p.awayTeamOdds.moneyLine!=null?p.awayTeamOdds.moneyLine:null,details:p.details||''}))}
async function main(o){const sp=o.sport;if(!SP[sp]){console.log('Pick a league with --sport: '+Object.keys(SP).join(', '));return 2}
 const from=o.from??(sp==='nhl'?2019:2016),to=o.to??seasonOf(sp);let all=[];for(let y=from;y<=to;y++)all=all.concat(await season(sp,y,{pause:o.pause??400}));
 const n=s=>all.filter(x=>x.status===s&&!x.skipped).length;console.log(`done: ${n('complete')} downloaded, ${all.filter(x=>x.skipped).length} already had, ${n('missing')} not published, ${n('failed')} failed${n('failed')?' (run it again to retry)':''}`);return n('failed')?1:0}
if(require.main===module){const a=args();main(a).then(c=>process.exit(c))}
module.exports={SP,months,season,lines,seasonOf,main};
