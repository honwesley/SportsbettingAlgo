// The NHL, ESPN-odds, hoopR and Retrosheet downloaders against a local fake server: which files they ask for,
// where they put them, gzip and file-type checks, and that a second run downloads nothing. Run: node test/ingest-sources.test.js
const assert=require('assert'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib');
let hits={};
const sched={gameWeek:[{date:'2020-10-05',games:[{id:2020020001,gameType:2,gameState:'OFF'},{id:2020020002,gameType:2,gameState:'FUT'},{id:2020010001,gameType:1,gameState:'OFF'},{id:2019030001,gameType:3,gameState:'FINAL'}]}]};
const board={events:[{id:'401',date:'2020-10-02',status:{type:{completed:true}}},{id:'402',date:'2020-10-03',status:{type:{completed:false}}}]};
const srv=http.createServer((q,r)=>{hits[q.url]=(hits[q.url]||0)+1;const u=q.url,j=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o))};
 if(u.startsWith('/web/schedule/2020-10-0'))return j(sched);
 if(u.startsWith('/web/schedule/'))return j({gameWeek:[]});
 if(u.startsWith('/web/gamecenter/'))return j({id:+u.split('/')[3],plays:[{typeDescKey:'goal'}]});
 if(u.startsWith('/stats/shiftcharts'))return j({data:[{shiftNumber:1}],total:1});
 if(u==='/mp/shots_2020.zip'){r.writeHead(200);return r.end(Buffer.concat([Buffer.from('PK'),Buffer.alloc(200)]))}
 if(u==='/mp/shots_2021.zip'){r.writeHead(200);return r.end('<html>'+' '.repeat(200)+'</html>')}
 if(u.startsWith('/espn/basketball/nba/scoreboard?dates=202010'))return j(board);
 if(u.startsWith('/espn/basketball/nba/scoreboard'))return j({events:[]});
 if(u==='/espn/basketball/nba/summary?event=401')return j({pickcenter:[{provider:{name:'consensus'},spread:-3.5,overUnder:221,homeTeamOdds:{moneyLine:-160},awayTeamOdds:{moneyLine:140},details:'LAL -3.5'}]});
 if(u==='/espn/basketball/nba/summary?event=bad'){r.writeHead(200);return r.end('<html>')}
 r.writeHead(404);r.end()});
