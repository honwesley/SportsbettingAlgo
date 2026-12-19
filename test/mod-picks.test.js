// Live Picks "Mod picks" view (js/pages/picks-mod.js): mod-only, Quarter Pace at breaks, listed pregame Mod bets.
const assert=require('assert');
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};
const MPS=require('../tools/mod-paper.js');
global.GL={strikeOf:MPS.strikeOf,totTxt:(x,d=1,l)=>{const v=MPS.strikeOf(x,null,l);return Array.isArray(v)&&v.length?v.map(y=>y.toFixed(d)).join('/'):'—'},today:()=>'2026-12-16',shiftDay:(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),fetchDay:()=>new Promise(()=>{}),name:t=>t.abbr,status:()=>'Halftime',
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
assert.strictEqual(MODP.preVerdict(B,'220','').label,'ENTER ASK');
assert.strictEqual(MODP.preVerdict(B,'220',47).label,'TAKE ASK');
assert.ok(MODP.atLine(B,'223').truePct>52&&MODP.atLine({...B,bet:'Over'},'223').truePct<52,'better line for the side raises True %');
assert.strictEqual(MODP.atLine({...B,line:undefined},'223').truePct,52,'no reference line: True % as listed');
// dates: default today, one day at a time (no Tomorrow, 2026-12-18); other days list their own bets
assert.ok(/data-day="2026-12-16"/.test(html)&&!/data-day="2026-12-17"/.test(html),'today only (no Tomorrow section)');
assert.ok(/★<\/span>MOD/.test(html)&&!/lpm-star/.test(html),'star inside the MOD badge only');
MODP.setDay('2026-12-20');const h3=MODP.render([],{nba:[]},S);
assert.ok(/data-day="2026-12-20"/.test(h3)&&!/data-day="2026-12-21"/.test(h3)&&!/MIA @ MEM/.test(h3),'other date: its own bets only');
assert.ok(/Loading the NBA schedule/.test(h3),'future slate loads from the feed');
MODP.setDay('2026-12-16');assert.strictEqual(MODP.curDay(),'2026-12-16');
// every scheduled game is on the Quarter Pace list, not only live ones
const h4=MODP.render([],{nba:[{id:'9',st:'pre',a:{abbr:'LAL'},h:{abbr:'MIN'},o:{tot:224.5}}]},S);
assert.ok(/lpm-slate/.test(h4)&&/Pregame total <b>224\.5/.test(h4),'upcoming game listed for pace');
// current bid: suggested limit 1¢ over it, capped at the take price; an ask at/under take wins
assert.strictEqual(MODP.preVerdict(B,'220','',45).label,'LIMIT 46¢','no ask typed: no fill check');
assert.strictEqual(MODP.preVerdict(B,'220',48.5,47.5).label,'LIMIT 48¢','capped at take 48');
assert.strictEqual(MODP.preVerdict(B,'220',52,40).label,'WAIT','limit 41 is 11¢ under the ask: never fills');
assert.strictEqual(MODP.preVerdict(B,'220',50,46).label,'WAIT','3¢ under the ask: more than the 0.75¢ gap');
assert.strictEqual(MODP.preVerdict(B,'220',48.5,47).label,'LIMIT 48¢','0.5¢ under the ask is close enough');
assert.strictEqual(MODP.preVerdict(B,'220',52,48).label,'PASS');
assert.strictEqual(MODP.preVerdict(B,'220',47,45).label,'TAKE ASK');
assert.ok(/Robinhood line/.test(h4+html)&&/data-bb=/.test(html),'line is the main field, with a bid box');
// quarter Kelly on $1,000: p 53.5%, ask 49¢ + 2¢ fee -> f = .025/.49, stake 250*f = $12.76 -> 25 contracts at 51¢ = $12.75
const z=MODP.size(.535,.49,{bank:1000,kelly:.25,fee:.02});assert.strictEqual(z.n,50);assert.strictEqual(z.usd,25.5);assert.strictEqual(z.bank,2000,'Mod bankroll, not the Live Picks setting');
assert.strictEqual(MODP.size(.5,.49,{bank:1000,kelly:.25,fee:.02}).n,0,'no edge after fee: no bet');
assert.ok(/Bet <b>\$/.test(html),'take at halftime shows a bet size');
// strategy logs: one per strategy, a fill settles from the final total
global.MODLOG=require('../js/core/mod-log.js').MODLOG;
assert.strictEqual(MODLOG.slugOf('Strength of Teams'),'strength-of-teams');
assert.strictEqual(MODLOG.slugOf('Unidirectional Total'),'unidirectional-total');
MODLOG.add('strength-of-teams',{id:'t1',ref:'b',game:'MIA @ MEM',game_id:'7',side:'Under',line:228.5,price:50,contracts:15,fee:2});
assert.strictEqual(MODLOG.list('strength-of-teams')[0].cost,7.8);assert.strictEqual(MODLOG.list('quarter-pace').length,0,'kept apart');
assert.strictEqual(MODLOG.settleTotals([{id:'7',st:'post',a:{score:110},h:{score:112}}]),1);
const L1=MODLOG.list('strength-of-teams')[0];assert.strictEqual(L1.result,'win');assert.strictEqual(L1.pnl,7.2);
assert.strictEqual(MODLOG.file('strength-of-teams',MODLOG.list('strength-of-teams')).summary.profit,7.2);
// actual total cost from Robinhood replaces the assumed fee: 15 @ 50¢ charged $7.56 -> fee 0.4¢, win pays $7.44
MODLOG.add('strength-of-teams',{id:'t2',ref:'b2',game:'A @ B',game_id:'8',side:'Under',line:220,price:50,contracts:15,fee:2,total_cost:'7.56'});
const T2=MODLOG.list('strength-of-teams').find(e=>e.id==='t2');assert.strictEqual(T2.cost,7.56);assert.strictEqual(T2.fee,0.4);
MODLOG.settleTotals([{id:'8',st:'post',a:{score:100},h:{score:100}}]);assert.strictEqual(MODLOG.list('strength-of-teams').find(e=>e.id==='t2').pnl,7.44);
MODLOG.remove('strength-of-teams','t2');
// suggested limit reads "47¢, N": the price and the quarter-Kelly contracts at that price
{const hh=MODP.render([],{nba:[]},{bank:1000,kelly:.25,fee:.02,maxP:.8});const m=/Sugg\. limit<\/small><b>([\d.]+)¢, (\d+)<\/b>/.exec(hh);
 assert.ok(m&&+m[2]===MODP.size(.531,+m[1]/100,{bank:1000,kelly:.25,fee:.02}).n,'limit shows contracts, sized on the real-line 53.1%, not the listed 53.5%');}
// limits are whole cents: bid 48.5 + 1 = 49.5 is capped and rounded down to 49¢
{const b=ModRecommendedBets.LISTED_BETS.find(x=>/MIA @ MEM/.test(x.game));assert.strictEqual(MODP.preVerdict(b,'228.5','49.7','48.5').label,'LIMIT 49¢');}
console.log('mod-picks ok');
// with logs loaded the cards carry a log row and the strategy strip
const h5=MODP.render([],{nba:[{id:'2',st:'pre',a:{abbr:'MIA'},h:{abbr:'MEM'}}]},S);
assert.ok(/data-sel="pre\|/.test(h5)&&!/✎ Log fill/.test(h5)&&/Strategy logs/.test(h5)&&/data-lpanel/.test(h5)&&!/data-logrow/.test(h5),'a row is picked by clicking it (no Log fill button); the form is the menu panel');
// running P&L per strategy: the settled win (+$7.20) draws a line, open bets don't
assert.deepStrictEqual(MODP.pnlPts([{result:'win',pnl:7.2,settled_at:'2'},{result:null,pnl:null},{result:'loss',pnl:-3,settled_at:'3'}]),[0,7.2,4.2]);
assert.ok(/class="lpm-pc up"/.test(h5)&&/\+\$7\.20/.test(h5),'strength of teams chart up $7.20');
assert.ok((h5.match(/class="lpm-pcard"/g)||[]).length===Object.keys(MODLOG.STRATS).length,'one chart per strategy');
console.log('mod-picks logs ok');
// Strength of Teams found automatically: tiers from standings, a priced combo gets an Auto card, every game a direction
global.StrengthOfTeamsModel=require('../wesley-tests/strength-of-teams/model.js');
const T=Array.from({length:30},(_,i)=>({abbr:'T'+i,pct:1-i/30,gp:26}));T[2].abbr='HOU';T[29].abbr='MIL';T[0].abbr='SA';T[1].abbr='OKC';
MODP.setRanks(T);
const tg=MODP.sotGame({a:{abbr:'MIL'},h:{abbr:'HOU'},o:{tot:228.5}});
assert.strictEqual(tg.combo,'top_bottom');assert.strictEqual(tg.priced.side,'Over');assert.strictEqual(tg.dir,'Over');
assert.strictEqual(MODP.sotGame({a:{abbr:'SA'},h:{abbr:'OKC'},o:{tot:230}}).priced.side,'Under','top vs top Under');
assert.strictEqual(MODP.sotGame({a:{abbr:'T10'},h:{abbr:'T12'},o:{tot:230}}).priced,null,'middle v middle: direction only');
const h6=MODP.render([],{nba:[{id:'50',st:'pre',a:{abbr:'MIL'},h:{abbr:'HOU'},o:{tot:228.5}}]},S);
assert.ok(/<b class="lpm-game">MIL @ HOU<\/b>/.test(h6)&&!/lpm-auto/.test(h6),'auto card for the Bucks game, no separate Auto tag');
// WAS @ BOS on Muse's list and WSH @ BOS on ESPN are one game: one card, keeping the listed id
const h7=MODP.render([],{nba:[{id:'60',st:'pre',a:{abbr:'WSH'},h:{abbr:'BOS'},o:{tot:218.5}}]},S);
assert.strictEqual((h7.match(/<b class="lpm-game">(WAS|WSH) @ BOS/g)||[]).length,1,'WAS/WSH: one card');
assert.ok(/data-b="2026-12-16-was-bos-over"/.test(h7),'listed id kept');
assert.ok(/class="lpm-nav"/.test(h7)&&/data-jump="lpm-2026-12-16-cn"/.test(h7),'section menu');
assert.ok(/Direction · every game/.test(h6)&&/lpm-dirv ov/.test(h6),'direction table');
console.log('mod-picks auto ok');
// Line Move section renders (no file in node: shows the run hint)
assert.ok(/Line Move/.test(MODP.render([],{nba:[]},S)),'line move section');
assert.ok(/Combined Net/.test(MODP.render([],{nba:[]},S)),'combined net section');
assert.ok(/class="lpm-tip"[^>]*data-tip="Pregame\. Predicts how far/.test(MODP.render([],{nba:[]},S)),'Line Move brief on hover');
const fx=MODP.lmFactors({factors:[{label:'A',points:.1},{label:'Eff',points:.84},{label:'C',points:-.3},{label:'D',points:.2},{label:'E',points:.05}]});
assert.ok(/<b class="pos">\+0\.84<\/b><span>Eff/.test(fx)&&/all factors \(5\)/.test(fx)&&fx.indexOf('Eff')<fx.indexOf('>C<'),'factors: biggest first, rest behind a toggle');
console.log('mod-picks line move ok');
