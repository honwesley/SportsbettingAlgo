// The Terminal recorder (tools/record-picks.js) against sample ESPN data, no network. Run: node test/recorder.test.js
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-rec-')),file=path.join(dir,'Logs','sports-algo-paper.json');
process.argv.push('--file',file,'--live-odds-dir',path.join(dir,'LiveOdds'));
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
// one live college basketball game: Michigan 40, Rutgers 38, 2:11 left in the 2nd half
let state='in',score=[40,38];
const team=(side,loc,name,abbr,id,sc)=>({homeAway:side,id,score:String(sc),records:[{type:'total',summary:'9-1'}],team:{id,location:loc,name,abbreviation:abbr}});
const board=()=>({events:[{id:'3',date:`${day}T20:00Z`,status:{type:{state,shortDetail:state==='in'?'2:11 - 2nd':'Final',name:state==='in'?'STATUS_IN_PROGRESS':'STATUS_FINAL',completed:state==='post'}},
 competitions:[{status:{period:2,displayClock:'2:11',type:{state}},competitors:[team('home','Rutgers','Scarlet Knights','RUTG','164',score[1]),team('away','Michigan','Wolverines','MICH','130',score[0])],
  odds:[{provider:{name:'Draft Kings'},moneyline:{home:{close:{odds:'+261'}},away:{close:{odds:'-330'}}},pointSpread:{home:{close:{line:'+6.5',odds:'-107'}},away:{close:{line:'-6.5',odds:'-113'}}},total:{over:{close:{line:'o147.5',odds:'-110'}},under:{close:{line:'u147.5',odds:'-110'}}}}]}]}]});
const summary=()=>({header:{competitions:[{date:`${day}T20:00Z`,status:{period:2,displayClock:'2:11',type:{state,name:state==='in'?'STATUS_IN_PROGRESS':'STATUS_FINAL',shortDetail:'2:11 - 2nd',completed:state==='post'}},
 competitors:[{homeAway:'home',id:'164',score:String(score[1]),team:{id:'164',abbreviation:'RUTG',location:'Rutgers',name:'Scarlet Knights'}},{homeAway:'away',id:'130',score:String(score[0]),team:{id:'130',abbreviation:'MICH',location:'Michigan',name:'Wolverines'}}]}]},plays:[]});
const odds={items:[{provider:{name:'Draft Kings'},spread:6.5,overUnder:147.5,homeTeamOdds:{moneyLine:261,spreadOdds:-107},awayTeamOdds:{moneyLine:-330,spreadOdds:-113},overOdds:-110,underOdds:-110},
 {provider:{name:'Draft Kings - Live Odds'},spread:2.5,overUnder:138.5,homeTeamOdds:{moneyLine:153,spreadOdds:100},awayTeamOdds:{moneyLine:-201,spreadOdds:-130},overOdds:-118,underOdds:-110}]};
const sent=[];global.fetch=async(u,o)=>{u=String(u);if(/ntfy/.test(u)){sent.push(JSON.parse(o.body));return{ok:true,status:200,json:async()=>({})}}const body=/mens-college-basketball\/scoreboard/.test(u)?board():/summary\?event=3/.test(u)?summary():/events\/3\/competitions\/3\/odds/.test(u)?odds:/scoreboard/.test(u)?{events:[]}:{};
 return{ok:true,status:200,json:async()=>body}};
