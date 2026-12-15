// Run: node test/model.test.js
const assert = require('assert');
const M = require('../js/core/model.js');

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

// Power score (built around winning, D-028): 90% hit chance (50% = 0, 90% = 10) + 10% edge (5 = fair), bad bets capped at 5
near(M.power(0.5, 0.5), 0.5, 1e-9, 'coin flip at a fair price is weak');
near(M.power(0.56, 0.5), 0.9 * 1.5 + 0.1 * 8, 1e-9, 'small favorite with 6 pts of edge');
assert.strictEqual(M.power(0.9, 0.5), 10);
assert.strictEqual(M.power(0.2, 0.5), 0);
near(M.power(0.8, 0.75), 0.9 * 7.5 + 0.1 * 7.5, 1e-9, '80% to hit at a good price is a Lean');
assert.strictEqual(M.power(0.8, 0.85), 5, 'likely to hit but overpriced: capped at 5 (Fair)');
assert.strictEqual(M.power(0.8, 0.79, -0.01), 5, 'negative EV (e.g. pushes) is capped too');
assert.ok(M.power(0.85, 0.8) > M.power(0.55, 0.48), 'a likely winner outranks a coin flip with more edge');
assert.strictEqual(M.verdict(M.power(0.8, 0.85)), 'Fair');
near(M.hitScore(0.7), 5, 1e-9, '70% to hit = 5');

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

// v7: a bet 70%+ likely to hit qualifies without the minimum edge, but never with negative EV
{
  const P = { sides: [
    { label: 'Likely', mp: 0.78, ev: 0.02, edge: 0.01, power: 6.1 },
    { label: 'Flip', mp: 0.55, ev: 0.02, edge: 0.01, power: 2.0 },
    { label: 'Bad', mp: 0.90, ev: -0.03, edge: -0.02, power: 5 },
  ] };
  const R = M.recommend(P, { thresh: 0.03 });
  assert.deepStrictEqual([R.best, ...R.others].map(x => x.label), ['Likely']);
  const R2 = M.recommend(P, { thresh: 0.03, hitMin: 0.95 });
  assert.strictEqual(R2.best, null, 'hitMin raises the bar');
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

// Hockey: no ties in the final score (OT/shootout adds a goal), the pregame moneyline is reproduced,
// and a late one-goal deficit gets a boost from the pulled goalie.
{
  const nhl = M.SPORTS.nhl, h = { ...base, preSp: NaN, preMLh: 0.6, preMLa: 0.44, preTot: 6.5, spLine: NaN, totLine: NaN, poss: 0 };
  const pre = M.model(h, nhl), P = M.price(h, pre, { h: 'H', a: 'A' });
  near(P.wH, 0.6 / 1.04, 0.005, 'NHL pregame moneyline reproduced');
  assert.strictEqual(pre.D.pm.get(0) || 0, 0, 'no ties in a hockey final');
  near(M.sumIf(pre.D.pt, t => t > 6.5), 0.5, 0.03, 'pregame total line near 50/50');
  assert.ok(pre.D.ot > 0.15 && pre.D.ot < 0.28, 'about one game in five goes to overtime');
  const late = { ...h, hs: 1, as: 2, period: 3, clock: 2 };
  const withEN = M.model(late, nhl), wl = M.price(late, withEN, { h: 'H', a: 'A' }).wH;
  assert.ok(wl > 0.05 && wl < 0.14, 'down one with 2:00 left wins about 1 in 11');
  const pp = M.model({ ...late, poss: 1, pp: 1.5 }, nhl);
  assert.ok(M.price(late, pp, { h: 'H', a: 'A' }).wH > wl * 1.5, 'a power play helps the trailing team a lot');
  const tied = M.model({ ...h, hs: 2, as: 2, period: 3, clock: 0 }, nhl);
  assert.ok(tied.tRem > 0 && tied.D.ot > 0.999, 'tied at the end of regulation is not final');
  const otGoal = M.model({ ...h, hs: 3, as: 2, period: 4, clock: 2 }, nhl);
  assert.strictEqual(otGoal.tRem, 0, 'an overtime goal ends it');
}

// Live feed parser: hockey power play from a penalty, football possession from the newest play
{
  const { LV } = require('../js/core/live.js');
  const hdr = (period, clock, hs, as) => ({ competitions: [{ status: { period, displayClock: clock, type: { state: 'in', name: 'STATUS_IN_PROGRESS' } },
    competitors: [{ homeAway: 'home', id: '12', score: String(hs), team: { abbreviation: 'NYI' } }, { homeAway: 'away', id: '17', score: String(as), team: { abbreviation: 'COL' } }] }] });
  const pen = { id: 'p', period: { number: 1 }, clock: { displayValue: '15:00' }, homeScore: 0, awayScore: 0, team: { id: '17' }, type: { text: 'High sticking', penaltyMinutes: '4' } };
  let r = LV.parse({ header: hdr(1, '3:30', 0, 0), plays: [pen] }, 'nhl');
  assert.strictEqual(r.poss, 1, 'home power play after an away double minor');
  assert.strictEqual(r.ytg, '2:30', '2:30 of the double minor left');
  const goal = { id: 'g', period: { number: 1 }, clock: { displayValue: '15:40' }, homeScore: 1, awayScore: 0, scoringPlay: true, team: { id: '12' }, type: { text: 'Goal' } };
  r = LV.parse({ header: hdr(1, '4:00', 1, 0), plays: [pen, goal] }, 'nhl');
  assert.strictEqual(r.ytg, '1:40', 'a goal in the first half of a double minor leaves 2:00 from the goal');
  const play = { id: 'f1', period: { number: 2 }, clock: { displayValue: '7:45' }, homeScore: 2, awayScore: 7, type: { text: 'Rush' },
    end: { down: 4, distance: 3, yardsToEndzone: 51, team: { id: '17' } } };
  r = LV.parse({ header: hdr(2, '7:45', 2, 7), drives: { previous: [{ plays: [play] }] } }, 'nfl');
  assert.deepStrictEqual([r.poss, r.ytg, r.dd, r.clock, r.hs, r.as], [-1, 51, '4, 3', '7:45', 2, 7], 'football state from the last play');
  const b = (c, h, a) => ({ id: c + h, period: { number: 3 }, clock: { displayValue: c }, homeScore: h, awayScore: a, scoringPlay: true });
  r = LV.parse({ header: hdr(3, '6:00', 91, 80), plays: [b('11:00', 78, 72), b('9:30', 80, 75), b('8:00', 85, 77), b('6:30', 91, 80)] }, 'nba', { runMin: 4 });
  assert.deepStrictEqual([r.run.h, r.run.a], [13, 8], 'points in the last 4 minutes');
}

console.log('All model tests passed');

// Max price: a line priced over the limit (80% by default) is never recommended, however big its edge
{
  const { recommend } = require('../js/core/model.js');
  const P = { sides: [{ label: 'Fav', listed: .85, ev: .1, edge: .06, power: 9 }, { label: 'Dog', listed: .6, ev: .05, edge: .04, power: 6 }] };
  let r = recommend(P, { thresh: .03, maxP: .8 });
  assert.strictEqual(r.best.label, 'Dog');
  assert.deepStrictEqual(r.capped.map(x => x.label), ['Fav']);
  r = recommend({ sides: [P.sides[0]] }, { thresh: .03, maxP: .8 });
  assert.strictEqual(r.best, null);
  r = recommend({ sides: [P.sides[0]] }, { thresh: .03, maxP: .9 });
  assert.strictEqual(r.best.label, 'Fav');
  console.log('Max price tests passed');
}
