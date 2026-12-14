// Bet sync through a secret gist: the browser side (js/shared/sync.js) and the Mac side (tools/sync-bets.js),
// against a fake GitHub gist API kept in memory. Run: node test/sync.test.js
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),assert=require('assert');
const ROOT=path.join(__dirname,'..');
let pass=0;const ok=(c,m)=>{assert.ok(c,m);pass++};

// ---------- a fake api.github.com (gists only) ----------
const GH={gists:{},n:0,calls:[],token:'ghp_'+'a'.repeat(36)};
async function fakeFetch(url,opt={}){const u=new URL(url),m=(opt.method||'GET').toUpperCase(),h=opt.headers||{};GH.calls.push(m+' '+u.pathname);
 const res=(st,b)=>({ok:st<300,status:st,json:async()=>b,text:async()=>JSON.stringify(b)});
 if(h.Authorization!=='Bearer '+GH.token)return res(401,{message:'Bad credentials'});
 if(u.pathname==='/user')return res(200,{login:'honwesley'});
 if(u.pathname==='/gists'&&m==='GET')return res(200,Object.values(GH.gists).map(g=>({id:g.id,html_url:g.html_url,files:Object.fromEntries(Object.keys(g.files).map(k=>[k,{filename:k}]))})));
 if(u.pathname==='/gists'&&m==='POST'){const b=JSON.parse(opt.body),id='g'+(++GH.n);ok(b.public===false,'a new gist is secret');
  GH.gists[id]={id,html_url:'https://gist.github.com/'+id,files:Object.fromEntries(Object.entries(b.files).map(([k,v])=>[k,{content:v.content}]))};return res(201,GH.gists[id])}
 const mm=u.pathname.match(/^\/gists\/(\w+)$/);if(mm){const g=GH.gists[mm[1]];if(!g)return res(404,{});
  if(m==='PATCH'){const b=JSON.parse(opt.body);for(const[k,v]of Object.entries(b.files))g.files[k]={content:v.content}}
  return res(200,{id:g.id,html_url:g.html_url,files:Object.fromEntries(Object.entries(g.files).map(([k,v])=>[k,{filename:k,content:v.content,truncated:false}]))})}
 return res(404,{})}
global.fetch=fakeFetch;
const GFILE='sports-algo-bets-sync.json';
const gistFile=()=>{const g=Object.values(GH.gists)[0];return g&&JSON.parse(g.files[GFILE].content)};

// ---------- the site's bet code ----------
vm.runInThisContext(fs.readFileSync(path.join(ROOT,'js/core/bets.js'),'utf8'),{filename:'bets.js'});
const BT=vm.runInThisContext('BT');
const OWNER={name:'Wesley Hon',id:'owner-1'};
const bet=(id,at,extra)=>Object.assign({id,at,mod:at,sp:'nba',gid:'401',gt:at,away:'LAL',home:'BOS',label:'BOS ML',rule:{m:'ml',p:'h',ex:'push'},listed:.6,cost:.6,stake:10,mdl:true,src:'rec'},extra||{});
const pub=b=>BT.toPublic(b);

