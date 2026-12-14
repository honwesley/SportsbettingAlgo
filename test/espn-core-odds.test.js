// ESPN odds records (model/ingest/espn-core-odds.js): job list from the game tables and the opening-line reader,
// against record shapes seen in real NFL data (2016 offshore "initial" lines, 2023-24 "open" blocks). Run: node test/espn-core-odds.test.js
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const E=require('../model/ingest/espn-core-odds.js');
// 2016-style record
let L=E.lines({items:[{provider:{name:'5Dimes.eu'},spread:-3,initialSpread:-3.5,overUnder:43.5,initialOverUnder:46.5}]});
assert.deepStrictEqual(L,[{book:'5Dimes.eu',total:43.5,spread:-3,openTotal:46.5,openSpread:-3.5}]);
// 2024-style record: open.total.value is a price (1.833), the total is in alternateDisplayValue; live-odds books are skipped
L=E.lines({items:[{provider:{name:'ESPN BET'},spread:-2.5,overUnder:43.5,open:{total:{value:1.833,alternateDisplayValue:'42.5',american:'42.5'}},homeTeamOdds:{open:{pointSpread:{alternateDisplayValue:'-2.5',american:'-2.5'}}}},
 {provider:{name:'ESPN Bet - Live Odds'},overUnder:63.5,open:{total:{alternateDisplayValue:'42.5'}}}]});
assert.deepStrictEqual(L,[{book:'ESPN BET',total:43.5,spread:-2.5,openTotal:42.5,openSpread:-2.5}]);
// no opener at all
assert.deepStrictEqual(E.lines({items:[{provider:{name:'Caesars'},spread:3.5,overUnder:44}]})[0].openTotal,null);
assert.deepStrictEqual(E.lines({}),[]);
// job lists from the tables
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-eco-'));fs.mkdirSync(path.join(dir,'raw/nflverse/nfl/all'),{recursive:true});fs.mkdirSync(path.join(dir,'clean/cfb'),{recursive:true});
fs.writeFileSync(path.join(dir,'raw/nflverse/nfl/all/games.csv'),'game_id,season,espn,home_score\n2016_08_A_B,2016,400874553,20\n2026_18_A_B,2026,401999999,\n2010_01_A_B,2010,300000001,7\n');
fs.writeFileSync(path.join(dir,'clean/cfb/games.csv'),'game_id,season,completed,home_level,away_level\ncfb:401628319,2024,true,fbs,fbs\ncfb:401628320,2024,true,fcs,ii\ncfb:401628321,2024,false,fbs,fbs\n');
assert.deepStrictEqual(E.games('nfl',{dir}).map(g=>g.id),['400874553']);
assert.deepStrictEqual(E.games('cfb',{dir}).map(g=>g.id),['401628319']);
const J=E.jobs('nfl',[{season:2016,id:'400874553'}])[0];
assert.ok(J.url.endsWith('/nfl/events/400874553/competitions/400874553/odds?limit=100'));assert.strictEqual(J.dest,'raw/espn-core/nfl/2016/400874553.json.gz');assert.ok(J.gzip&&J.check(Buffer.from('<html>')));
assert.ok(E.jobs('cfb',[{season:2024,id:'1'}])[0].url.includes('/college-football/events/1/'));
fs.rmSync(dir,{recursive:true,force:true});console.log('espn-core-odds: all checks passed');
