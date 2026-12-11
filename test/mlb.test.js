// MLB: the baseball model (model.js), ESPN's live state (live.js), Live Picks inputs (scan.js), paper pick text
// (paper.js), settling run lines and totals (bets.js), Kalshi's MLB tickers (kalshi.js, loader.js). Run: node test/mlb.test.js
const assert=require('assert');
Object.assign(global,require('../js/core/model.js'));
global.GL=require('../js/core/loader.js').GL;
const {LV}=require('../js/core/live.js'),{SCAN}=require('../js/core/scan.js');global.BT=require('../js/core/bets.js').BT;const {PB}=require('../js/core/paper.js'),{KX}=require('../js/core/kalshi.js');
const C=SPORTS.mlb,near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a} vs ${b}`),win=m=>sumIf(m.D.pm,x=>x>0);
// a half-inning: league-average hitting scores about half a run, three in four innings are scoreless
{const R=mlbTable(4.45/9).R,mean=a=>a.reduce((s,v,i)=>s+v*i,0);near(mean(R[0]),.495,.006,'runs per inning');near(R[0][0],.73,.03,'scoreless innings');
 assert.ok(mean(R[7])>2&&mean(R[7])<2.5,'bases loaded, no outs');assert.ok(mean(R[16])<.15,'two outs, nobody on');near(mean(R[2]),1.05,.15,'runner on 2nd, no outs')}
const base={hs:0,as:0,period:0,half:'top',outs:0,bases:0,preMLh:.6,preMLa:.4,preTot:8.5,spLine:-1.5,mlH:NaN,mlA:NaN,totLine:8.5,ov:.5,un:.5};
// pregame: it matches the moneyline and the total; the favorite covers −1.5 a lot less often than it wins
{const m=model(base,C);near(win(m),.6,.006,'pregame win');near(sumIf(m.D.pt,t=>t>8.5),.5,.02,'over 8.5');
 const rl=sumIf(m.D.pm,x=>x>=2);assert.ok(rl>.33&&rl<.45,'home −1.5: '+rl);assert.ok((m.D.pm.get(0)||0)<1e-6,'no ties');assert.ok(m.pX>.06&&m.pX<.13,'extra innings '+m.pX);
 assert.strictEqual(m.src,'moneyline');assert.strictEqual(m.tsrc,'pregame')}
// late game
const at=st=>model({...base,...st},C);
assert.ok(win(at({hs:3,as:2,period:9,half:'top',outs:2}))>.94,'home up 1, two outs in the top of the 9th');
assert.strictEqual(at({hs:3,as:2,period:9,half:'top',outs:2}).D.pm.get(2)||0,0,'home ahead after the top of the 9th: no bottom half, so no more home runs');
{const m=at({hs:2,as:3,period:9,half:'bot',outs:2});const big=sumIf(m.D.pm,x=>x>=2);assert.ok(big<.01,'a walk-off wins by one: '+big)}
assert.ok(win(at({hs:2,as:3,period:9,half:'bot',outs:2}))<win(at({hs:2,as:3,period:9,half:'bot',outs:0})),'more outs, less chance');
assert.ok(win(at({hs:2,as:3,period:9,half:'bot',outs:1,bases:4}))>win(at({hs:2,as:3,period:9,half:'bot',outs:1,bases:0})),'a runner on 3rd helps');
// three outs: the half is over (Mid 5th = the bottom of the 5th is next)
{const a=at({hs:1,as:1,period:5,half:'top',outs:3}),b=at({hs:1,as:1,period:5,half:'bot',outs:0});near(win(a),win(b),1e-9,'Mid 5th = bottom 5th, no outs')}
// extras start with a runner on second
{const m=at({hs:4,as:4,period:10,half:'top',outs:0,bases:2});near(win(m),.55,.05,'tied in the 10th')}
// over
assert.deepStrictEqual([...at({hs:4,as:2,period:9,half:'bot',outs:3,final:true}).D.pm],[[2,1]]);
assert.deepStrictEqual([...at({hs:5,as:4,period:10,half:'top',outs:3}).D.pm].length>0,true);
// live lines only (no pregame): backed out of the live moneyline from where the game is
{const m=model({...base,preMLh:NaN,preMLa:NaN,preTot:NaN,hs:2,as:1,period:4,half:'top',outs:1,mlH:.7,mlA:.32,totLine:7.5,ov:.52,un:.5},C);near(win(m),.7/1.02,.02,'live moneyline');assert.strictEqual(m.src,'live moneyline')}
// ESPN's summary: inning, half, outs, runners from the live situation; or from the newest play
const sum=(o={})=>({header:{competitions:[{competitors:[{id:'10',homeAway:'home',score:'3',team:{id:'10',abbreviation:'NYY',location:'New York',name:'Yankees'}},{id:'2',homeAway:'away',score:'2',team:{id:'2',abbreviation:'BOS',location:'Boston',name:'Red Sox'}}],
 status:{period:o.per||7,displayClock:'0:00',type:{state:'in',name:'STATUS_IN_PROGRESS',shortDetail:'sd' in o?o.sd:'Bot 7th',completed:false}}}]},situation:o.sit,plays:o.plays||[]});
{const r=LV.parse(sum({sit:{outs:1,onFirst:{playerId:1},onThird:true,balls:2,strikes:1}}),'mlb');assert.deepStrictEqual([r.inning,r.top,r.outs,r.bases,r.hs,r.as,r.poss],[7,false,1,5,3,2,1]);
 const r2=LV.parse(sum({sd:'Mid 7th',plays:[{period:{type:'Top',number:7},outs:3}]}),'mlb');assert.deepStrictEqual([r2.top,r2.outs,r2.bases],[true,3,0]);
 const r3=LV.parse(sum({sd:'',plays:[{period:{type:'Top',number:6},outs:2,onSecond:{id:1}}]}),'mlb');assert.deepStrictEqual([r3.top,r3.outs,r3.bases],[true,2,2]);
 // Live Picks inputs and a full run
 const S=SCAN.settings({});const o=SCAN.run('mlb',r,{mlH:'-150',mlA:'+130',spH:'-1.5',tot:'8.5'},{mlH:'-250',mlA:'+200',spH:'-1.5',spHo:'+120',spAo:'-145',tot:'8.5',ov:'-110',un:'-110'},S,{a:'Red Sox',h:'Yankees'});
 assert.deepStrictEqual([o.I.period,o.I.half,o.I.outs,o.I.bases],[7,'bot',1,5]);assert.ok(o.lines.length===6,'6 priced lines');assert.ok(o.m.mlb);
 assert.strictEqual(PB.stateOf('mlb',r,{a:'BOS',h:'NYY'}),'BOS 2, NYY 3 · Bot 7th · 1 out · on 1st, 3rd')}
// run lines and totals settle from the final score like any other game
{const rl=BT.ruleFromSide('spH',true,-1.5,8.5,false);assert.strictEqual(BT.outcome(rl,3,5),'win');assert.strictEqual(BT.outcome(rl,4,5),'loss');
 const ov=BT.ruleFromSide('ov',true,-1.5,8.5,false);assert.strictEqual(BT.outcome(ov,4,5),'win')}
// the scoreboard: outs and runners on the card; between innings is a break
{const j={events:[{id:'1',date:'2026-06-01T23:05Z',status:{type:{state:'in',shortDetail:'Top 3rd'}},competitions:[{status:{period:3,type:{state:'in',shortDetail:'Top 3rd'}},situation:{outs:2,onFirst:true,onSecond:false,onThird:true},competitors:[{homeAway:'home',score:'1',team:{id:'10',abbreviation:'NYY'}},{homeAway:'away',score:'0',team:{id:'2',abbreviation:'BOS'}}]}]}]};
 const g=GL.parse(j)[0];assert.deepStrictEqual(g.sit,{outs:2,b:5,balls:0,strikes:0});assert.strictEqual(GL.phase(g,'mlb'),'live');
 assert.strictEqual(GL.phase({...g,sd:'Mid 3rd'},'mlb'),'break');assert.strictEqual(GL.phase({...g,sd:'Top 10th',per:10},'mlb'),'ot');assert.strictEqual(GL.phase({...g,sd:'End 10th',per:10},'mlb'),'break')}
// Kalshi: MLB tickers carry the first pitch (Eastern): KXMLBGAME-26OCT282000MILTB
{assert.strictEqual(GL.kalshiLink('mlb',{t:'2026-10-29T00:00Z',a:{abbr:'MIL'},h:{abbr:'TB'}}),'https://kalshi.com/markets/kxmlbgame/mlb-game/kxmlbgame-26oct282000miltb');
 const M=(t,y)=>({ticker:t,event_ticker:t.split('-').slice(0,2).join('-'),yes_sub_title:y,status:'active'});
 const ev=KX.findEvent([M('KXMLBGAME-26OCT282000MILTB-TB','Tampa Bay'),M('KXMLBGAME-26OCT282000MILTB-MIL','Milwaukee')],{date:'2026-10-29T00:00Z',h:{abbr:'TB',loc:'Tampa Bay'},a:{abbr:'MIL',loc:'Milwaukee'}});
 assert.deepStrictEqual([ev.h,ev.a,ev.tail],['TB','MIL','26OCT282000MILTB']);assert.strictEqual(KX.series('mlb','GAME'),'KXMLBGAME')}
// seasons: baseball goes by the calendar year
assert.strictEqual(GL.seasonNow('mlb',new Date('2026-12-11T12:00Z')),2026);assert.strictEqual(GL.seasonNow('mlb',new Date('2027-02-20T12:00Z')),2027);assert.strictEqual(GL.seasonLabel('mlb',2026),'2026');
process.stdout.write('MLB tests passed\n');
