const assert = require('assert');
const U = require('../js/core/upset-stats.js');
const games = [
  { homeWinPct: .7, awayWinPct: .3, spreadHome: -8, homeWon: true },
  { homeWinPct: .7, awayWinPct: .3, spreadHome: -8, homeWon: false }, // upset
  { homeWinPct: .4, awayWinPct: .6, spreadHome: 4, homeWon: true },   // upset
  { homeWinPct: .4, awayWinPct: .6, spreadHome: 4, homeWon: false },
];
const r = U.analyze(games);
assert.strictEqual(r.games, 4); assert.strictEqual(r.upsets, 2);
assert.strictEqual(r.upsetRate, 0.5);
assert(r.buckets['30%+'].n === 2);
const w = U.upsetWatch({ homeWinPct: .35, awayWinPct: .65, homeProb: .58 });
assert.strictEqual(w.upsetPredicted, true); assert.strictEqual(w.predicted, 'home');
console.log('upset-stats: all passed');