const R=require('../tools/record-picks.js');
console.log=()=>{}; // quiet
const AL=require('../tools/alerts.js');
(async()=>{R.boot();
 // alert settings: made on the first run with a private random topic
 const{c,fresh}=AL.config(path.join(dir,'Logs','alerts.json'));assert.ok(fresh&&/^sports-algo-[0-9a-f]{16}$/.test(c.ntfy_topic)&&c.min_power===8);
 assert.strictEqual(AL.config(path.join(dir,'Logs','alerts.json')).c.ntfy_topic,c.ntfy_topic);
 assert.strictEqual(c.mod_only,true,'Mod signals only by default');assert.strictEqual(c.live_alerts,false,'live alerts off by default (one Mod alert a night)');c.mod_only=false;c.live_alerts=true; // the rest checks the older pick alerts
 // first update: suggestions wait for a second one (stale-feed guard), so nothing is taken yet
 const now0=Date.now;let skew=0;Date.now=()=>now0()+skew;
 let s=await R.cycle(c);assert.strictEqual(s.added,0);assert.strictEqual(sent.length,0);
 skew=20e3;s=await R.cycle(c);
 // the test game's top pick is strong (power 8+; v7 power is mostly hit chance): one phone push each (or one for several), none on a non-Mac
 assert.ok(s.alerted>0&&sent.length>0);assert.strictEqual(sent[0].topic,c.ntfy_topic);assert.ok(/^\d+\.\d · .+ \(CBB\)$/.test(sent[0].title)&&parseFloat(sent[0].title)>=8,sent[0].title);
 assert.ok(/Michigan 40, Rutgers 38/.test(sent[0].message)&&/model/.test(sent[0].message)&&sent[0].priority===4);
 // the alert links the game's Robinhood page
 assert.ok(/robinhood\.com\/us\/en\/prediction-markets\/college-basketball\/events\/michigan-vs-rutgers-/.test(sent[0].click),sent[0].click);
 // which picks get an alert
 const B=p=>({b:{power:p}});assert.strictEqual(AL.pick([B(9),B(7.5),{...B(6.1),gotd:true},{...B(6.5),followed:true}],c).length,3);
 assert.strictEqual(AL.pick([B(7.9)],{...c,min_power:8}).length,0);assert.strictEqual(AL.pick([{...B(6),gotd:true}],{...c,games_of_the_day:false}).length,0);
 const before=sent.length;assert.strictEqual(s.live,1);assert.strictEqual(s.priced,1);assert.ok(s.added>0,'should record the suggested lines');
 let f=JSON.parse(fs.readFileSync(file,'utf8'));assert.strictEqual(f.kind,'paper');assert.strictEqual(f.bets.length,s.added);
 assert.ok(f.bets.every(b=>b.game.espn_id==='3'&&b.stake>=0&&b.model_pick===true&&b.result===null));
 const first=f.bets.map(b=>b.price).join();
 // the lines move: nothing is recorded twice, the first price stays
 odds.items[1].homeTeamOdds.moneyLine=170;s=await R.cycle();f=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.ok(f.bets.length>=1);assert.strictEqual(f.bets.filter(b=>first.includes(String(b.price))).length>=1,true);
 const n=f.bets.length;s=await R.cycle(c);assert.strictEqual(sent.length,before+(s.alerted?1:0)); // nothing new, no new alert
 assert.strictEqual(JSON.parse(fs.readFileSync(file,'utf8')).bets.length,n);
 // the browser saved settings into the file: the recorder uses them (a 50-point edge minimum leaves nothing new)
 f.settings={thresh:.5,fee:.02,maxP:.75,mom:.4,mode:'book'};fs.writeFileSync(file,JSON.stringify(f));
 odds.items[1].overUnder=140.5;s=await R.cycle();assert.strictEqual(s.added,0);
 assert.deepStrictEqual(JSON.parse(fs.readFileSync(file,'utf8')).settings,f.settings);
 // a pick the browser recorded earlier at another price wins over the recorder's copy
 f=JSON.parse(fs.readFileSync(file,'utf8'));const b0=f.bets[0];b0.price=.4242;b0.placed_at='2000-01-01T00:00:00.000Z';fs.writeFileSync(file,JSON.stringify(f));
 await R.cycle();f=JSON.parse(fs.readFileSync(file,'utf8'));assert.strictEqual(f.bets.find(b=>b.id===b0.id).price,.4242);
 // the game ends 71-66: every pick settles
 state='post';score=[71,66];s=await R.cycle();f=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.ok(f.bets.length&&f.bets.every(b=>b.result&&b.result.final.away===71&&b.result.final.home===66));
 assert.strictEqual(s.live,0);
 // finished-game archive: one compressed ESPN feed, with the final scoreboard row and summary/PBP
 {const af=path.join(dir,'Logs','archive','cbb',day,'3.json.gz');assert.ok(fs.existsSync(af));
  const a=JSON.parse(require('zlib').gunzipSync(fs.readFileSync(af)));assert.deepStrictEqual([a.format,a.sport,a.game_id,a.game_date],['sports-algo-game-archive','cbb','3',day]);
  assert.strictEqual(a.scoreboard.st,'post');assert.ok(Array.isArray(a.summary.plays));assert.strictEqual(s.archived,1);
  assert.strictEqual((await R.cycle()).archived,0,'an existing archive is not fetched or written again')}
 // snapshots: a row per update while the game was live (only when something changed), then one final row
 {const sd=path.join(dir,'Logs','snapshots'),fl=fs.readdirSync(sd);assert.strictEqual(fl.length,1);assert.ok(/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(fl[0]));
  const rows=fs.readFileSync(path.join(sd,fl[0]),'utf8').trim().split('\n').map(JSON.parse),live=rows.filter(x=>!x.type),fin=rows.filter(x=>x.type==='final');
  assert.ok(live.length>=2&&live.length<7,'rows only when the state or lines changed: '+live.length);
  const r=live[0];assert.deepStrictEqual([r.sp,r.gid,r.away,r.home,r.state.hs,r.state.as,r.state.period],['cbb','3','Michigan','Rutgers',38,40,2]);
  assert.ok(r.live&&r.pre&&r.model&&isFinite(r.model.wH)&&isFinite(r.model.meanT)&&r.lines.length===6&&r.lines.every(l=>'mp' in l&&'price' in l&&'pick' in l));
  assert.ok(live.some(x=>x.lines.some(l=>l.pick)),'confirmed picks are marked');
  assert.strictEqual(fin.length,1);assert.deepStrictEqual([fin[0].as,fin[0].hs],[71,66]);
  await R.cycle();assert.strictEqual(fs.readFileSync(path.join(sd,fl[0]),'utf8').trim().split('\n').filter(l=>l.includes('"final"')).length,1,'the final row once')}
 // live odds log: the live spread, total and moneyline each time one moved, the pregame lines once, one final
 {const ld=path.join(dir,'LiveOdds'),fl=fs.readdirSync(ld);assert.deepStrictEqual(fl.map(f=>/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)),[true]);
  const rows=fs.readFileSync(path.join(ld,fl[0]),'utf8').trim().split('\n').map(JSON.parse),live=rows.filter(x=>!x.type);
  assert.ok(live.length>=2,'a line per move: '+live.length);
  assert.deepStrictEqual([live[0].sp,live[0].gid,live[0].away,live[0].home,live[0].as,live[0].hs,live[0].sp_h,live[0].tot,live[0].ml_a,live[0].ml_h,live[0].src],['cbb','3','Michigan','Rutgers',40,38,'2.5','138.5','-201','153','DraftKings live']);
  assert.strictEqual(live[0].pre.sp_h,'6.5');assert.ok(live.slice(1).every(x=>!x.pre));
  assert.ok(live.some(x=>x.tot==='140.5'),'the total moving is logged');
  assert.deepStrictEqual(rows.filter(x=>x.type==='final').map(x=>[x.as,x.hs]),[[71,66]])}
 fs.rmSync(dir,{recursive:true,force:true});
 process.stdout.write('Recorder tests passed\n')})().catch(e=>{process.stdout.write(String(e&&e.stack||e)+'\n');process.exit(1)});
