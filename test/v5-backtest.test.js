// Pure-function checks for the v5 current-model backtest. No game files, no network.
// Run: node test/v5-backtest.test.js
const assert = require('assert');
const V = require('../model/backtesting/v5-current-model.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ': ' + a + ' vs ' + b);

// American odds, including the missing-value trap (isFinite(null) is true).
assert.strictEqual(V.amP(-150), 0.6);
assert.strictEqual(V.amP(150), 0.4);
assert.strictEqual(V.amP('+150'), 0.4);
assert.ok(Number.isNaN(V.amP(null)));
assert.ok(Number.isNaN(V.amP(undefined)));
assert.ok(Number.isNaN(V.amP('')));
assert.ok(Number.isNaN(V.amP(NaN)));
assert.strictEqual(V.payout(-150).toFixed(4), '0.6667');
assert.strictEqual(V.payout(130), 1.3);

const I = V.pregameInput('nfl', { spread_home: -3, total_line: null, ml_home: null, ml_away: null, home_team: 'H', away_team: 'A' });
assert.strictEqual(I.hs, 0);
assert.strictEqual(I.as, 0);
assert.ok(Number.isNaN(I.mlH) && Number.isNaN(I.preMLh) && Number.isNaN(I.preTot) && Number.isNaN(I.totLine));

// Settlement. Home -3 winning by exactly 3 pushes. A tie pushes the moneyline.
// Over and under both push when the total lands on the line.
const line = { margin_home: 3, spread_home: -3, total_points: 41, total_line: 40 };
assert.strictEqual(V.settle('spH', line), 'push');
assert.strictEqual(V.settle('spA', line), 'push');
assert.strictEqual(V.settle('mlH', { margin_home: 0 }), 'push');
assert.strictEqual(V.settle('mlA', { margin_home: 0 }), 'push');
assert.strictEqual(V.settle('mlH', { margin_home: 1 }), 'win');
assert.strictEqual(V.settle('mlA', { margin_home: 1 }), 'loss');
assert.strictEqual(V.settle('ov', { total_points: 41, total_line: 40 }), 'win');
assert.strictEqual(V.settle('un', { total_points: 41, total_line: 40 }), 'loss');
assert.strictEqual(V.settle('ov', { total_points: 40, total_line: 40 }), 'push');
assert.strictEqual(V.settle('un', { total_points: 40, total_line: 40 }), 'push');
assert.strictEqual(V.settle('ov', { total_points: 39, total_line: 40 }), 'loss');
assert.strictEqual(V.settle('un', { total_points: 39, total_line: 40 }), 'win');

// Win-first filters, including the inclusive boundaries, and highest-floor ranking.
assert.strictEqual(V.pickWinFirst([{ side: 'low', floor: 0.599, cost: 0.40 }], 0.60), null);
assert.strictEqual(V.pickWinFirst([{ side: 'edge', floor: 0.70, cost: 0.76 }], 0.60), null);
assert.strictEqual(V.pickWinFirst([{ side: 'price', floor: 0.90, cost: 0.801 }], 0.60), null);
assert.strictEqual(V.pickWinFirst([{ side: 'mlH', floor: 0.75, cost: 0.80 }], 0.60).side, 'mlH');
assert.strictEqual(V.pickWinFirst([{ side: 'mlH', floor: 0.60, cost: 0.65 }], 0.60).side, 'mlH');
assert.strictEqual(V.pickWinFirst([
  { side: 'mlA', floor: 0.61, cost: 0.40 },
  { side: 'mlH', floor: 0.74, cost: 0.72 }
], 0.60).side, 'mlH');
assert.strictEqual(V.pickWinFirst([
  { side: 'mlA', floor: 0.70, cost: 0.68 },
  { side: 'mlH', floor: 0.70, cost: 0.55 }
], 0.60).side, 'mlH');

assert.strictEqual(V.edgeBucket(0.01), 'positive edge');
assert.strictEqual(V.edgeBucket(0), '0 to -2 pts');
assert.strictEqual(V.edgeBucket(-0.02), '0 to -2 pts');
assert.strictEqual(V.edgeBucket(-0.03), '-2 to -5 pts');
assert.strictEqual(V.edgeBucket(-0.05), '-2 to -5 pts');
assert.strictEqual(V.edgeBucket(-0.06), null);
assert.strictEqual(V.bucketNote(true, -0.01), 'high hit rate / negative expected value');
assert.strictEqual(V.bucketNote(true, 0.02), '');
assert.strictEqual(V.bucketNote(false, -0.05), '');

// 2 wins at -110, 1 loss, 1 push: +0.818 units, ROI +20.5%. Pushes stay in the denominator.
const known = V.betStats([
  { odds: -110, result: 'win' },
  { odds: -110, result: 'win' },
  { odds: -110, result: 'loss' },
  { odds: -110, result: 'push' }
], { bootstrap: false });
assert.strictEqual(known.units.toFixed(3), '0.818');
assert.strictEqual((100 * known.roi).toFixed(1), '20.5');
near(known.drawdown, 1, 1e-9, 'drawdown');

const sample = [1, -1, 0.5, -0.5, 0.2, 0.8, -0.3];
const once = V.bootstrapRoi(sample, { n: 1000, seed: 42 });
const twice = V.bootstrapRoi(sample, { n: 1000, seed: 42 });
assert.deepStrictEqual(once, twice);
assert.ok(once.lo <= once.hi);

// Six made-up games. Changing a later season's margin must not move an earlier
// season's recalibration or its bets. Flipping an earlier season must move the
// later season's fit. Same idea as test/leakage.test.js.
function row(id, season, p, margin, mlH, mlA) {
  return {
    game_id: 't' + id, season, p, margin_home: margin,
    home_score: 24, away_score: 24 - margin, total_points: 48 - margin,
    spread_home: -3, total_line: 45, ml_home: mlH, ml_away: mlA,
    home_team: 'H' + id, away_team: 'A' + id,
    kickoff_utc: season + '-09-' + String(id).padStart(2, '0') + 'T17:00Z',
    completed: true, home_level: 'nfl', away_level: 'nfl'
  };
}
const games = [
  row(1, 2018, 0.72, 7, -150, 130),
  row(2, 2018, 0.40, -6, 130, -150),
  row(3, 2018, 0.55, 3, -110, -110),
  row(4, 2019, 0.78, 10, -150, 130),
  row(5, 2019, 0.42, -3, 120, -140),
  row(6, 2020, 0.66, 4, -160, 140)
];
const opts = { minHistory: 3, minPs: [0.6] };
const base = V.walkForward(games, opts);
const later = games.map(g => Object.assign({}, g));
later[5].margin_home = -30;
later[5].home_score = 0;
later[5].away_score = 30;
const afterLater = V.walkForward(later, opts);
assert.ok(base.seasons[2019].fit);
assert.deepStrictEqual(afterLater.seasons[2019].fit, base.seasons[2019].fit);
assert.deepStrictEqual(afterLater.seasons[2019].bets, base.seasons[2019].bets);
assert.deepStrictEqual(afterLater.seasons[2018].fit, base.seasons[2018].fit);
assert.ok(base.seasons[2019].bets['win-first-60'].length >= 1, '2019 should place a bet');

const flipped = games.map(g => Object.assign({}, g));
flipped[3].margin_home = -flipped[3].margin_home;
flipped[4].margin_home = -flipped[4].margin_home;
const afterFlip = V.walkForward(flipped, opts);
assert.deepStrictEqual(afterFlip.seasons[2018].fit, base.seasons[2018].fit);
assert.deepStrictEqual(afterFlip.seasons[2019].fit, base.seasons[2019].fit);
assert.notDeepStrictEqual(afterFlip.seasons[2020].fit, base.seasons[2020].fit);

// The model itself does not read the final score. Scrambling every result leaves
// the pregame win probability and the edge-first side where they were.
const priced = games.map(g => V.scoreGame('nfl', g));
const scrambled = games.map(g => Object.assign({}, g, { margin_home: -35, home_score: 0, away_score: 35, total_points: 35 }));
const repriced = scrambled.map(g => V.scoreGame('nfl', g));
for (let i = 0; i < games.length; i++) {
  assert.ok(Number.isFinite(priced[i].p), games[i].game_id);
  assert.strictEqual(repriced[i].p, priced[i].p, games[i].game_id);
  assert.strictEqual(repriced[i].edge && repriced[i].edge.key, priced[i].edge && priced[i].edge.key, games[i].game_id);
}

// College rows without a line, before 2013, or with no FBS team stay out.
assert.strictEqual(V.keepGame('cfb', { completed: true, spread_home: -3, season: 2012, home_level: 'fbs', away_level: 'fbs' }), false);
assert.strictEqual(V.keepGame('cfb', { completed: true, spread_home: -3, season: 2013, home_level: 'fcs', away_level: 'fcs' }), false);
assert.strictEqual(V.keepGame('cfb', { completed: true, spread_home: -3, season: 2013, home_level: 'fbs', away_level: 'fcs' }), true);
assert.strictEqual(V.keepGame('nfl', { completed: true, spread_home: -3, season: 2011 }), true);
assert.strictEqual(V.keepGame('nfl', { completed: false, spread_home: -3, season: 2011 }), false);
assert.strictEqual(V.keepGame('nfl', { completed: true, spread_home: null, season: 2011 }), false);

console.log('v5-backtest: all checks passed');
