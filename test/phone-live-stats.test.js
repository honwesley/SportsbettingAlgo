// Live stats chips under open bets on the phone Bets tab (js/phone/livestats.js). Run: node test/phone-live-stats.test.js
const assert=require('assert');
const {LS}=require('../js/phone/livestats.js');
const g={st:'in',a:{abbr:'LAL'},h:{abbr:'BOS'}};
const pm=new Map([[-5,.2],[0,.1],[5,.7]]);
const x={sp:'nba',r:{period:3,clock:'4:12',run:{a:12,h:4,min:4}},lo:{live:{spH:-3.5,tot:224.5}},
 out:{m:{D:{pm}},I:{spLine:-3.5,totLine:224.5},lines:[{key:'spH',mp:.58,listed:.52},{key:'ov',mp:.47,listed:.5}]}};
// spread bet on the home team at the current line
let c=LS.chips({sp:'nba',rule:{m:'sp',p:'h',L:-3.5}},x,g);
assert(c.includes('Q3 4:12'),c.join(' | '));
assert(c.some(s=>s.startsWith('Run LAL 12–4 BOS')),c.join(' | '));
assert(c.includes('Model 75% BOS wins'),c.join(' | ')); // .7 + half the tie
assert(c.some(s=>s.startsWith('Your bet now: model 58%')),c.join(' | '));
assert(c.includes('Live: BOS −3.5 · total 224.5'),c.join(' | '));
// line moved since the bet: no "your bet now" claim for a different number
c=LS.chips({sp:'nba',rule:{m:'sp',p:'h',L:-6.5}},x,g);
assert(!c.some(s=>s.startsWith('Your bet now')),c.join(' | '));
// total bet, both-sides model line
c=LS.chips({sp:'nba',rule:{m:'tot',p:'o',L:224.5}},x,g);
assert(c.some(s=>s.startsWith('Model LAL 25%')),c.join(' | '));
assert(c.some(s=>s.startsWith('Your bet now: model 47%')),c.join(' | '));
// football situation, hockey power play, baseball inning
c=LS.chips({sp:'nfl',rule:{m:'ml',p:'a'}},{sp:'nfl',r:{period:4,clock:'1:02',poss:-1,dd:'3, 7',ytg:24}},g);
assert(c.includes('Q4 1:02')&&c.some(s=>s.includes('LAL ball · 3rd & 7 · 24 to goal')),c.join(' | '));
c=LS.chips({sp:'nhl',rule:{m:'ml',p:'h'}},{sp:'nhl',r:{period:2,clock:'8:00',pp:{team:1},ytg:'1:23'}},g);
assert(c.includes('P2 8:00')&&c.some(s=>s.includes('BOS power play 1:23')),c.join(' | '));
c=LS.chips({sp:'mlb',rule:{m:'tot',p:'u',L:8.5}},{sp:'mlb',r:{inning:7,top:true,outs:1,bases:5}},g);
assert(c.some(s=>s.startsWith('Top 7th · 1 out · 1st, 3rd')),c.join(' | '));
// not live / no data: no chips, no crash
assert.deepStrictEqual(LS.chips({sp:'nba',rule:{}},x,{...g,st:'pre'}),[]);
assert.deepStrictEqual(LS.chips(null,null,null),[]);
console.log('phone-live-stats: all tests pass');
