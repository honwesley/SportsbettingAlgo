'use strict';
const assert=require('assert'); const F=require('./fees.js');
// p=50 c=100 non-Gold: .10*.25*100=2.50 +1+2=5.50
let r=F.calc({p:.5,c:100}); assert.strictEqual(r.commission,2.5); assert.strictEqual(r.total,5.5);
assert.ok(Math.abs(r.effectivePrice-.555)<1e-9);
// Gold halves commission
assert.strictEqual(F.calc({p:.5,c:100,gold:true}).commission,1.25);
// rounding up: .10*.26*.74*100=1.924 -> 1.93
assert.strictEqual(F.calc({p:.26,c:100,exchange:false,nfa:false}).commission,1.93);
// toggles off, edges
assert.strictEqual(F.calc({p:0,c:100}).commission,0);
assert.strictEqual(F.calc({p:.5,c:0}).total,0);
// symmetry p vs 1-p commission
assert.strictEqual(F.calc({p:.1,c:100}).commission,F.calc({p:.9,c:100}).commission);
// curve peak at 50
let pts=F.curve({c:100}); assert.strictEqual(Math.max(...pts.map(x=>x.total)),pts[50].total);
console.log('robinhood-fees: all passed');
