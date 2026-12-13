// The model's downloader (model/ingest/fetch.js) against a local web server: downloads once, skips what it has,
// keeps old copies when a refreshed file changes, retries server errors, records 404s, never leaves half files.
// Also the NFL job list and the coverage CSV parser. Run: node test/ingest.test.js
const assert=require('assert'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const F=require('../model/ingest/fetch.js'),N=require('../model/ingest/nflverse.js'),C=require('../model/ingest/coverage-nfl.js');
let body='a,b\n1,2\n',hits={},fail500=0;
const srv=http.createServer((q,r)=>{hits[q.url]=(hits[q.url]||0)+1;
 if(q.url==='/missing'){r.writeHead(404);return r.end()}
 if(q.url==='/flaky'&&fail500>0){fail500--;r.writeHead(500);return r.end('oops')}
 if(q.url==='/short'){r.writeHead(200);return r.end('x')}
 r.writeHead(200,{'content-type':'text/csv'});r.end(body)});
(async()=>{await new Promise(r=>srv.listen(0,r));const U='http://127.0.0.1:'+srv.address().port,dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-ingest-'));
 const job=(o)=>Object.assign({source:'test',sport:'nfl',family:'games',season:2025,dir,retries:2,backoff:5,license:'test'},o);
 // first download: file, checksum and manifest line
 let r=await F.download(job({url:U+'/a.csv',dest:'raw/test/a.csv'}));
 assert.strictEqual(r.status,'complete');assert.strictEqual(fs.readFileSync(path.join(dir,'raw/test/a.csv'),'utf8'),body);
 assert.strictEqual(r.sha256,crypto.createHash('sha256').update(body).digest('hex'));assert.strictEqual(r.byte_count,body.length);
 for(const k of['source','sport','dataset_family','season','requested_url','raw_path','license','requested_at_utc','received_at_utc','http_status','byte_count','sha256','status'])assert.ok(k in r,k);
 // again: skipped, no request
 const h0=hits['/a.csv'];r=await F.download(job({url:U+'/a.csv',dest:'raw/test/a.csv'}));assert.ok(r.skipped);assert.strictEqual(hits['/a.csv'],h0);
 // a file changed on disk is fetched again
 fs.writeFileSync(path.join(dir,'raw/test/a.csv'),'tampered');r=await F.download(job({url:U+'/a.csv',dest:'raw/test/a.csv'}));assert.strictEqual(r.status,'complete');assert.ok(!r.skipped);
 assert.strictEqual(fs.readFileSync(path.join(dir,'raw/test/a.csv'),'utf8'),body);
 // refresh with the same content: no new manifest line, no version kept
 const lines=()=>fs.readFileSync(F.manifestPath('test',dir),'utf8').trim().split('\n').length,n0=lines();
 r=await F.download(job({url:U+'/a.csv',dest:'raw/test/a.csv',refresh:true}));assert.ok(r.unchanged);assert.strictEqual(lines(),n0);
 // refresh with new content: the old copy moves to versions/, the manifest names it
 body='a,b\n1,2\n3,4\n';r=await F.download(job({url:U+'/a.csv',dest:'raw/test/a.csv',refresh:true}));
 assert.ok(r.superseded&&r.superseded.startsWith('raw/test/versions/'));assert.strictEqual(fs.readFileSync(path.join(dir,r.superseded),'utf8'),'a,b\n1,2\n');
 assert.strictEqual(fs.readFileSync(path.join(dir,'raw/test/a.csv'),'utf8'),body);assert.strictEqual(F.readManifest('test',dir).get('raw/test/a.csv').sha256,r.sha256);
 // 404: recorded as missing, no file
 r=await F.download(job({url:U+'/missing',dest:'raw/test/m.csv'}));assert.strictEqual(r.status,'missing');assert.ok(!fs.existsSync(path.join(dir,'raw/test/m.csv')));
 // server errors are retried
 fail500=2;r=await F.download(job({url:U+'/flaky',dest:'raw/test/f.csv'}));assert.strictEqual(r.status,'complete');assert.strictEqual(hits['/flaky'],3);
 // too-short body fails after retries, leaving no file and no .part
 r=await F.download(job({url:U+'/short',dest:'raw/test/s.csv',minBytes:5}));assert.strictEqual(r.status,'failed');
 assert.ok(!fs.existsSync(path.join(dir,'raw/test/s.csv'))&&!fs.existsSync(path.join(dir,'raw/test/s.csv.part')));
 // failed and missing files are not counted as had
 assert.ok(!F.readManifest('test',dir).has('raw/test/s.csv'));
 // the NFL job list: families start in their first season, the current season and games.csv are refreshed
 const J=N.jobs({from:2011,to:2026,now:2026});assert.ok(J.find(j=>j.family==='games'&&j.refresh));
 assert.ok(!J.find(j=>j.family==='participation'&&j.season<2016));assert.ok(!J.find(j=>j.family==='snap_counts'&&j.season<2012));
 assert.ok(J.filter(j=>j.season===2026).every(j=>j.refresh));assert.ok(J.filter(j=>j.season===2020).every(j=>!j.refresh));
 assert.strictEqual(N.seasonOf(new Date('2026-12-13')),2026);assert.strictEqual(N.seasonOf(new Date('2027-02-01')),2026);
 assert.deepStrictEqual(N.jobs({from:2020,to:2020,only:['pbp']}).map(j=>j.dest),['raw/nflverse/nfl/2020/pbp.csv.gz']);
 // CSV with quoted commas and quotes
 assert.deepStrictEqual(C.splitCsv('1,"a, b","say ""hi""",'),['1','a, b','say "hi"','']);
 srv.close();fs.rmSync(dir,{recursive:true,force:true});console.log('ingest: all checks passed')})().catch(e=>{console.error(e);process.exit(1)});
