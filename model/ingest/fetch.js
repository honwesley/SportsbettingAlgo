// Sports Algo model data: the one downloader every source uses. Each file is downloaded to a temporary name,
// checked, then renamed, so an interrupted run never leaves a half file that looks complete. Every download is
// recorded in data/manifests/<source>.jsonl (url, time, HTTP status, bytes, sha256, path, license). A file that
// is already in the manifest with a matching checksum is skipped, so a run can be stopped and started again.
// Free sources only. No keys are written to the manifest.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');

const ROOT=path.resolve(__dirname,'../..');
const DATA=process.env.SA_DATA_DIR||path.join(ROOT,'data');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const sha256=file=>new Promise((res,rej)=>{const h=crypto.createHash('sha256');fs.createReadStream(file).on('data',d=>h.update(d)).on('end',()=>res(h.digest('hex'))).on('error',rej)});

// the manifest: one JSON line per download attempt; the newest complete line for a path wins
function manifestPath(source,dir=DATA){return path.join(dir,'manifests',source+'.jsonl')}
function readManifest(source,dir=DATA){const p=manifestPath(source,dir);if(!fs.existsSync(p))return new Map();
 const m=new Map();for(const l of fs.readFileSync(p,'utf8').split('\n')){if(!l.trim())continue;try{const r=JSON.parse(l);if(r.status==='complete')m.set(r.raw_path,r)}catch(e){}}return m}
function appendManifest(source,rec,dir=DATA){const p=manifestPath(source,dir);fs.mkdirSync(path.dirname(p),{recursive:true});fs.appendFileSync(p,JSON.stringify(rec)+'\n')}

// one file. o: {source, sport, family, season, url, dest (relative to the data folder), license, refresh, dir,
// retries, minBytes, headers, gzip, check(buf) -> reason to reject or null}. Returns the manifest record ('skipped' when it was already there).
async function download(o){const dir=o.dir||DATA,dest=path.join(dir,o.dest),rel=path.relative(dir,dest).split(path.sep).join('/');
 const have=readManifest(o.source,dir).get(rel);
 if(have&&!o.refresh&&fs.existsSync(dest)&&await sha256(dest)===have.sha256)return Object.assign({},have,{skipped:true});
 fs.mkdirSync(path.dirname(dest),{recursive:true});const tmp=dest+'.part';
 const base={source:o.source,sport:o.sport,dataset_family:o.family,season:o.season??null,requested_url:o.url,raw_path:rel,license:o.license||'',parser_version:null};
 let last;for(let a=0;a<=(o.retries??4);a++){
  if(a)await sleep(Math.min(30000,(o.backoff??1000)*2**(a-1))*(0.75+Math.random()/2));
  const t0=new Date().toISOString();
  try{const r=await fetch(o.url,{headers:Object.assign({'User-Agent':'sports-algo-data/1.0'},o.headers||{})});
   if(r.status===404){const rec=Object.assign(base,{requested_at_utc:t0,received_at_utc:new Date().toISOString(),http_status:404,status:'missing',error:'not found'});appendManifest(o.source,rec,dir);return rec}
   if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{http:r.status,retry:r.status>=500||r.status===429});
   let buf=Buffer.from(await r.arrayBuffer());
   if(o.check){const why=o.check(buf);if(why)throw Object.assign(new Error(why),{retry:false})}
   // JSON from per-game APIs is stored gzipped (o.gzip) to save space; the checksum is of the stored bytes
   if(o.gzip)buf=zlib.gzipSync(buf,{level:9,mtime:0});
   if(buf.length<(o.minBytes??1))throw Object.assign(new Error(`only ${buf.length} bytes`),{retry:true});
   const sum=crypto.createHash('sha256').update(buf).digest('hex');
   // a refreshed file that hasn't changed: nothing to keep, nothing to record
   if(have&&have.sha256===sum&&fs.existsSync(dest)&&await sha256(dest)===sum)return Object.assign({},have,{skipped:true,unchanged:true});
   fs.writeFileSync(tmp,buf);
   // raw files are never overwritten: a changed file keeps the old copy under versions/, named by when it was fetched
   let superseded=null;if(fs.existsSync(dest)){const v=path.join(path.dirname(dest),'versions'),stamp=String(have&&have.received_at_utc||new Date(fs.statSync(dest).mtimeMs).toISOString()).replace(/[:.]/g,'-');
    fs.mkdirSync(v,{recursive:true});const old=path.join(v,stamp+'_'+path.basename(dest));fs.renameSync(dest,old);superseded=path.relative(dir,old).split(path.sep).join('/')}
   fs.renameSync(tmp,dest);
   const rec=Object.assign(base,{superseded,requested_at_utc:t0,received_at_utc:new Date().toISOString(),http_status:r.status,content_type:r.headers.get('content-type')||'',byte_count:buf.length,sha256:sum,status:'complete',error:null});
   appendManifest(o.source,rec,dir);return rec}
  catch(e){last=e;try{fs.unlinkSync(tmp)}catch(x){}if(e.retry===false||(e.http&&!e.retry))break}}
 const rec=Object.assign(base,{requested_at_utc:new Date().toISOString(),http_status:last&&last.http||null,status:'failed',error:String(last&&last.message||last)});
 appendManifest(o.source,rec,dir);return rec}

// many files, one at a time, with a pause between requests (be polite to free sources)
async function downloadAll(jobs,{pause=500,log=console.log}={}){const out=[];for(const j of jobs){const r=await download(j);out.push(r);
  log(`${r.skipped?'have   ':r.status==='complete'?'got    ':r.status==='missing'?'missing':'FAILED '} ${r.raw_path}${r.byte_count&&!r.skipped?` (${(r.byte_count/1e6).toFixed(1)} MB)`:''}${r.error&&r.status==='failed'?' '+r.error:''}`);
  if(!r.skipped)await sleep(pause)}return out}

module.exports={ROOT,DATA,download,downloadAll,readManifest,appendManifest,manifestPath,sha256};
