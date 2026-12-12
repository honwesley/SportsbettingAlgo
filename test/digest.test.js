// The nightly text (tools/daily-digest.js): which games it lists and how it reads. No network. Run: node test/digest.test.js
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-dig-'));process.argv.push('--file',path.join(dir,'Logs','sports-algo-paper.json'));
const D=require('../tools/daily-digest.js'),R=require('../tools/record-picks.js');R.boot();
const vm=require('vm'),ptKey=vm.runInThisContext('ptKey'),ptShift=vm.runInThisContext('ptShift'),GL=vm.runInThisContext('GL');
// the day: tomorrow at 11:59 PM Pacific, today for a missed run that fires the next morning
assert.strictEqual(D.dayFor(new Date('2026-12-13T07:59:00Z'),ptKey,ptShift),'2026-12-13'); // Dec 12, 11:59 PM PST
assert.strictEqual(D.dayFor(new Date('2026-12-13T16:00:00Z'),ptKey,ptShift),'2026-12-13'); // Dec 13, 8 AM PST
const T=(loc,name,abbr,rank)=>({loc,name,abbr,rank:rank||null});
const MY=[{g:'nba',loc:'Los Angeles',name:'Lakers',abbr:'LAL'},{g:'college',loc:'UCLA',name:'Bruins',abbr:'UCLA'}];
const st=new Map([['BOS',{conf:'East',seed:1,comp:true}],['LAL',{conf:'West',seed:6,comp:false}],['DEN',{conf:'West',seed:3,comp:true}]]);
const nba=[{id:'1',t:'2026-12-14T03:00Z',st:'pre',a:T('Denver','Nuggets','DEN'),h:T('Utah','Jazz','UTAH')},
 {id:'2',t:'2026-12-14T00:30Z',st:'pre',a:T('Los Angeles','Lakers','LAL'),h:T('Boston','Celtics','BOS')},
 {id:'3',t:'2026-12-14T01:00Z',st:'pre',a:T('Utah','Jazz','UTAH'),h:T('Miami','Heat','MIA')}];
const L=D.pickGames('nba',nba,MY,st,GL.name);
assert.deepStrictEqual(L.map(x=>x.line),['★ Lakers @ Celtics · 4:30 PM · BOS East #1','Nuggets @ Jazz · 7:00 PM · DEN West #3']);
const cbb=[{id:'9',t:'2026-12-14T02:00Z',st:'pre',a:T('UCLA','Bruins','UCLA'),h:T('Gonzaga','Bulldogs','GONZ',5)},{id:'8',t:'2026-12-14T02:00Z',st:'pre',a:T('Utah','Utes','UTAH'),h:T('Oregon','Ducks','ORE')}];
const C=D.pickGames('cbb',cbb,MY,null,GL.name);assert.deepStrictEqual(C.map(x=>x.line),['★ UCLA @ #5 Gonzaga · 6:00 PM']);
const msg=D.compose('2026-12-13',[{lg:'NBA',list:L},{lg:'College basketball',list:C},{lg:'NHL',list:[],err:true}],MY);
assert.ok(/^Sports Algo · Sun, Dec 13\n3 games to watch \(2 with My Teams ★\) · times Pacific\n\nNBA\n★ Lakers/.test(msg),msg);
assert.ok(/Couldn't load: NHL/.test(msg));
assert.ok(/No Comp or My Teams games/.test(D.compose('2026-12-13',[],[])));
console.log('digest: all passed');
