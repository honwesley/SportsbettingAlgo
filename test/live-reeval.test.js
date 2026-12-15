const assert = require('assert');
const L = require('../js/core/live-reeval.js');
// Derived ML
assert(Math.abs(L.spreadToWinProb(0) - 0.5) < 1e-9);
assert(L.spreadToWinProb(-7) > 0.68 && L.spreadToWinProb(-7) < 0.75);
const ml = L.derivedMoneyline(-7);
assert(ml.homeML < -200 && ml.awayML > 200);
// Wesley example: stale 50%, live 70%, true 69% -> edge -1%, still win-first takeable
const r = L.reevaluate({ trueProb: 0.69, stalePrice: 0.50, livePrice: 0.70, lead: 10, fracRemaining: 0.25, league: 'NBA' });
assert(Math.abs(r.edge + 0.01) < 1e-9);
assert(r.drawbacks.some(d => d.includes('Negative edge')));
assert.strictEqual(r.verdict.startsWith('TAKE'), true);
// Early big lead drawback
const e = L.reevaluate({ trueProb: 0.65, stalePrice: 0.55, livePrice: 0.60, lead: 12, fracRemaining: 0.9, league: 'NBA' });
assert(e.drawbacks.some(d => d.includes('early')));
// Price cap
const c = L.reevaluate({ trueProb: 0.85, livePrice: 0.85, lead: 20, fracRemaining: 0.1 });
assert.strictEqual(c.verdict, 'PASS');
console.log('live-reeval: all passed');
