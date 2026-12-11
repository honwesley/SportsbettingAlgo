// MMA: the fight model (model.js), ESPN's fight feeds and Kalshi matching (loader.js), settling fight bets
// (bets.js, paper.js) and Live Picks inputs (scan.js). Run: node test/mma.test.js
const assert=require('assert'),fs=require('fs'),path=require('path');
Object.assign(global,require('../js/core/model.js'));
global.GL=require('../js/core/loader.js').GL;
const {SCAN}=require('../js/core/scan.js');
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.window={dispatchEvent(){}};global.CustomEvent=function(){};
const {BT}=require('../js/core/bets.js');global.BT=BT;
const fx=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',f),'utf8'));
const near=(a,b,e=1e-3)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const C=SPORTS.mma,base={rounds:3,period:0,clock:0,hs:0,as:0,poss:0,preMLh:.6,preMLa:.44,preTot:2.5,mlH:NaN,mlA:NaN,ov:NaN,un:NaN,dsY:NaN,dsN:NaN,totLine:NaN};

// ---- the model ----
let r=model(base,C);
const tot=m=>[...m.values()].reduce((s,v)=>s+v,0);
near(tot(r.D.pm),1,1e-9);near(tot(r.D.pt),1,1e-9);
near(r.wH,.6/1.04);                                   // pregame: the no-vig moneyline
near(sumIf(r.D.pt,t=>t>2.5),.5);                      // the pregame rounds line is 50/50
near(r.pDec,r.D.pt.get(3));                           // a decision is exactly 3 rounds
assert.ok(r.pHf>r.wH&&r.pHd<r.wH);                    // the favorite wins finishes more often than decisions
assert.ok(r.fin[0].h+r.fin[0].a>r.fin[2].h+r.fin[2].a); // more finishes early
// a market quote sets the finish rate: go the distance at 38% (no-vig) means 38% decisions
near(model({...base,dsY:.39,dsN:.63},C).pDec,.39/1.02);
// live: late in round 3 with the underdog up 2 rounds to 0 on your card, the favorite needs a finish
r=model({...base,period:3,clock:1,as:2,hs:0},C);assert.ok(r.wH<.15&&r.decH===0);
// winning this round tilts it
assert.ok(model({...base,period:2,clock:3,poss:1},C).wH>model({...base,period:2,clock:3},C).wH);
// no pregame line: backed out of the live moneyline
r=model({...base,preMLh:NaN,preMLa:NaN,period:2,clock:3,mlH:.75,mlA:.28},C);near(r.wH,.75/1.03,2e-3);assert.strictEqual(r.src,'live moneyline');
// over: nothing left
r=model({...base,period:4},C);assert.strictEqual(r.tRem,0);near(r.pDec,1);
// a 5-round fight
r=model({...base,rounds:5,preTot:3.5},C);assert.ok(r.D.pt.has(5));near(sumIf(r.D.pt,t=>t>3.5),.5);
// pricing: rounds labels and the distance contract
const P=price({...base,mlH:.62,mlA:.42,totLine:2.5,ov:.52,un:.52,dsY:.45,dsN:.58},model(base,C),{h:'Oliveira',a:'Lopes'},{fee:.02});
assert.deepStrictEqual(P.sides.map(x=>x.label),['Lopes moneyline','Oliveira moneyline','Over 2.5 rounds','Under 2.5 rounds','Goes the distance','Ends inside the distance']);
near(P.sides[4].mp,model(base,C).pDec);
// Rate a Line: go the distance
near(rate(model(base,C),{mkt:'dist',pick:'n',price:.5},false).mp,1-model(base,C).pDec);

// ---- ESPN feeds ----
const G=GL.parseMMA(fx('mma-ufc.json'),'ufc');
assert.strictEqual(G.length,6);
const sub=G.find(g=>g.mma.cid==='401933601'),ko=G.find(g=>g.mma.cid==='401936473'),dec=G.find(g=>g.mma.cid==='401938020'),lv=G.find(g=>g.mma.cid==='401928327'),main=G.find(g=>g.mma.cid==='401913649');
assert.strictEqual(sub.id,'ufc-600062700-401933601');
assert.deepStrictEqual([sub.h.loc,sub.a.loc,sub.a.score,sub.h.score],['Bruno Silva','Jafel Filho',1,0]); // red corner is home
assert.deepStrictEqual([sub.mma.x.method,sub.mma.x.dec,sub.mma.x.how],['Submission',false,'Submission · R1 3:23']);near(sub.mma.x.end,203/300);
assert.deepStrictEqual([ko.mma.x.method,ko.mma.x.how],['KO/TKO','KO/TKO · R2 4:01']);near(ko.mma.x.end,1+241/300);
assert.deepStrictEqual([dec.mma.x.dec,dec.mma.x.end,dec.mma.R,dec.mma.main],[true,5,5,true]);
assert.deepStrictEqual([lv.st,lv.per,lv.clock,lv.sd],['in',2,'3:25','R2 · 3:25 left']); // ESPN's clock is time gone
assert.deepStrictEqual([main.mma.main,main.mma.R,main.h.abbr,main.a.abbr],[true,5,'OLI','LOP']);
// DraftKings odds lined up by fighter
{const real=global.fetch;global.fetch=async()=>({ok:true,json:async()=>fx('mma-odds.json')});
 GL.mmaOdds(main).then(o=>{assert.deepStrictEqual([o.mlH,o.mlA,o.tot,o.ov,o.un],['-155','130','2.5','-110','-120']);assert.deepStrictEqual(o.vmH,{ko:'+350',sub:'+300',dec:'+380'});global.fetch=real;console.log('mma odds ok')})}
