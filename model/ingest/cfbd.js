// Sports Algo model data: college football from CollegeFootballData (CFBD), with Wesley's FREE key
// (~/.sports-algo/cfbd.key, see keys.js). The free tier allows 1,000 calls a month, so every file here is one call,
// a file already downloaded costs nothing, and the run checks how many calls are left before it starts and stops
// short of the limit. Season = the year it starts (2026 = the 2026 season and its bowls in January 2027).
// Per season (14 calls): games (scores, all divisions), betting lines, advanced team game stats, EPA (PPA) by game,
// drives, pregame win probabilities, SP+, Elo, SRS, FPI, team recruiting, team talent, FBS teams, calendar.
// SP+, Elo, SRS and FPI are END-OF-SEASON ratings: using them to predict that same season's games leaks the future.
// Play-by-play (--only plays) is one call per week, about 17 a season.
//   node model/ingest/cfbd.js                      2011 to now, season files first, then play-by-play while calls last
//   node model/ingest/cfbd.js --only games,lines   just those
//   node model/ingest/cfbd.js --dry                list what it would fetch and how many calls that is
//   node model/ingest/cfbd.js --refresh            fetch this season's files again (after more games are played)
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{download,readManifest,DATA}=require('./fetch.js'),{args}=require('./cli.js'),K=require('./keys.js');
const BASE=K.API.cfbd,LIC='CollegeFootballData.com (free tier, personal use; credit CollegeFootballData.com)';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SEASON={games:'games?year={y}&seasonType=both',lines:'lines?year={y}&seasonType=both',advanced:'stats/game/advanced?year={y}&seasonType=both',
 ppa:'ppa/games?year={y}&seasonType=both',drives:'drives?year={y}&seasonType=both',pregame_wp:'metrics/wp/pregame?year={y}&seasonType=both',
 sp:'ratings/sp?year={y}',elo:'ratings/elo?year={y}',srs:'ratings/srs?year={y}',fpi:'ratings/fpi?year={y}',
 recruiting:'recruiting/teams?year={y}',talent:'talent?year={y}',teams:'teams/fbs?year={y}',calendar:'calendar?year={y}'};
const seasonOf=(d=new Date())=>d.getMonth()>=7?d.getFullYear():d.getFullYear()-1;
const isJson=b=>{try{JSON.parse(b.toString());return null}catch(e){return 'not JSON'}};
const readJson=f=>{const b=fs.readFileSync(f);return JSON.parse((f.endsWith('.gz')?zlib.gunzipSync(b):b).toString())};
// season-level files, in the order they matter for the model
function seasonJobs({from=2011,to=seasonOf(),only=null,now=seasonOf(),refresh=false}={}){const out=[];
 for(const[f,q]of Object.entries(SEASON))if(!only||only.includes(f)||f==='calendar'&&only.includes('plays'))for(let y=to;y>=from;y--)
  out.push(job(f,y,q.replace('{y}',y),`raw/cfbd/cfb/${y}/${f}.json.gz`,refresh&&y>=now));
 return out}
function job(f,y,q,dest,refresh){return{source:'cfbd',sport:'cfb',family:f,season:y,url:BASE+q,dest,license:LIC,refresh,gzip:true,check:isJson,minBytes:2,retries:2}}
// play-by-play: one call per week that has started, from the season's calendar. A week that ended less than
// 3 days ago is fetched again next run, since its games may not all be in yet.
function playJobs(y,cal,{now=Date.now()}={}){return(cal||[]).filter(w=>/^(regular|postseason)$/.test(w.seasonType)&&Date.parse(w.startDate)<=now)
 .map(w=>job('plays',y,`plays?year=${y}&week=${w.week}&seasonType=${w.seasonType}`,`raw/cfbd/cfb/${y}/plays/${w.seasonType}-${String(w.week).padStart(2,'0')}.json.gz`,Date.parse(w.endDate)+3*864e5>now))}
// what still needs a call: not in the manifest with a matching file (refresh always needs one)
function needed(J,dir=DATA){const m=readManifest('cfbd',dir);return J.filter(j=>j.refresh||!(m.has(j.dest)&&fs.existsSync(path.join(dir,j.dest))))}
async function remaining(){const r=await fetch(BASE+'info',{headers:K.authHeaders('cfbd')});if(!r.ok)throw new Error(`CFBD /info answered HTTP ${r.status}`);return K.usage(await r.json())}
// fetch jobs until the call budget runs out; stops at once if the key is refused or the limit is hit
async function fetchAll(J,{budget,dir=DATA,pause=700,log=console.log}){const res=[];let used=0;const headers=K.authHeaders('cfbd');
 for(const j of J){const want=j.refresh||needed([j],dir).length;if(want&&used>=budget){res.push({raw_path:j.dest,status:'deferred'});continue}
  const r=await download({...j,dir,headers});if(!r.skipped||r.unchanged)used+=r.status==='failed'?3:1;res.push(r);
  log(`${r.skipped?'have   ':r.status==='complete'?'got    ':r.status==='missing'?'missing':'FAILED '} ${r.raw_path}${r.status==='failed'?' '+r.error:''}`);
  if(r.status==='failed'&&/HTTP (401|403|429)/.test(r.error||'')){log(r.error.includes('429')?'CFBD says the monthly limit is used up. Run again after it resets.':'CFBD refused the key. Check it with: node model/ingest/keys.js check cfbd');res.stop=true;break}
  if(!r.skipped)await sleep(pause)}
 res.used=used;return res}
async function main(o){const from=o.from??2011,to=o.to??seasonOf(),only=o.only,dir=DATA,refresh=process.argv.includes('--refresh');
 const S=seasonJobs({from,to,only,refresh});
 if(o.dry){const n=needed(S,dir);console.log(`${n.length} season files to fetch (${S.length-n.length} already here), 1 call each.`);if(!only||only.includes('plays'))console.log('Play-by-play: about 17 calls per season, listed once each calendar is downloaded.');return 0}
 const u=await remaining(),keep=20,budget=Math.max(0,(u.remaining??0)-keep);
 console.log(`CFBD ${u.tier} tier: ${u.remaining} of ${u.limit} calls left this month${u.resetAt?` (resets ${u.resetAt})`:''}. Using up to ${budget}, keeping ${keep} spare.`);
 let all=await fetchAll(S.filter(j=>!only||only.includes(j.family)||j.family==='calendar'),{budget,dir});let used=all.used;
 if(!all.stop&&(!only||only.includes('plays'))){let P=[];for(let y=to;y>=from;y--){const f=path.join(dir,`raw/cfbd/cfb/${y}/calendar.json.gz`);if(fs.existsSync(f))P=P.concat(playJobs(y,readJson(f)))}
  const r=await fetchAll(P,{budget:budget-used,dir});used+=r.used;all=all.concat(r)}
 const n=s=>all.filter(x=>x.status===s&&!x.skipped).length;
 console.log(`done: ${n('complete')} downloaded, ${all.filter(x=>x.skipped).length} already had, ${n('missing')} not published, ${n('failed')} failed, ${n('deferred')} left for next month (${used} calls used)`);
 return n('failed')?1:0}
if(require.main===module){main(args()).then(c=>process.exit(c),e=>{console.log(e.message);process.exit(1)})}
module.exports={SEASON,seasonJobs,playJobs,needed,fetchAll,seasonOf,main};
