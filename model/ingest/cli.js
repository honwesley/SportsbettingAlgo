// Shared command-line handling for the downloaders: --from, --to, --only a,b, --dry, and the closing summary.
const{downloadAll}=require('./fetch.js');
function args(argv=process.argv.slice(2)){const get=k=>{const i=argv.indexOf(k);return i>=0?argv[i+1]:null};
 return{from:get('--from')?+get('--from'):null,to:get('--to')?+get('--to'):null,only:get('--only')?get('--only').split(','):null,sport:get('--sport'),dry:argv.includes('--dry'),pause:get('--pause')?+get('--pause'):null}}
async function run(name,J,{dry,pause}={}){if(dry){J.forEach(j=>console.log(j.dest,'<-',j.url));return 0}
 console.log(`${name}: ${J.length} files`);const r=await downloadAll(J,{pause:pause??500});
 const n=s=>r.filter(x=>x.status===s&&!x.skipped).length;
 console.log(`done: ${n('complete')} downloaded, ${r.filter(x=>x.skipped).length} already had, ${n('missing')} not published, ${n('failed')} failed${n('failed')?' (run it again to retry)':''}`);return n('failed')?1:0}
module.exports={args,run};
