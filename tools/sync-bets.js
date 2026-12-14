#!/usr/bin/env node
// Sports Algo: keep the bet files on this Mac in step with your phone, through your secret sync gist
// (the same one js/shared/sync.js uses in the browser). Each run reads the gist and your files in Logs/,
// combines them (the newest edit of each bet wins, removed bets stay removed: BT.merge), writes any file that changed
// and sends anything new back to the gist. Files it keeps up to date, when they exist:
//   Logs/sports-algo-bets.json (the single bet file: only its bets, removed list and summary change; your name,
//   password and settings in it are left alone) and the profile folder's bets-open.json, bets-settled.json,
//   bets-removed.json and bet-summary.json.
// Set up once:   node tools/sync-bets.js --setup      (asks for the GitHub token; kept in Logs/sync.json, which git ignores)
// Run:           node tools/sync-bets.js              (one sync)   --watch (every minute)   --dry (show, change nothing)
// The paper-pick recorder (tools/record-picks.js) runs it every minute by itself once Logs/sync.json exists.
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const GFILE='sports-algo-bets-sync.json',API='https://api.github.com';

// the site's bet code (shared with the recorder: loaded once into this process's globals)
function bt(){try{return vm.runInThisContext('BT')}catch(e){vm.runInThisContext(fs.readFileSync(path.join(ROOT,'js/core/bets.js'),'utf8'),{filename:'js/core/bets.js'});return vm.runInThisContext('BT')}}

const when=b=>String(b.mod||b.setAt||b.at||'');
const sig=(list,del)=>(list||[]).map(b=>b.id+'~'+when(b)+'~'+(b.res||'')).sort().join('|')+'#'+(del||[]).map(d=>d.id+'~'+d.deleted_at).sort().join('|');
const nrm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const same=(a,b)=>!a||!b||(a.id&&b.id?a.id===b.id:nrm(a.name)===nrm(b.name));
const readJ=f=>{try{const t=fs.readFileSync(f,'utf8');return t.trim()?JSON.parse(t):null}catch(e){if(e.code==='ENOENT')return null;throw new Error(`Can't read ${f}: ${e.message}`)}};
const json=v=>JSON.stringify(v,null,2)+'\n';
function writeAtomic(f,text){const tmp=f+'.sync-tmp';fs.writeFileSync(tmp,text,{mode:0o600});fs.renameSync(tmp,f)}

