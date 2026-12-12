// MMA fight bets: method of victory and round betting, priced by the fight model and settled from the result. Run: node test/fight.test.js
const assert=require('assert'),M=require('../js/core/model.js'),{BT}=require('../js/core/bets.js');
const r=M.model({rounds:3,period:0,preMLh:.6,preMLa:.45},M.SPORTS.mma),P=M.mmaProps(r);
// every way the fight can end adds up to 1, and each fighter's methods add up to their win chance
let t=0;for(const k of['h','a'])for(const h of['ko','sub','dec'])t+=P.mov(k,h);assert.ok(Math.abs(t-1)<1e-9);
assert.ok(Math.abs(P.mov('h','ko')+P.mov('h','sub')+P.mov('h','dec')-r.wH)<1e-9);
let u=P.dec('x');for(let i=1;i<=3;i++)u+=P.rnd('x',i);assert.ok(Math.abs(u-1)<1e-9);
assert.ok(Math.abs(P.mov('h','fin')-P.mov('h','ko')-P.mov('h','sub'))<1e-12);
const x=M.rate(r,{mkt:'mov',pick:'h',how:'ko',price:.3},false,0);assert.ok(Math.abs(x.mp-P.mov('h','ko'))<1e-12&&x.edge<0);
// live in round 2: round 1 is gone
const r2=M.model({rounds:3,period:2,clock:2.5,preMLh:.6,preMLa:.45},M.SPORTS.mma);assert.strictEqual(M.mmaProps(r2).rnd('x',1),0);
// settling: KO in round 2 (1.4 rounds), submission in round 3, a decision, a finish ESPN didn't name, a no contest
const ko={end:1.4,dec:false,method:'KO/TKO'},sub={end:2.9,dec:false,method:'Submission'},dec={end:3,dec:true,method:'Decision'},fin={end:2.2,dec:false,method:''};
const mov=(p,h)=>BT.ruleFromRate('mov',p,NaN,null,false,h),rnd=(p,n,no)=>BT.ruleFromRate('rnd',p,NaN,no?'no':null,!!no,n),O=BT.outcome;
assert.strictEqual(O(mov('h','ko'),0,1,ko),'win');assert.strictEqual(O(mov('h','sub'),0,1,ko),'loss');assert.strictEqual(O(mov('a','dec'),1,0,dec),'win');
assert.strictEqual(O(mov('h','fin'),0,1,sub),'win');assert.strictEqual(O(mov('h','ko'),0,1,fin),null);assert.strictEqual(O(mov('h','dec'),0,0,{end:3,dec:true,draw:true}),'loss');
assert.strictEqual(O(rnd('h',2),0,1,ko),'win');assert.strictEqual(O(rnd('x',2),1,0,ko),'win');assert.strictEqual(O(rnd('a',3),1,0,sub),'win');assert.strictEqual(O(rnd('a',3,true),1,0,sub),'loss');
assert.strictEqual(O(rnd('a',3),1,0,{nc:true,dec:false}),'push');assert.strictEqual(O(rnd('h',3),0,1,dec),'loss');
// the bet file keeps them (and parlay legs with them)
const b={id:'1',at:'2026-01-01T00:00Z',sp:'mma',gid:'9',away:'A',home:'H',label:'H by KO/TKO',rule:mov('h','ko'),listed:.3,cost:.3,stake:10};
const f=BT.toFile([b,{...b,id:'2',rule:rnd('x',2)},{...b,id:'3',rule:{m:'parlay',legs:[{label:'x',sp:'mma',gid:'9',rule:rnd('a',1,true)}]}}],[],null);
assert.strictEqual(f.bets[0].market,'method_of_victory');assert.deepStrictEqual(f.bets[0].fight,{method:'ko_tko'});assert.strictEqual(f.bets[1].side,'either');
const back=BT.fromFile(JSON.stringify(f)).bets;assert.deepStrictEqual(back[0].rule,b.rule);assert.deepStrictEqual(back[1].rule,rnd('x',2));assert.deepStrictEqual(back[2].rule.legs[0].rule,rnd('a',1,true));
console.log('Fight bet tests passed');