(async()=>{
// ---------- the Mac: tools/sync-bets.js ----------
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-sync-'));
const file=path.join(dir,'sports-algo-bets.json');
const fileObj=BT.toFile([bet('a','2026-12-10T01:00:00.000Z'),bet('b','2026-12-11T01:00:00.000Z')],[],Object.assign({pass:{salt:'s',sha256:'h'}},OWNER));
fileObj.user={lll:{fmt:'am'}};fs.writeFileSync(file,JSON.stringify(fileObj,null,2));
// an older profile folder with one of those bets and one only it has
const F=BT.FOLDER;fs.writeFileSync(path.join(dir,F.account),JSON.stringify({kind:'sports-algo-account',...OWNER}));
fs.writeFileSync(path.join(dir,F.open),JSON.stringify({format:'sports-algo-bets',version:1,bets:[pub(bet('a','2026-12-10T01:00:00.000Z')),pub(bet('f','2026-12-09T01:00:00.000Z'))]}));
fs.writeFileSync(path.join(dir,F.settled),JSON.stringify({bets:[]}));fs.writeFileSync(path.join(dir,F.removed),JSON.stringify({deleted:[]}));
const{make}=require('../tools/sync-bets.js');const S=make(dir);
await assert.rejects(()=>S.run(),/Not set up/);pass++;
await assert.rejects(()=>S.setup('nope'),/doesn't look like/);pass++;
ok(await S.setup(GH.token)==='honwesley','setup checks the token');
ok(fs.statSync(S.CFG).mode%512===0o600,'sync.json is private to this user');
let r=await S.run({dry:true});ok(r.gist&&!Object.keys(GH.gists).length,'a dry run writes nothing');ok(!fs.existsSync(path.join(dir,'backups')),'no backup on a dry run');
r=await S.run();ok(Object.keys(GH.gists).length===1&&r.n===3,'first run makes the gist with every bet from the file and the folder');
ok(fs.existsSync(path.join(dir,'backups','before-sync',BT.FILE)),'the files are backed up the first time');
let G=gistFile();ok(G.owner.id==='owner-1'&&!G.owner.pass&&!G.user,'the gist has no password and no settings');
let fo=JSON.parse(fs.readFileSync(file,'utf8'));ok(fo.bets.length===3&&fo.owner.pass.sha256==='h'&&fo.user.lll.fmt==='am','the file gets the folder bet and keeps its password and settings');
ok(JSON.parse(fs.readFileSync(path.join(dir,F.open),'utf8')).bets.length===3,'the folder gets the file bets');
r=await S.run();ok(!r.wrote.length&&!r.gist,'nothing to do the second time');
// the phone logs a bet and settles another (it writes the gist)
G=gistFile();const ph=bet('p','2026-12-14T20:00:00.000Z',{src:'phone'});G.bets.push(pub(ph));
const st=BT.settle(BT.fromPublic(G.bets.find(b=>b.id==='a')),'win',{as:100,hs:110});st.mod='2026-12-14T21:00:00.000Z';G.bets=G.bets.map(b=>b.id==='a'?pub(st):b);
Object.values(GH.gists)[0].files[GFILE].content=JSON.stringify(G);
r=await S.run();ok(r.fromGist===1&&r.n===4,'the phone bet comes in');
fo=JSON.parse(fs.readFileSync(file,'utf8'));ok(fo.bets.some(b=>b.id==='p')&&fo.bets.find(b=>b.id==='a').result.outcome==='win','the file has the phone bet and the settled result');
ok(JSON.parse(fs.readFileSync(path.join(dir,F.settled),'utf8')).bets.some(b=>b.id==='a'),'the settled bet moves to bets-settled.json');
ok(fo.summary.wins===1,'the summary is redone');
// a bet removed on the phone stays removed here
G=gistFile();G.deleted.push({id:'b',deleted_at:'2026-12-14T22:00:00.000Z'});G.bets=G.bets.filter(b=>b.id!=='b');Object.values(GH.gists)[0].files[GFILE].content=JSON.stringify(G);
await S.run();fo=JSON.parse(fs.readFileSync(file,'utf8'));ok(!fo.bets.some(b=>b.id==='b')&&fo.deleted.some(d=>d.id==='b'),'removed on the phone, removed here');
// someone else's gist isn't mixed in
G=gistFile();G.owner={name:'Someone Else',id:'x'};Object.values(GH.gists)[0].files[GFILE].content=JSON.stringify(G);
await assert.rejects(()=>S.run(),/Someone Else/);pass++;
G.owner={name:'Wesley Hon',id:'owner-1'};Object.values(GH.gists)[0].files[GFILE].content=JSON.stringify(G);
// the recorder's tick: at most once a minute
const logs=[];const t1=await S.tick(m=>logs.push(m));const t2=await S.tick(m=>logs.push(m));ok(t1&&t2===null,'tick waits a minute between syncs');

// ---------- the browser: js/shared/sync.js ----------
const mem={};global.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
const evs=[];global.CustomEvent=class{constructor(t,o){this.type=t;this.detail=o&&o.detail}};
global.window={dispatchEvent:e=>evs.push(e),addEventListener(){}};global.PCHIP={loggedIn:()=>true};
global.document={readyState:'complete',hidden:true,addEventListener(){},querySelectorAll:()=>[]};
const si=global.setInterval,stt=global.setTimeout;global.setInterval=()=>0;global.setTimeout=(f,ms)=>ms>=1000?0:stt(f,ms); // no timers left running
const{SYNC}=require('../js/shared/sync.js');global.setInterval=si;global.setTimeout=stt;
BT.setProfile(OWNER);BT.save([bet('m','2026-12-14T23:00:00.000Z',{src:'phone'})]);BT.saveDel([]);
ok(SYNC.on()===false,'off until connected');
await assert.rejects(()=>SYNC.connect('ghp_short'),/doesn't look like/);pass++;
const c=await SYNC.connect(GH.token);ok(c.login==='honwesley','connect');
ok(SYNC.cfg().gist===Object.keys(GH.gists)[0],'finds the existing sync gist instead of making a second');
ok(BT.load().some(b=>b.id==='p')&&BT.load().some(b=>b.id==='f'),'the Mac bets come to the phone');
ok(gistFile().bets.some(b=>b.id==='m'),'the phone bet goes to the gist');
ok(evs.some(e=>e.type==='sa-bets'&&e.detail&&e.detail.sync),'pages are told the bets changed');
ok(!BT.load().some(b=>b.id==='b'),'a removed bet stays removed');
const before=GH.calls.filter(x=>x.startsWith('PATCH')).length;await SYNC.sync('t');ok(GH.calls.filter(x=>x.startsWith('PATCH')).length===before,'no write when nothing changed');
// and back to the Mac
r=await S.run({dry:false});fo=JSON.parse(fs.readFileSync(file,'utf8'));ok(fo.bets.some(b=>b.id==='m'),'the phone bet reaches the Mac file');
// a wrong token says so and keeps the setup
GH.token='ghp_'+'b'.repeat(36);const bad=await SYNC.sync('t');ok(!bad.ok&&/token/.test(SYNC.cfg().err),'a revoked token shows an error');
SYNC.disconnect();ok(!SYNC.on(),'disconnect');
fs.rmSync(dir,{recursive:true,force:true});
console.log(`sync: ${pass} checks passed`)})().catch(e=>{console.error(e);process.exit(1)});
