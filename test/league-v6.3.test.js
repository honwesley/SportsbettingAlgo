#!/usr/bin/env node
// Checks for the league v6.3 engine and builders: market math, CLV/line-move signs, Holm, walk-forward isolation,
// and that no feature can see its own game or a later one.  Run: node test/league-v6.3.test.js
'use strict';
const assert = require('assert');
const E = require('../model/backtesting/league-v6.3.js');
const S = require('../model/features/sbr-v63.js');
const U = require('../model/features/ufc-v63.js');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, a + ' != ' + b);

// odds
close(E.noVig(-110, -110), 0.5);
close(E.implied(-150), 0.6);
assert.strictEqual(E.decimalToAmerican(2.5), 150);
assert.strictEqual(E.decimalToAmerican(1.5), -200);
close(E.unitProfit(-110, 'win'), 100 / 110);
assert.strictEqual(E.unitProfit(150, 'loss'), -1);

// targets, settling and CLV signs
const cfg = { markets: { ml: { type: 'ml', threshold: 0.03, clip: 0.1 }, total: { type: 'total', threshold: 0.3, clip: 1 }, spread: { type: 'spread', threshold: 2, clip: 6 } }, default_price: -110 };
const row = { markets: { ml: { close_p: 0.6, open_p: 0.55, close_price_home: -150, close_price_away: 130, outcome: 1 }, total: { close: 6, open: 5.5, actual: 7 }, spread: { close: -3, open: -1, margin: 5 } } };
close(E.target(row, 'ml', 'close', cfg), 0.4);
close(E.target(row, 'total', 'open', cfg), 1.5);
close(E.target(row, 'spread', 'close', cfg), 2); // home -3 won by 5: covered by 2
assert.strictEqual(E.settle(row, 'spread', 'home', 'close', cfg), 'win');
assert.strictEqual(E.settle(row, 'total', 'away', 'close', cfg), 'loss');
close(E.clv(row, 'ml', 'home', cfg), 5);   // bought home at 55%, closed 60%: +5 points
close(E.clv(row, 'total', 'home', cfg), 0.5); // over 5.5, closed 6
close(E.clv(row, 'spread', 'home', cfg), 2); // home -1, closed -3: got 2 points better
close(E.clv(row, 'spread', 'away', cfg), -2);

// Holm: the smallest p is tested at alpha/m
const h = E.holm([{ rawP: 0.01 }, { rawP: 0.04 }, { rawP: 0.3 }], 0.05);
assert.deepStrictEqual(h.map(t => t.pass), [true, false, false]);

// slope
close(E.slope([{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 6 }], 'x', 'y'), 2);

// walk-forward isolation flags a training game after the first test game
assert.strictEqual(E.isolation([{ season: 2019, completed: true, date: '2020-02-01T00:00:00Z' }, { season: 2020, date: '2020-01-01T00:00:00Z' }], 2020).isolated, false);

// SBR builder: a game's features never change when that game's or any later game's score changes
function sbrGames(lastScore) {
  const g = [];
  for (let d = 1; d <= 20; d++) g.push({ id: 'g' + d, season: 2015, date: '2015-10-' + String(d).padStart(2, '0'), home: d % 2 ? 'BOS' : 'NYR', away: d % 2 ? 'NYR' : 'BOS', hs: d === 10 ? lastScore : 3, as: 2, ml: {}, total: {} });
  return g;
}
const a = S.buildRows(sbrGames(3), 'nhl').rows, b = S.buildRows(sbrGames(9), 'nhl').rows;
for (let i = 0; i < 10; i++) assert.deepStrictEqual(a[i].f, b[i].f, 'feature of game ' + (i + 1) + ' moved when game 10 changed');
assert.notDeepStrictEqual(a[10].f, b[10].f, 'game 11 should see game 10');
// back-to-back flag
const b2b = S.buildRows([{ id: 'x1', season: 2015, date: '2015-10-01', home: 'BOS', away: 'NYR', hs: 1, as: 0 }, { id: 'x2', season: 2015, date: '2015-10-02', home: 'BOS', away: 'MTL', hs: 1, as: 0 }], 'nhl').rows;
assert.strictEqual(b2b[1].f.b2b_home, 1);
assert.strictEqual(b2b[1].f.b2b_away, 0);
// SBR year repair: NHL Jan game of season 2020 belongs to 2021
const fixed = S.fromSbr([{ season: 2020, date: 20200113, home_team: 'Flyers', away_team: 'Penguins', home_final: '3', away_final: '2' }], 'nhl').games[0];
assert.strictEqual(fixed.date, '2021-01-13');

// UFC: features of a card use only earlier cards
const s = U.newState();
const before = U.features(s, 'A', 'B', '2020-01-01');
U.learn(s, 'A', 'B', false, '2020-01-01');
const after = U.features(s, 'A', 'B', '2020-02-01');
assert.strictEqual(before.elo_diff, 0);
assert.ok(after.elo_diff > 0);
assert.strictEqual(before.debut_fav, 1);

console.log('league v6.3 tests passed');