(async()=>{await new Promise(r=>srv.listen(0,r));const U='http://127.0.0.1:'+srv.address().port,dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-src-'));
 process.env.SA_NHL_WEB=U+'/web/';process.env.SA_NHL_STATS=U+'/stats/';process.env.SA_MONEYPUCK=U+'/mp/';process.env.SA_ESPN_BASE=U+'/espn/';
 const NHL=require('../model/ingest/nhl.js'),E=require('../model/ingest/espn-odds.js'),H=require('../model/ingest/hoopr.js'),R=require('../model/ingest/retrosheet.js'),F=require('../model/ingest/fetch.js');
 const quiet=()=>{},gz=f=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir,f))).toString());
 // NHL: finished regular-season and playoff games of that season only; pbp and shifts stored gzipped
 assert.deepStrictEqual(NHL.gamesIn(sched).map(g=>g.id),[2020020001,2019030001]);
 let res=await NHL.season(2020,{dir,pause:0,now:2026,log:quiet});
 assert.strictEqual(gz('raw/nhl/nhl/2020/pbp/2020020001.json.gz').id,2020020001);
 assert.strictEqual(gz('raw/nhl/nhl/2020/shifts/2020020001.json.gz').total,1);
 assert.ok(!fs.existsSync(path.join(dir,'raw/nhl/nhl/2020/pbp/2019030001.json.gz')),'last season\'s game id is left out');
 assert.ok(fs.existsSync(path.join(dir,'raw/moneypuck/nhl/2020/shots.zip')));
 assert.ok(res.filter(r=>r.dataset_family==='schedule').length>=40,'a week of schedule at a time');
 assert.ok(!res.some(r=>r.status==='failed'));
 // second run: nothing downloaded again
 const h=JSON.stringify(hits);res=await NHL.season(2020,{dir,pause:0,now:2026,log:quiet});assert.ok(res.every(r=>r.skipped));assert.strictEqual(JSON.stringify(hits),h);
 // MoneyPuck page that isn't a zip: failed, not saved, not retried
 hits={};res=await NHL.season(2021,{dir,pause:0,now:2026,only:['moneypuck'],log:quiet});
 assert.strictEqual(res[0].status,'failed');assert.strictEqual(hits['/mp/shots_2021.zip'],1);assert.ok(!fs.existsSync(path.join(dir,'raw/moneypuck/nhl/2021/shots.zip')));
 assert.strictEqual(NHL.seasonOf(new Date('2026-12-13')),2026);assert.strictEqual(NHL.seasonOf(new Date('2027-03-01')),2026);
 // ESPN: month scoreboards, then summaries of finished games only
 assert.deepStrictEqual(E.months('nba',2020),['202010','202011','202012','202101','202102','202103','202104','202105','202106','202107','202108','202109']);
 assert.deepStrictEqual(E.months('cfb',2023),['202308','202309','202310','202311','202312','202401']);
 res=await E.season('nba',2020,{dir,pause:0,log:quiet});
 assert.ok(fs.existsSync(path.join(dir,'raw/espn/nba/2020/summary/401.json.gz')));assert.ok(!fs.existsSync(path.join(dir,'raw/espn/nba/2020/summary/402.json.gz')));
 assert.deepStrictEqual(E.lines(gz('raw/espn/nba/2020/summary/401.json.gz')),[{provider:'consensus',spread:-3.5,total:221,homeML:-160,awayML:140,details:'LAL -3.5'}]);
 assert.deepStrictEqual(E.lines({}),[]);
 assert.strictEqual(E.seasonOf('mlb',new Date('2026-12-13')),2026);assert.strictEqual(E.seasonOf('nba',new Date('2027-01-10')),2026);
 // a page that isn't JSON is rejected
 const bad=await F.download({source:'espn',sport:'nba',family:'summary',season:2020,url:U+'/espn/basketball/nba/summary?event=bad',dest:'raw/espn/nba/2020/summary/bad.json.gz',dir,gzip:true,minBytes:2,check:b=>{try{JSON.parse(b);return null}catch(e){return 'not JSON'}}});
 assert.strictEqual(bad.status,'failed');assert.strictEqual(bad.error,'not JSON');
 // hoopR and Retrosheet job lists
 const J=H.jobs({sports:['nba'],from:2025,to:2026,now:2026});assert.strictEqual(J.length,8);
 assert.ok(J.find(j=>j.url.endsWith('espn_nba_schedules/nba_schedule_2026.parquet')&&j.refresh));assert.ok(J.filter(j=>j.season===2025).every(j=>!j.refresh));
 assert.ok(H.jobs({sports:['cbb'],from:2026,to:2026,only:['schedule']})[0].url.endsWith('espn_mens_college_basketball_schedules/mbb_schedule_2026.parquet'));
 assert.strictEqual(J[0].check(Buffer.from('PAR1xxxx')),null);assert.ok(J[0].check(Buffer.from('<html>')));
 assert.strictEqual(H.seasonOf(new Date('2026-12-13')),2027);assert.strictEqual(H.seasonOf(new Date('2027-04-01')),2027);
 assert.deepStrictEqual(R.jobs({from:2023,to:2023}).map(j=>j.dest),['raw/retrosheet/mlb/2023/events.zip','raw/retrosheet/mlb/2023/postseason.zip','raw/retrosheet/mlb/2023/gamelogs.zip']);
 srv.close();fs.rmSync(dir,{recursive:true,force:true});console.log('ingest sources: all checks passed')})().catch(e=>{console.error(e);process.exit(1)});
