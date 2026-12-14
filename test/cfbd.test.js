// The college football downloader (model/ingest/cfbd.js) against a fake CollegeFootballData: sends the key as a
// header and never writes it to the manifest, respects the call budget, gets play-by-play week by week from the
// calendar, and stops when the key is refused. Run: node test/cfbd.test.js
const assert=require('assert'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-cfbd-')),kdir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-cfbdk-'));let calls=0,deny=false;
const cal=[{season:2020,week:1,seasonType:'regular',startDate:'2020-09-01T00:00:00Z',endDate:'2020-09-08T00:00:00Z'},
 {season:2020,week:2,seasonType:'regular',startDate:'2020-09-08T00:00:00Z',endDate:'2020-09-15T00:00:00Z'},
 {season:2020,week:1,seasonType:'postseason',startDate:'2020-12-19T00:00:00Z',endDate:'2021-01-12T00:00:00Z'},
 {season:2020,week:1,seasonType:'spring_regular',startDate:'2020-03-01T00:00:00Z',endDate:'2020-03-08T00:00:00Z'},
 {season:2020,week:3,seasonType:'regular',startDate:'2099-01-01T00:00:00Z',endDate:'2099-01-08T00:00:00Z'}];
const srv=http.createServer((q,r)=>{calls++;if(deny||q.headers.authorization!=='Bearer secretkey99'){r.writeHead(401);return r.end()}
 const j=o=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o))};
 if(q.url.startsWith('/info'))return j({tierName:'Free',monthlyLimit:1000,remainingCalls:500});
 if(q.url.startsWith('/calendar'))return j(cal);
 if(q.url.startsWith('/plays'))return j([{id:'1',playText:'run'}]);
 return j([{id:1}])});
(async()=>{await new Promise(r=>srv.listen(0,r));process.env.SA_KEY_DIR=kdir;process.env.SA_CFBD_BASE=`http://127.0.0.1:${srv.address().port}/`;process.env.SA_DATA_DIR=dir;delete process.env.CFBD_API_KEY;
 fs.writeFileSync(path.join(kdir,'cfbd.key'),'secretkey99');
 const C=require('../model/ingest/cfbd.js'),quiet=()=>{};
 // season files: one per family per season, newest first within a family; calendar comes along with plays
 const S=C.seasonJobs({from:2019,to:2020,now:2026});assert.strictEqual(S.length,2*Object.keys(C.SEASON).length);
 assert.deepStrictEqual(S.slice(0,2).map(j=>[j.family,j.season]),[['games',2020],['games',2019]]);
 assert.ok(S[0].url.endsWith('games?year=2020&seasonType=both'));
 assert.deepStrictEqual(C.seasonJobs({from:2020,to:2020,only:['plays']}).map(j=>j.family),['calendar']);
 assert.ok(C.seasonJobs({from:2026,to:2026,now:2026,refresh:true}).every(j=>j.refresh));assert.ok(C.seasonJobs({from:2026,to:2026,now:2026}).every(j=>!j.refresh));
 // play weeks: regular and postseason weeks that have started; recent weeks refetched
 const P=C.playJobs(2020,cal,{now:Date.parse('2021-06-01')});
 assert.deepStrictEqual(P.map(j=>j.dest.split('/').pop()),['regular-01.json.gz','regular-02.json.gz','postseason-01.json.gz']);
 assert.ok(P[0].url.endsWith('plays?year=2020&week=1&seasonType=regular'));assert.ok(P.every(j=>!j.refresh));
 assert.ok(C.playJobs(2020,cal,{now:Date.parse('2021-01-13')})[2].refresh);
 // a budget of 3 calls: 3 files, the rest left for later
 let r=await C.fetchAll(S,{budget:3,dir,pause:0,log:quiet});assert.strictEqual(r.used,3);assert.strictEqual(r.filter(x=>x.status==='complete').length,3);
 assert.strictEqual(r.filter(x=>x.status==='deferred').length,S.length-3);
 // the key never reaches the manifest or the files
 const man=fs.readFileSync(path.join(dir,'manifests/cfbd.jsonl'),'utf8');assert.ok(!man.includes('secretkey99'));
 // second run: what it has costs nothing
 calls=0;r=await C.fetchAll(S,{budget:100,dir,pause:0,log:quiet});assert.strictEqual(calls,S.length-3);assert.strictEqual(r.used,S.length-3);
 // the whole thing: plays come from the downloaded calendar
 const out=[],log=console.log;console.log=(...a)=>out.push(a.join(' '));
 let code=await C.main({from:2020,to:2020,only:null});console.log=log;assert.strictEqual(code,0,out.join('\n'));
 assert.ok(fs.existsSync(path.join(dir,'raw/cfbd/cfb/2020/plays/postseason-01.json.gz')));assert.ok(!fs.existsSync(path.join(dir,'raw/cfbd/cfb/2020/plays/regular-03.json.gz')));
 assert.ok(out.some(l=>/500 of 1000 calls left/.test(l)));assert.ok(!out.join(' ').includes('secretkey99'));
 // a refused key stops the run at once
 deny=true;calls=0;console.log=(...a)=>out.push(a.join(' '));r=await C.fetchAll(C.seasonJobs({from:2018,to:2018}),{budget:100,dir,pause:0,log:console.log});console.log=log;
 assert.ok(r.stop);assert.strictEqual(r.length,1);assert.ok(out.some(l=>/refused the key/.test(l)));
 srv.close();for(const d of[dir,kdir])fs.rmSync(d,{recursive:true,force:true});console.log('cfbd: all checks passed')})().catch(e=>{console.error(e);process.exit(1)});
