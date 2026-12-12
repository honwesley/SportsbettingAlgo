// Live odds log: the in-game spread, total and moneyline of every live game, kept for building the model later.
// The paper-pick recorder (tools/record-picks.js) calls this on every pass, so it runs whenever the recorder runs.
//
// Where: LiveOdds/ in the SportbettingAlgo folder (kept off GitHub by .gitignore).
//   LiveOdds/YYYY-MM-DD.jsonl     today, written as it happens (plain text, so a crash loses nothing)
//   LiveOdds/YYYY-MM-DD.jsonl.gz  every earlier day, compressed (about 10x smaller) once the day is over
// Format: JSON Lines, one game update per line. Read a day back with:
//   gunzip -c LiveOdds/2026-12-12.jsonl.gz | head      or in Node: zlib.gunzipSync(fs.readFileSync(f)) then split lines
// A line is written only when the score or a line moved (not every 30 seconds), plus one {type:'final'} line per game.
// Fields: t (time, UTC), sp (league), gid (ESPN game id), away, home, per (period), clk (ESPN's clock text, e.g.
// "4:12 - 3rd"), as / hs (away / home score), sp_h (home spread), sp_ho / sp_ao (home / away spread prices),
// tot (total), ov / un (over / under prices), ml_a / ml_h (moneylines), src (the book, e.g. "DraftKings live").
// Prices are American odds as ESPN gives them. The first line of a game each day also has pre: the pregame lines.
const fs=require('fs'),path=require('path'),zlib=require('zlib');

function make(dir){
 const L={dir,day:'',last:new Map(),seen:new Set(),fin:new Set(),n:0};
 const file=day=>path.join(dir,day+'.jsonl');
 const val=v=>v==null||v===''?null:String(v);
 // finish earlier days: .jsonl → .jsonl.gz, checked before the plain file is removed
 function pack(today){let packed=0;let names=[];try{names=fs.readdirSync(dir)}catch(e){return 0}
  for(const n of names){const m=/^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(n);if(!m||m[1]>=today)continue;
   const src=path.join(dir,n),gz=src+'.gz';
   try{let txt=fs.readFileSync(src);
    // a day that already has a .gz (a restart mid-pack, or the clock moved back): keep both days' lines
    if(fs.existsSync(gz))txt=Buffer.concat([zlib.gunzipSync(fs.readFileSync(gz)),txt]);
    const z=zlib.gzipSync(txt,{level:9}),tmp=gz+'.tmp';fs.writeFileSync(tmp,z);
    if(!zlib.gunzipSync(fs.readFileSync(tmp)).equals(txt))throw new Error('check failed');
    fs.renameSync(tmp,gz);fs.unlinkSync(src);packed++}catch(e){console.log('live odds: could not compress '+n+': '+e.message)}}
  return packed}
 function start(day){if(L.day===day)return 0;Object.assign(L,{day,n:0});L.last.clear();L.seen.clear();L.fin.clear();
  try{fs.mkdirSync(dir,{recursive:true})}catch(e){}
  // after a restart: what today's file already has
  try{for(const l of fs.readFileSync(file(day),'utf8').split('\n')){if(!l)continue;try{const x=JSON.parse(l),k=x.sp+':'+x.gid;if(x.type==='final')L.fin.add(k);else{L.seen.add(k);L.n++}}catch(e){}}}catch(e){}
  return pack(day)}
 function add(row){try{fs.appendFileSync(file(L.day),JSON.stringify(row)+'\n');return true}catch(e){console.log('live odds not saved: '+e.message);return false}}
 // one live game this pass: r = the parsed ESPN feed (score, period), od = {live, pre} from ESPN's odds feed
 function game(sp,g,r,od,N){if(!od||!od.live||!r)return false;const k=sp+':'+g.id,o=od.live;
  const row={t:new Date().toISOString(),sp,gid:String(g.id),away:N.a,home:N.h,per:r.period||0,clk:r.detail||'',as:r.as,hs:r.hs,
   sp_h:val(o.spH),sp_ho:val(o.spHo),sp_ao:val(o.spAo),tot:val(o.tot),ov:val(o.ov),un:val(o.un),ml_a:val(o.mlA),ml_h:val(o.mlH),src:o.prov||null};
  if(row.sp_h==null&&row.tot==null&&row.ml_h==null&&row.ml_a==null)return false;
  // a line only when the score or a price moved
  const sig=JSON.stringify([row.as,row.hs,row.per,row.sp_h,row.sp_ho,row.sp_ao,row.tot,row.ov,row.un,row.ml_a,row.ml_h]);
  if(L.last.get(k)===sig)return false;
  if(!L.seen.has(k)){const p=od.pre||g.o||null;if(p)row.pre={sp_h:val(p.spH),tot:val(p.tot),ml_a:val(p.mlA),ml_h:val(p.mlH),src:p.prov||null}}
  if(!add(row))return false;L.last.set(k,sig);L.seen.add(k);L.n++;return true}
 // a game that ended: its final score, once
 function final(sp,g){const k=sp+':'+g.id;if(!L.seen.has(k)||L.fin.has(k)||g.a.score==null||g.h.score==null)return false;
  if(!add({type:'final',t:new Date().toISOString(),sp,gid:String(g.id),as:+g.a.score,hs:+g.h.score}))return false;L.fin.add(k);return true}
 return{start,game,final,pack,file,get n(){return L.n}}}
module.exports={make};