function make(dir){
 const LOGS=path.resolve(dir||path.join(ROOT,'Logs')),CFG=path.join(LOGS,'sync.json');
 const cfg=()=>readJ(CFG)||{};
 const setCfg=p=>{const v=Object.assign(cfg(),p);for(const k of Object.keys(v))if(v[k]==null)delete v[k];fs.mkdirSync(LOGS,{recursive:true});writeAtomic(CFG,json(v));return v};
 const BT=bt();
 async function api(p,opt={},tok=cfg().token){if(typeof fetch!=='function')throw new Error('This needs Node 18 or newer (it uses fetch). Check with: node -v');
  const r=await fetch(API+p,Object.assign({},opt,{headers:Object.assign({Accept:'application/vnd.github+json',Authorization:'Bearer '+tok,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'sports-algo-sync'},opt.body?{'Content-Type':'application/json'}:{})}));
  if(!r.ok){const e=new Error(r.status===401?'GitHub turned the token down (wrong, expired or revoked): run node tools/sync-bets.js --setup with a new one':r.status===404?'not found':`GitHub answered ${r.status}`);e.status=r.status;throw e}
  return r.status===204?null:r.json()}
 async function gist(){const c=cfg();
  if(c.gist){try{return await api('/gists/'+encodeURIComponent(c.gist))}catch(e){if(e.status!==404)throw e;setCfg({gist:null})}}
  for(let p=1;p<=10;p++){const L=await api(`/gists?per_page=100&page=${p}`);const g=(L||[]).find(x=>x.files&&x.files[GFILE]);
   if(g){setCfg({gist:g.id});return api('/gists/'+g.id)}if(!L||L.length<100)break}
  return null}
 async function contentOf(g){const f=g&&g.files&&g.files[GFILE];if(!f)return '';if(f.truncated&&f.raw_url){const r=await fetch(f.raw_url);return r.ok?r.text():''}return f.content||''}

 // the bet records on this Mac: the single file and the profile folder (each only if it's there)
 function local(){const F=BT.FOLDER,S=[];let owner=null;
  const file=path.join(LOGS,BT.FILE),fo=readJ(file);
  if(fo){const o=BT.fromFile(fo);owner=o.owner;S.push({kind:'file',path:file,raw:fo,bets:o.bets,deleted:o.deleted,owner:o.owner})}
  const acc=readJ(path.join(LOGS,F.account));
  if(acc&&acc.id){const part=n=>readJ(path.join(LOGS,n))||{};const pub=[...(part(F.open).bets||[]),...(part(F.settled).bets||[])];
   const ow={name:acc.name||'',id:acc.id};if(owner&&!same(owner,ow))throw new Error(`Logs/${BT.FILE} (${owner.name}) and the profile folder (${ow.name}) belong to different people; sync one of them by hand.`);
   owner=owner||ow;S.push({kind:'folder',bets:pub.map(BT.fromPublic).filter(Boolean),deleted:(part(F.removed).deleted||[]).filter(d=>d&&d.id),owner:ow})}
  return{S,owner}}

 // one sync. dry: show what would change, write nothing. Returns a summary
 async function run({dry=false}={}){const c=cfg();if(!c.token)throw new Error('Not set up: run node tools/sync-bets.js --setup');
  const{S,owner}=local();if(!S.length)throw new Error(`No bet file in ${LOGS} (${BT.FILE} or the profile folder's account.json). Log in on the site once first.`);
  const g=await gist();let R=null;
  if(g){const t=(await contentOf(g)).trim();if(t){try{R=BT.fromFile(t)}catch(e){R=null}}}
  if(R&&R.owner&&owner&&!same(R.owner,owner))throw new Error(`The sync gist holds ${R.owner.name}'s bets, but the files here are ${owner.name}'s.`);
  let M={bets:[],deleted:[]};for(const s of S)M=BT.merge(M.bets,M.deleted,s.bets,s.deleted);if(R)M=BT.merge(M.bets,M.deleted,R.bets,R.deleted);
  const want=sig(M.bets,M.deleted),out={n:M.bets.length,wrote:[],gist:false,fromGist:0,toGist:0};
  if(R){const have=new Set(S.flatMap(s=>s.bets.map(b=>b.id)));out.fromGist=M.bets.filter(b=>!have.has(b.id)).length;const rid=new Set(R.bets.map(b=>b.id));out.toGist=M.bets.filter(b=>!rid.has(b.id)).length}
  else out.toGist=M.bets.length;
  // a copy of the files as they were, the first time this runs
  const bk=path.join(LOGS,'backups','before-sync');
  if(!dry&&!fs.existsSync(bk)){fs.mkdirSync(bk,{recursive:true});for(const n of[BT.FILE,...Object.values(BT.FOLDER)]){const f=path.join(LOGS,n);if(fs.existsSync(f))fs.copyFileSync(f,path.join(bk,n))}}
  for(const s of S){if(sig(s.bets,s.deleted)===want)continue;
   if(s.kind==='file'){const fresh=BT.toFile(M.bets,M.deleted,s.owner||owner),o=Object.assign({},s.raw,{updated_at:fresh.updated_at,summary:fresh.summary,bets:fresh.bets,deleted:fresh.deleted});
    if(!dry)writeAtomic(s.path,json(o));out.wrote.push(BT.FILE)}
   else{const F=BT.toFolder(Object.assign(BT.toFile(M.bets,M.deleted,owner),{user:null}));
    for(const n of[BT.FOLDER.open,BT.FOLDER.settled,BT.FOLDER.removed,BT.FOLDER.summary]){const f=path.join(LOGS,n),t=json(F[n]);let old='';try{old=fs.readFileSync(f,'utf8')}catch(e){}
     if(old!==t){if(!dry)writeAtomic(f,t);out.wrote.push(n)}}}}
  if(!R||sig(R.bets,R.deleted)!==want){
   const P=BT.toFile(M.bets,M.deleted,owner?{name:owner.name,id:owner.id}:null);delete P.user;P.note='Synced by Sports Algo (js/shared/sync.js, tools/sync-bets.js). Keep this gist secret.';
   const body=JSON.stringify(P,null,1)+'\n';
   if(!dry){if(g)await api('/gists/'+g.id,{method:'PATCH',body:JSON.stringify({files:{[GFILE]:{content:body}}})});
    else{const n=await api('/gists',{method:'POST',body:JSON.stringify({description:'Sports Algo bet sync (secret, do not share)',public:false,files:{[GFILE]:{content:body}}})});setCfg({gist:n.id})}}
   out.gist=true}
  if(!dry)setCfg({last:new Date().toISOString(),n:out.n});return out}

 async function setup(tok){tok=String(tok||'').trim();if(!/^(gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}$/.test(tok))throw new Error("That doesn't look like a GitHub token (it starts with ghp_ or github_pat_).");
  const u=await api('/user',{},tok);setCfg({token:tok,login:u&&u.login||'',gist:null});return u&&u.login}
 // the recorder calls this every pass: at most once a minute, quiet unless something moved
 let lastTry=0;
 async function tick(log){if(Date.now()-lastTry<55e3||!fs.existsSync(CFG))return null;lastTry=Date.now();
  try{const r=await run();if(r.wrote.length||r.gist)log&&log(`bet sync: ${r.fromGist?`${r.fromGist} new from the phone, `:''}${r.wrote.length?'updated '+[...new Set(r.wrote)].join(', '):'files already up to date'}${r.gist?', gist updated':''} (${r.n} bets)`);return r}
  catch(e){log&&log('bet sync failed: '+e.message);return null}}
 return{run,setup,tick,cfg,CFG,LOGS,sig}}

const say=r=>`${r.n} bets · ${r.fromGist?`${r.fromGist} new from the gist · `:''}${r.wrote.length?'updated '+[...new Set(r.wrote)].join(', '):'files already up to date'}${r.gist?(r.toGist?` · sent ${r.toGist} to the gist`:' · gist updated'):' · gist already up to date'}`;
async function main(){const i=process.argv.indexOf('--logs'),S=make(i>0?process.argv[i+1]:null),A=process.argv;
 if(A.includes('--setup')){const rl=require('readline').createInterface({input:process.stdin,output:process.stdout});
  console.log('Paste your GitHub token (the one with only the gist box ticked) and press Return.\nMake one at https://github.com/settings/tokens/new?scopes=gist&description=Sports%20Algo%20bet%20sync');
  const tok=await new Promise(r=>rl.question('Token: ',r));rl.close();
  const who=await S.setup(tok);console.log(`Connected as ${who}. Saved in ${S.CFG} (git ignores the Logs folder).`);
  const r=await S.run();console.log('Synced: '+say(r));return}
 const dry=A.includes('--dry');
 const once=async()=>{try{const r=await S.run({dry});console.log(`${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}  ${dry?'(dry run, nothing written) ':''}${say(r)}`)}catch(e){console.log('Sync failed: '+e.message);process.exitCode=1}};
 await once();if(A.includes('--watch'))setInterval(once,60e3)}
if(require.main===module)main();
module.exports={make,sig};