// Kalshi: fights matched by last names (Kalshi spells some longer), Robinhood's page from the event title
const K=fx('kalshi-fights.json').events.map(e=>({ser:'KXUFCFIGHT',ev:e.event_ticker,title:e.title,markets:e.markets.map(m=>({ticker:m.ticker,name:m.yes_sub_title,ask:+m.yes_ask_dollars}))}));
let k=GL.kxMatch(K,lv);assert.strictEqual(k.ev,'KXUFCFIGHT-26DEC12PAVPER');assert.strictEqual(k.h.name,'Alex Sandro Silva Pereira');assert.strictEqual(k.a.name,'Sergei Pavlovich');
k=GL.kxMatch(K,G.find(g=>g.mma.cid==='401936140'));assert.strictEqual(k.h.name,'Roque Conceicao Moreira Junior'); // Conceição
assert.strictEqual(GL.kxMatch(K,sub),null); // a different week
// ---- settling fight bets ----
const x=dec.mma.x;
assert.strictEqual(BT.outcome({m:'ml',p:'a',ex:'push'},1,0,x),'win');
assert.strictEqual(BT.outcome({m:'tot',p:'o',L:2.5,ex:'push'},1,0,x),'win');
assert.strictEqual(BT.outcome({m:'tot',p:'u',L:1.5,ex:'push'},1,0,sub.mma.x),'win');
assert.strictEqual(BT.outcome({m:'tot',p:'o',L:1.5,ex:'push'},1,0,ko.mma.x),'win');
assert.strictEqual(BT.outcome({m:'dist',p:'y',ex:'lose'},1,0,x),'win');
assert.strictEqual(BT.outcome({m:'dist',p:'y',ex:'lose'},1,0,ko.mma.x),'loss');
assert.strictEqual(BT.outcome({m:'dist',p:'n',ex:'lose'},1,0,ko.mma.x),'win');
assert.strictEqual(BT.outcome({m:'ml',p:'h',ex:'push'},0,0,{nc:true,end:1,dec:false}),'push');
assert.deepStrictEqual(BT.ruleFromSide('dsN',false,0,0,true),{m:'dist',p:'n',ex:'lose'});
assert.deepStrictEqual(BT.ruleFromRate('dist','y',NaN,'no',true),{m:'dist',p:'n',ex:'lose'});
BT.save([{id:'f1',at:'2026-12-05T18:10:00Z',sp:'mma',gid:dec.id,away:'Roman Kopylov',home:'Israel Adesanya',label:'Goes the distance',rule:{m:'dist',p:'y',ex:'lose'},listed:.4,cost:.42,stake:10}]);
assert.strictEqual(BT.settleGame('mma',dec.id,1,0,null,x),1);
let b=BT.load()[0];assert.strictEqual(b.res,'win');assert.deepStrictEqual([b.fin.how,b.fin.dec,b.fin.as,b.fin.hs],['Decision',true,1,0]);
const pub=BT.toPublic(b);assert.deepStrictEqual([pub.market,pub.side,pub.line,pub.result.final.ended,pub.result.final.decision],['distance','goes_distance',null,'Decision',true]);
assert.deepStrictEqual(BT.fromPublic(pub).rule,{m:'dist',p:'y',ex:'lose'});
// ---- Live Picks inputs ----
const S=SCAN.settings(null);
const I=SCAN.inputs('mma',{period:2,clock:'3:25',rounds:5},{mlH:'-155',mlA:'130',tot:'2.5'},{mlH:.74,mlA:.29,dsY:.21,dsN:.81},S);
assert.deepStrictEqual([I.rounds,I.period,I.hs,I.as],[5,2,0,0]);near(I.clock,3+25/60);near(I.preMLh,155/255);near(I.mlH,.74);near(I.dsN,.81);
const out=SCAN.run('mma',{period:2,clock:'3:25',rounds:5},{mlH:'-155',mlA:'130',tot:'2.5'},{mlH:.74,mlA:.29,dsY:.21,dsN:.81},S,{h:'Pereira',a:'Pavlovich'});
assert.strictEqual(out.priced,4);assert.ok(out.lines.every(l=>isFinite(l.mp)));
console.log('mma tests ok');
