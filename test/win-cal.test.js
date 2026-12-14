// NBA live win % calibration (D-021): calW shrinks toward 50% by period; only NBA, only when on.
const assert = require('assert'), path = require('path');
const M = require(path.join(__dirname, '..', 'js', 'core', 'model.js'));
const { calW, WIN_CAL, SPORTS, model, baseModel, price } = M;
// the maths
assert.strictEqual(calW({}, 0.9), 0.9, 'no calibration when r.cal is unset');
assert.strictEqual(calW({ cal: 0.5 }, 0.5), 0.5, '50% stays 50%');
const z = calW({ cal: 0.5 }, 0.9); assert(Math.abs(z - 1 / (1 + Math.exp(-0.5 * Math.log(9)))) < 1e-12, 'sigmoid(b*logit p)');
assert(calW({ cal: 0.53 }, 0.98) < 0.9 && calW({ cal: 0.53 }, 0.02) > 0.1, 'pulls both ends in');
assert.deepStrictEqual(WIN_CAL.NBA.length, 5, 'Q1..Q4 + OT');
// in the model: NBA Q4, home up 10 with 3:00 left
const base = { hs: 100, as: 90, period: 4, clock: 3, poss: 0, ytg: 75, pp: 2, runH: 0, runA: 0, runMin: 0, preSp: -3, preTot: 228,
  preMLh: 0.6, preMLa: 0.43, mlH: NaN, mlA: NaN, spLine: NaN, spH: NaN, spA: NaN, totLine: NaN, ov: NaN, un: NaN,
  mom: 0.4, thresh: 0.03, fee: 0.02, maxP: 0.7, bank: 1000, kelly: 0.25, sdM: SPORTS.nba.sdM, sdT: SPORTS.nba.sdT, blow: true };
const names = { h: 'H', a: 'A' };
const on = model(base, SPORTS.nba), off = model({ ...base, cal: false }, SPORTS.nba);
assert.strictEqual(on.cal, WIN_CAL.NBA[3], 'Q4 slope attached');
assert.strictEqual(off.cal, undefined, 'I.cal=false turns it off');
const pOn = price(base, on, names).wH, pOff = price(base, off, names).wH;
assert(pOff > 0.5 && pOn > 0.5 && pOn < pOff, `calibrated win % is pulled toward 50% (${pOn} < ${pOff})`);
assert(Math.abs(pOn - calW({ cal: WIN_CAL.NBA[3] }, pOff)) < 1e-12, 'price() applies exactly calW');
// OT uses the last slope; other sports untouched
assert.strictEqual(model({ ...base, period: 5 }, SPORTS.nba).cal, WIN_CAL.NBA[4]);
assert.strictEqual(model({ ...base, sdM: SPORTS.cbb.sdM, sdT: SPORTS.cbb.sdT }, SPORTS.cbb).cal, undefined, 'CBB not calibrated (not fitted yet)');
assert.strictEqual(model({ ...base, period: 0, hs: 0, as: 0, clock: 0 }, SPORTS.nba).cal, undefined, 'pregame stays on the market line');
console.log('win-cal: all checks passed');
