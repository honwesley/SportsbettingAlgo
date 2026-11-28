// Run: node test/model.test.js
const assert = require('assert');
const M = require('../model.js');

const base = {
  hs: 0, as: 0, period: 0, clock: 0, poss: 0, ytg: 75, runH: 0, runA: 0, runMin: 0,
  preSp: -3, preTot: 220, spLine: -3, totLine: 220, mom: 0.4, thresh: 0.03,
  bank: 1000, kelly: 0.25, sdM: 0, sdT: 0,
  preMLh: NaN, preMLa: NaN, mlH: 0.6, mlA: 0.44, spH: 0.5, spA: 0.5, ov: 0.5, un: 0.5,
};
const names = { h: 'Home', a: 'Away' };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// Odds conversion
near(M.toProb('-110', 'am'), 0.5238, 1e-3, 'American -110');
near(M.toProb('+150', 'am'), 0.4, 1e-9, 'American +150');
near(M.toProb('2.5', 'dec'), 0.4, 1e-9, 'Decimal 2.5');
near(M.toProb('52', 'prob'), 0.52, 1e-9, 'Probability 52');
assert.strictEqual(M.toAm(0.5), '−100');

// Pregame NBA: model reproduces the line (fair spread -3, fair total 220)
{
  const r = M.model(base, M.SPORTS.nba), P = M.price(base, r, names);
  assert.strictEqual(P.fairS, -3, 'fair spread');
  assert.strictEqual(P.fairT, 220, 'fair total');
  near(P.wH, M.cdf(3 / 12.5), 0.02, 'pregame win prob');
}

// Game over: outcome is certain
{
  const I = { ...base, hs: 100, as: 98, period: 4, clock: 0, spLine: -1.5, totLine: 198.5 };
  const r = M.model(I, M.SPORTS.nba), P = M.price(I, r, names);
  assert.strictEqual(P.wH, 1);
  assert.strictEqual(P.sides.find(s => s.key === 'spH').mp, 1);
  assert.strictEqual(P.sides.find(s => s.key === 'un').mp, 1);
}

// NFL key number: a 3-point final margin is common, and -3 pushes
{
  const I = { ...base, preTot: 44, totLine: 44 };
  const r = M.model(I, M.SPORTS.nfl), P = M.price(I, r, names);
  const push = P.sides.find(s => s.key === 'spH').push;
  assert.ok(push > 0.07 && push < 0.11, `NFL push on 3 is ${push}`);
}

// Momentum off means score + pregame rate only
{
  const I = { ...base, hs: 60, as: 50, period: 2, clock: 0, mom: 0 };
  const r = M.model(I, M.SPORTS.nba);
  near(r.meanM, 10 + 3 * 24 / 48, 1e-9, 'no-momentum mean margin');
}

// Power score: 5 at a fair price, 8 at 6 points of edge, capped at 0 and 10
assert.strictEqual(M.power(0.5, 0.5), 5);
near(M.power(0.56, 0.5), 8, 1e-9, 'power at +6 pts');
assert.strictEqual(M.power(0.9, 0.5), 10);
assert.strictEqual(M.power(0.2, 0.5), 0);

// Yes/No: NO on a spread wins whenever YES loses, and a tie on the number settles NO
{
  const I = { ...base, preTot: 44, totLine: 44 };
  const r = M.model(I, M.SPORTS.nfl);
  const yes = M.rate(r, { mkt: 'sp', pick: 'h', line: -3, side: 'yes', price: 0.5 }, true);
  const no = M.rate(r, { mkt: 'sp', pick: 'h', line: -3, side: 'no', price: 0.5 }, true);
  near(yes.w + no.w, 1, 1e-9, 'yes + no = 1');
  assert.strictEqual(no.push, 0);
  const book = M.rate(r, { mkt: 'sp', pick: 'a', line: 3, price: 0.5 }, false);
  near(no.w, book.w + book.push, 1e-9, 'NO on home -3 = away +3 plus the push');
}

// No pregame lines: with momentum off, the model matches the live market
{
  const I = { ...base, hs: 60, as: 50, period: 2, clock: 0, mom: 0, preSp: NaN, preTot: NaN, spLine: -8.5, totLine: 215.5, spH: 0.5, spA: 0.5, ov: 0.5, un: 0.5 };
  const r = M.model(I, M.SPORTS.nba);
  assert.strictEqual(r.src, 'live spread');
  near(r.meanM, 8.5, 1e-9, 'baseline margin from live spread');
  near(r.meanT, 215.5, 1e-9, 'baseline total from live total');
}

// Down and distance
assert.deepStrictEqual(M.parseDD('3, 7'), { down: 3, dist: 7 });
assert.deepStrictEqual(M.parseDD('3rd & 7'), { down: 3, dist: 7 });
assert.strictEqual(M.parseDD('3-7'), null);
near(M.epDD(75, 1, 10), M.ep(75), 1e-9, '1st and 10 is the baseline');
assert.ok(M.epDD(75, 3, 15) < M.epDD(75, 1, 10), '3rd and 15 is worth less');
assert.ok(M.epDD(30, 4, 1) < M.epDD(30, 3, 1), '4th down is worth less than 3rd');

// Recommendations are ranked by power score
{
  const P = { sides: [
    { label: 'A', ev: 0.20, edge: 0.05, power: 7.5 },
    { label: 'B', ev: 0.10, edge: 0.09, power: 9.5 },
    { label: 'C', ev: 0.15, edge: 0.06, power: 8.0 },
  ] };
  const R = M.recommend(P, { thresh: 0.03 });
  assert.deepStrictEqual([R.best, ...R.others].map(x => x.label), ['B', 'C', 'A']);
}

// Blowout slowdown in the final period
{
  const nfl = M.SPORTS.nfl;
  const g = { ...base, preSp: -3, preTot: 44, spLine: NaN, totLine: NaN, period: 4, clock: 10, mom: 0 };
  const big = M.model({ ...g, hs: 35, as: 7 }, nfl), off = M.model({ ...g, hs: 35, as: 7, blow: false }, nfl);
  assert.ok(big.blow === 1 && big.muT < off.muT * 0.7, 'big 4th-quarter lead slows scoring');
  assert.ok(big.sT < off.sT && big.sM < off.sM, 'and narrows the spread of outcomes');
  const close = M.model({ ...g, hs: 21, as: 7 }, nfl);
  assert.strictEqual(close.blow, 0, '14-point lead: no slowdown');
  const third = M.model({ ...g, hs: 35, as: 7, period: 3 }, nfl);
  assert.strictEqual(third.blow, 0, 'only in the final period');
}

// Football only produces reachable scores: from now on each team gains 0, 3, 6, 7, 8, 9, 10...
{
  const I = { ...base, preSp: -3, preTot: 44, spLine: NaN, totLine: NaN, hs: 20, as: 24, period: 4, clock: 2, poss: 1, ytg: 30, down: 3, dist: 5 };
  const r = M.model(I, M.SPORTS.nfl);
  const bad = r.D.cells.filter(([h, a, p]) => p > 1e-9 && ([1, 2, 4, 5].includes(h - 20) || [1, 2, 4, 5].includes(a - 24)));
  assert.strictEqual(bad.length, 0, 'no team gains 1, 2, 4 or 5 points');
  const pre = M.model({ ...base, preTot: 44 }, M.SPORTS.nfl);
  near(pre.meanM, 3, 0.05, 'drive model keeps the pregame margin');
}

console.log('All model tests passed');
