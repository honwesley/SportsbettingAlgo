'use strict';
const assert=require('assert'); const F=require('./fees.js');
// Official worked example: 100 @ $0.90 Gold -> commission $0.45,
// exchange $0.01/contract = $1.00, total fees $1.45, all-in $91.45. No NFA.
let r=F.calc({p:.9,c:100,gold:true});
assert.strictEqual(r.commission,0.45); assert.strictEqual(r.exchange,1);
assert.strictEqual(r.nfa,0); assert.strictEqual(r.total,1.45);
assert.strictEqual(r.allInCost,91.45);
// Cap: maximum commission $0.01/contract.
// 100 @ 26% non-Gold: raw .10*.26*.74*100=$1.924 -> capped $1.00;
// + exchange $1.00 = $2.00/leg, effective 28.0%.
r=F.calc({p:.26,c:100});
assert.strictEqual(r.commission,1); assert.strictEqual(r.capped,true);
assert.strictEqual(r.total,2); assert.ok(Math.abs(r.effectivePrice-.28)<1e-9);
// Straddle 26%+26%, 100/leg non-Gold: $4.00 total fees,
// effective combined 52+4=56.0% vs fair 56.8% at X=10 (WATCH, not TAKE/PASS).
assert.strictEqual(2*F.calc({p:.26,c:100}).total,4);
// Cap binds at p=50 for both Gold and non-Gold (raw $2.50 / $1.25 -> $1.00).
assert.strictEqual(F.calc({p:.5,c:100}).commission,1);
assert.strictEqual(F.calc({p:.5,c:100,gold:true}).commission,1);
assert.strictEqual(F.calc({p:.5,c:100}).total,2); // +$1 exchange, no NFA
// Under cap, Gold still halves: p=10 raw non-Gold $0.90, Gold $0.45.
assert.strictEqual(F.calc({p:.1,c:100}).commission,0.9);
assert.strictEqual(F.calc({p:.1,c:100,gold:true}).commission,0.45);
// Rounding up under cap: .05*.26*.74*100=0.962 -> 0.97
assert.strictEqual(F.calc({p:.26,c:100,gold:true,exchange:false}).commission,0.97);
// NFA defaults off for event contracts; explicit nfa:true models futures only.
assert.strictEqual(F.calc({p:.5,c:100}).nfa,0);
assert.strictEqual(F.calc({p:.5,c:100,nfa:true}).nfa,2);
// Toggles/edges, symmetry, curve peak (flat-topped by cap, max at p=50)
assert.strictEqual(F.calc({p:0,c:100}).commission,0);
assert.strictEqual(F.calc({p:.5,c:0}).total,0);
assert.strictEqual(F.calc({p:.1,c:100}).commission,F.calc({p:.9,c:100}).commission);
let pts=F.curve({c:100}); assert.strictEqual(Math.max(...pts.map(x=>x.total)),pts[50].total);
console.log('robinhood-fees: all passed');
