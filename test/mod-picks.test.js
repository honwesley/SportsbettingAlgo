// Live Picks "Mod picks" view (js/pages/picks-mod.js): mod-only, Quarter Pace at breaks, listed pregame Mod bets.
const assert=require('assert');
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};
global.GL={today:()=>'2026-12-16',name:t=>t.abbr,status:()=>'Halftime',
 amP:v=>{const x=+v;return !isFinite(x)||!x?NaN:x<0?-x/(-x+100):100/(x+100)}};
global.QuarterPace=require('../js/core/quarter-pace.js');
global.ModRecommendedBets=require('../wesley-tests/mod-recommended-bets/model.js');
const {MODP}=require('../js/pages/picks-mod.js');
const S={fee:.02,maxP:.8};

// not mod (no Premium) -> hidden
assert.strictEqual(MODP.isMod(),false);
global.Premium={premiumTier:()=>'gold'};assert.strictEqual(MODP.isMod(),false);
global.Premium={premiumTier:()=>'mod'};assert.strictEqual(MODP.isMod(),true);

// judge: threshold, cap, price vs model
assert.strictEqual(MODP.judge({edge:6,th:5,mp:.7,price:.5},S).v,'PAPER TAKE');
assert.strictEqual(MODP.judge({edge:4,th:5,mp:.7,price:.5},S).v,'NO EDGE');
assert.strictEqual(MODP.judge({edge:-9,th:5,mp:.9,price:.79},S).v,'OVER CAP');
assert.strictEqual(MODP.judge({edge:6,th:5,mp:.6,price:.59},S).v,'PRICE PASS');

// a game at halftime, well under the pace: Q1 50, Q2 48 on a 230 close, live total 236.5 -> Under signal
const g={id:'1',a:{abbr:'MIA',score:49},h:{abbr:'MEM',score:49},per:2,o:{tot:230,spH:-3}};
const x={sp:'nba',g,r:{state:'in',half:true,period:2,as:49,hs:49},lo:{live:{tot:236.5,ov:'-110',un:'-110'}},
 qp:{teams:{a:{ls:[25,24]},h:{ls:[25,24]}},line:{total:230,spread:-3}}};
const html=MODP.render([x],{nba:[{id:'2',a:{abbr:'MIA'},h:{abbr:'MEM'}}]},S);
assert.ok(/Under 236\.5/.test(html),'under signal shown');
assert.ok(/PAPER TAKE/.test(html),'take at halftime');
assert.ok(/MIA @ MEM/.test(html),'pregame listed bet shown');
assert.ok(/ENTER LINE/.test(html),'no line typed: no verdict yet');
// the snapshot stays after the break ends
const x2={...x,r:{state:'in',half:false,period:3,as:60,hs:58},lo:{live:{tot:240,ov:'-110',un:'-110'}}};
const h2=MODP.render([x2],{nba:[]},S);
assert.ok(/Under 236\.5/.test(h2)&&/Next check: <b>End of Q3/.test(h2),'kept snapshot, next check');
// pregame: line + price both needed; True % moves with the line when the bet carries its reference line
const B={bet:'Under',truePct:52,takeMax:48,breakevenMax:50,line:220};
assert.strictEqual(MODP.preVerdict(B,'',47).label,'ENTER LINE');
assert.strictEqual(MODP.preVerdict(B,'220','').label,'ENTER PRICE');
assert.strictEqual(MODP.preVerdict(B,'220',47).label,'PAPER TAKE');
assert.ok(MODP.atLine(B,'223').truePct>52&&MODP.atLine({...B,bet:'Over'},'223').truePct<52,'better line for the side raises True %');
assert.strictEqual(MODP.atLine({...B,line:undefined},'223').truePct,52,'no reference line: True % as listed');
console.log('mod-picks ok');
