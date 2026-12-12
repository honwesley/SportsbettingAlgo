// Playoff brackets (js/core/playoffs.js) from real ESPN postseasons: 2025-26 NFL, 2025-26 College Football Playoff and
// 2025 MLB (in test/fixtures/playoffs.json, one game per line). Run: node test/playoffs.test.js
const assert=require('assert'),{PO}=require('../js/core/playoffs.js'),F=require('./fixtures/playoffs.json');
const NAMES={nfl:['Wild Card','Divisional','Conference Championship','Super Bowl'],cfb:['First Round','Quarterfinals','Semifinals','National Championship'],mlb:['Wild Card Series','Division Series','Championship Series','World Series']};
const year=sp=>sp==='mlb'?2025:sp==='nfl'?2026:null;
const list=sp=>F[sp].map((l,i)=>{const[r,grp,aid,aab,hid,hab,as,hs,w,,,md,sum]=l.split('|'),y=year(sp)||(md.startsWith('12')?2025:2026);
 return{id:sp+i,t:`${y}-${md}T20:00Z`,r:+r,rn:NAMES[sp][+r],grp,a:{id:aid,abbr:aab,name:aab,score:+as,win:w==='1'},h:{id:hid,abbr:hab,name:hab,score:+hs,win:w==='2'},done:true,state:'post',detail:'Final',sum}});
// round names from ESPN's notes
assert.deepStrictEqual(PO.round('nba','East Semifinals - Game 3'),{r:1,name:'Conference Semifinals',grp:'East'});
assert.deepStrictEqual(PO.round('mlb','ALDS - Game 2'),{r:1,name:'Division Series',grp:'AL'});
assert.deepStrictEqual(PO.round('cbb',"NCAA Men's Basketball Championship - Midwest Region - Sweet 16"),{r:3,name:'Sweet 16',grp:'Midwest'});
assert.strictEqual(PO.round('nfl','Pro Bowl Games'),null);assert.strictEqual(PO.round('cfb','Duke\'s Mayo Bowl'),null);
assert.deepStrictEqual(PO.months('nba',2026),['202604','202605','202606']);assert.deepStrictEqual(PO.months('nfl',2025),['202601','202602']);
// NFL: one game per matchup, the Super Bowl winner is the champion, each round lines up with the next
let b=PO.build(list('nfl'),'nfl');
assert.deepStrictEqual(b.rounds.map(c=>c.ms.length),[6,4,2,1]);assert.strictEqual(b.champ.abbr,'SEA');
const div=b.rounds[1].ms,cc=b.rounds[2].ms;
assert.ok(cc[0].teams.some(t=>div[0].teams.some(x=>x.id===t.id))&&cc[0].teams.some(t=>div[1].teams.some(x=>x.id===t.id)),'divisional games sit beside the title game they fed');
assert.strictEqual(div.find(m=>m.teams.some(t=>t.abbr==='DEN')).win,'7');
// CFP: first-round winners meet the bye teams; Indiana wins it
b=PO.build(list('cfb'),'cfb');assert.deepStrictEqual(b.rounds.map(c=>c.ms.length),[4,4,2,1]);assert.strictEqual(b.champ.abbr,'IU');
// MLB: series wins counted from the games (best of 3, 5, 7)
b=PO.build(list('mlb'),'mlb');assert.deepStrictEqual(b.rounds.map(c=>c.ms.length),[4,4,2,1]);assert.strictEqual(b.champ.abbr,'LAD');
const ws=b.rounds[3].ms[0];assert.deepStrictEqual(ws.teams.map(t=>[t.abbr,t.wins]).sort(),[['LAD',4],['TOR',3]]);assert.strictEqual(ws.sum,'LAD win series 4-3');
assert.strictEqual(b.rounds[0].ms.find(m=>m.teams.some(t=>t.abbr==='CHC')).win,'16');
// a season still under way: no champion yet, the open series has no winner
b=PO.build(list('mlb').filter(g=>!(g.r===3&&g.t>'2025-10-30')),'mlb');assert.strictEqual(b.champ,null);assert.strictEqual(b.rounds[3].ms[0].win,null);
// HTML: a column per round, team links, the champion
const h=PO.html(PO.build(list('nfl'),'nfl'),'nfl',{teamUrl:id=>'team.html?id='+id});
assert.strictEqual((h.match(/class="po-col"/g)||[]).length,4);assert.ok(h.includes('Champion')&&h.includes('href="team.html?id=26"'));
assert.ok(PO.html({rounds:[],champ:null},'nba').includes('No playoff games'));
// ESPN events → games: postseason only, notes read
const ev=(type,note)=>({id:'1',date:'2026-05-01T00:00Z',season:{type},competitions:[{notes:[{headline:note}],status:{type:{completed:true,state:'post'}},series:{summary:'NY leads series 1-0'},
 competitors:[{homeAway:'home',winner:true,score:'110',team:{id:'18',abbreviation:'NY',shortDisplayName:'Knicks'}},{homeAway:'away',score:'100',team:{id:'5',abbreviation:'CLE',shortDisplayName:'Cavaliers'}}]}]});
const g=PO.games({events:[ev(3,'East Finals - Game 1'),ev(2,'East Finals - Game 1'),ev(3,'NBA Cup')]},'nba');
assert.strictEqual(g.length,1);assert.deepStrictEqual([g[0].r,g[0].grp,g[0].h.abbr,g[0].h.win,g[0].a.score,g[0].sum],[2,'East','NY',true,100,'NY leads series 1-0']);
console.log('playoffs: ok');
