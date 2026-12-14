// Power score v7 backtest helpers (model/backtesting/power-v7.js). Run: node test/power-v7.test.js
const assert = require('assert');
const P = require('../model/backtesting/power-v7.js');
const M = require('../js/core/model.js');
// the backtest scores sides exactly like the site at the site's hit weight
for (const [mp, cost] of [[0.5, 0.5], [0.8, 0.75], [0.8, 0.85], [0.6, 0.52]]) {
  const ev = mp * (1 / cost - 1) - (1 - mp);
  assert.ok(Math.abs(P.score(mp, cost, ev, M.HIT_W) - M.power(mp, cost, ev)) < 1e-9, `score ${mp} at ${cost}`);
}
// weight 0 is the old edge-only score, with no cap
assert.strictEqual(P.score(0.6, 0.5, 0.2, 0), 10);
// tiers: hit rate excludes pushes, ROI counts them as 0
const t = P.tierTable([{ s: 9, mp: 0.9, result: 'win', profit: 0.2 }, { s: 9, mp: 0.9, result: 'loss', profit: -1 }, { s: 9, mp: 0.9, result: 'push', profit: 0 }]);
assert.strictEqual(t[0].bets, 3); assert.strictEqual(t[0].hit, 0.5); assert.ok(Math.abs(t[0].roi - (-0.8 / 3)) < 1e-9);
console.log('Power v7 tests passed');
