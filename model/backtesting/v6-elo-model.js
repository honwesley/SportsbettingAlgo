#!/usr/bin/env node
// v6 Elo and fitted-margin backtest. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/v6-elo-model.js                  # NFL and college football
//   node model/backtesting/v6-elo-model.js --sport nfl
//   node test/v6-elo.test.js
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const F = require('../build/features.js');
const Elo = require('../ratings/elo.js');
const V5 = require('./v5-current-model.js');

const LAST_FULL_SEASON = 2025;
const LIVE_SEASON = 2026;
const RIDGE = 1e-6;
const MIN_PS = [0.60, 0.65, 0.70];
const CONFIG = {
  nfl: {
    label: 'NFL', ratingStart: 1999, tuneStart: 2002, tuneEnd: 2010,
    trainStart: 2002, testStart: 2011,
    grid: { K: [16, 20, 24], HFA: [40, 48, 56], regress: [0.25, 1 / 3, 0.40] },
    means: { nfl: 1500, fbs: 1500, fcs: 1200, other: 1000 }
  },
  cfb: {
    label: 'CFB', ratingStart: 2011, tuneStart: 2012, tuneEnd: 2014,
    trainStart: 2012, testStart: 2015,
    grid: { K: [20, 25, 30], HFA: [45, 55, 65], regress: [0.30, 0.40, 0.50] },
    means: { nfl: 1500, fbs: 1500, fcs: 1200, other: 1000 }
  }
};
const ASSUMPTIONS = [
  'Assumptions: Elo and fitted-margin features use only games completed before kickoff. Betting lines and prices are never model inputs.',
  'Moneylines use recorded odds; spreads cost -110; fee 0; flat 1-unit stakes; pushes return the stake. Totals are not modeled in v6.',
  'Elo hyperparameters are chosen only in the pre-test tuning window. Each season\'s margin and calibration fits use strictly earlier seasons.',
  'All bets use closing data. This is historical model evaluation, not live performance. CLV is not measurable from closing lines alone.'
];

function phi(z) {
  if (!Number.isFinite(z)) return NaN;
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * x);
  const erf = sign * (1 - (((((1.061405429 * t - 1.453152027) * t) +
    1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
  return 0.5 * (1 + erf);
}

function solveLinear(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => row.slice().concat(vector[i]));
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const scale = a[col][col];
    for (let k = col; k <= n; k++) a[col][k] /= scale;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const f = a[row][col];
      for (let k = col; k <= n; k++) a[row][k] -= f * a[col][k];
    }
  }
  return a.map(row => row[n]);
}

function ridgeOls(rows, penalty = RIDGE) {
  if (!rows.length) return null;
  const p = rows[0].x.length;
  const xtx = Array.from({ length: p }, () => Array(p).fill(0));
  const xty = Array(p).fill(0);
  for (const row of rows) {
    if (!Number.isFinite(row.y) || row.x.some(x => !Number.isFinite(x))) continue;
    for (let j = 0; j < p; j++) {
      xty[j] += row.x[j] * row.y;
      for (let k = 0; k < p; k++) xtx[j][k] += row.x[j] * row.x[k];
    }
  }
  for (let j = 1; j < p; j++) xtx[j][j] += penalty;
  return solveLinear(xtx, xty);
}

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

function fbsVsLower(row) {
  const h = String(row.home_level || '').toLowerCase() === 'fbs';
  const a = String(row.away_level || '').toLowerCase() === 'fbs';
  return h && !a ? 1 : a && !h ? -1 : 0;
}

function featureVector(row, sport) {
  const f = row.form || {};
  const hg = V5.num(f.home_g), ag = V5.num(f.away_g);
  const hlg = V5.num(f.home_last_g), alg = V5.num(f.away_last_g);
  const value = x => Number.isFinite(V5.num(x)) ? V5.num(x) : 0;
  const out = [
    1,
    row.elo_home_pre - row.elo_away_pre,
    row.neutral ? 0 : 1,
    value(f.home_margin), value(f.away_margin),
    value(f.home_last_margin), value(f.away_last_margin),
    Number.isFinite(hg) ? hg : 0, Number.isFinite(ag) ? ag : 0,
    Number.isFinite(hlg) ? hlg : 0, Number.isFinite(alg) ? alg : 0,
    !Number.isFinite(hg) || hg === 0 ? 1 : 0,
    !Number.isFinite(ag) || ag === 0 ? 1 : 0
  ];
  if (sport === 'cfb') out.push(fbsVsLower(row));
  return out;
}

function buildFeatureRows(rawGames, ratedGames, sport) {
  const forms = F.priorForm(rawGames);
  return ratedGames.map(game => {
    const row = Object.assign({}, game, { form: forms.get(game.game_id) || {} });
    row.features = featureVector(row, sport);
    return row;
  });
}

function eligibleGame(sport, game) {
  if (game.completed !== true || !Number.isFinite(V5.num(game.margin_home))) return false;
  if (sport === 'cfb' && game.home_level !== 'fbs' && game.away_level !== 'fbs') return false;
  return true;
}

function brier(rows, key = 'p') {
  if (!rows.length) return NaN;
  return rows.reduce((s, r) => s + (r[key] - r.y) ** 2, 0) / rows.length;
}

function logLoss(rows, key = 'p') {
  if (!rows.length) return NaN;
  return rows.reduce((s, r) => {
    const p = Math.min(1 - 1e-15, Math.max(1e-15, r[key]));
    return s - r.y * Math.log(p) - (1 - r.y) * Math.log(1 - p);
  }, 0) / rows.length;
}

function tuneElo(sport, games, config = CONFIG[sport]) {
  let best = null;
  for (const K of config.grid.K) for (const HFA of config.grid.HFA) for (const regress of config.grid.regress) {
    const result = Elo.rateGames(games, { K, HFA, regress, means: config.means });
    const rows = result.games.filter(g => {
      const season = V5.num(g.season);
      return season >= config.tuneStart && season <= config.tuneEnd && eligibleGame(sport, g) && V5.homeLabel(g) != null;
    }).map(g => ({ p: g.elo_p_home_pre, y: V5.homeLabel(g) }));
    const score = logLoss(rows);
    if (Number.isFinite(score) && (!best || score < best.logLoss - 1e-12)) {
      best = { K, HFA, regress, logLoss: score, n: rows.length };
    }
  }
  if (!best) throw new Error('No completed games in the Elo tuning window for ' + sport);
  return best;
}

function fitMarginModel(rows, sport, season, trainStart) {
  const train = rows.filter(r => {
    const s = V5.num(r.season);
    return s >= trainStart && s < season && eligibleGame(sport, r);
  });
  if (!train.length) return null;
  const beta = ridgeOls(train.map(r => ({ x: r.features, y: V5.num(r.margin_home) })));
  if (!beta) return null;
  let sse = 0;
  for (const r of train) {
    const e = V5.num(r.margin_home) - dot(beta, r.features);
    sse += e * e;
  }
  const df = Math.max(1, train.length - beta.length);
  const sd = Math.sqrt(sse / df);
  if (!Number.isFinite(sd) || sd <= 0) return null;
  const calibrationRows = [];
  for (const r of train) {
    const y = V5.homeLabel(r);
    if (y == null) continue;
    const rawP = phi(dot(beta, r.features) / sd);
    calibrationRows.push({ x: V5.logit(rawP), y });
  }
  const calibration = calibrationRows.length >= 2 ? V5.fitLogistic(calibrationRows) : { a: 0, b: 1, fallback: true };
  return { season, beta, sd, calibration, n: train.length, trainThrough: season - 1 };
}

function marketHomeProbability(game) {
  const h = V5.amP(game.ml_home), a = V5.amP(game.ml_away);
  return Number.isFinite(h) && Number.isFinite(a) && h + a > 0 ? h / (h + a) : NaN;
}

function walkForwardPredictions(rows, sport, opts = {}) {
  const config = opts.config || CONFIG[sport];
  const end = opts.endSeason == null ? LIVE_SEASON : opts.endSeason;
  const predictions = [], fits = {};
  for (let season = config.testStart; season <= end; season++) {
    const tests = rows.filter(r => V5.num(r.season) === season && eligibleGame(sport, r));
    if (!tests.length) continue;
    const fit = fitMarginModel(rows, sport, season, config.trainStart);
    fits[season] = fit;
    if (!fit) continue;
    for (const game of tests) {
      const mu = dot(fit.beta, game.features);
      const rawP = phi(mu / fit.sd);
      const p = V5.calibrate(rawP, fit.calibration);
      const market = marketHomeProbability(game);
      let v5p = NaN;
      if (Number.isFinite(V5.num(game.spread_home))) v5p = V5.scoreGame(sport, game).p;
      predictions.push(Object.assign({}, game, {
        mu, sd: fit.sd, raw_p: rawP, p, y: V5.homeLabel(game), market, v5_p: v5p,
        fit_season: season, fit_n: fit.n
      }));
    }
  }
  return { predictions, fits };
}

function coverProbability(mu, sd, spread, side) {
  const s = V5.num(spread);
  if (!Number.isFinite(mu) || !Number.isFinite(sd) || !Number.isFinite(s) || sd <= 0) return NaN;
  const whole = Math.abs(s - Math.round(s)) < 1e-9;
  const continuity = whole ? 0.5 : 0;
  return side === 'spH'
    ? phi((mu + s - continuity) / sd)
    : phi((-mu - s - continuity) / sd);
}

function expectedValue(probability, odds) {
  const pay = V5.payout(odds);
  return Number.isFinite(probability) && Number.isFinite(pay)
    ? probability * pay - (1 - probability) : NaN;
}

function edgeCandidates(game) {
  const candidates = [];
  const add = (side, modelP, odds) => {
    const price = V5.amP(odds);
    if (!Number.isFinite(modelP) || !Number.isFinite(price) || price > 0.70 + 1e-9) return;
    const edge = modelP - price;
    const ev = expectedValue(modelP, odds);
    if (edge < 0.03 - 1e-9 || !(ev > 0)) return;
    candidates.push({ side, model_p: modelP, price, edge, odds: V5.num(odds), ev });
  };
  add('mlH', game.p, game.ml_home);
  add('mlA', 1 - game.p, game.ml_away);
  add('spH', coverProbability(game.mu, game.sd, game.spread_home, 'spH'), -110);
  add('spA', coverProbability(game.mu, game.sd, game.spread_home, 'spA'), -110);
  candidates.sort((a, b) => b.edge - a.edge || b.ev - a.ev);
  return candidates;
}

function edgeFirstBet(game) {
  const pick = edgeCandidates(game)[0];
  if (!pick) return null;
  const result = V5.settle(pick.side, game);
  if (!result) return null;
  const isMl = pick.side === 'mlH' || pick.side === 'mlA';
  const marketP = isMl ? V5.marketProbability(game, pick.side) : NaN;
  const suspectMoneyline = isMl && V5.suspectPrice(pick.model_p, marketP);
  const suspectSpread = !isMl && Number.isFinite(V5.num(game.spread_home)) &&
    Math.abs(game.mu + V5.num(game.spread_home)) > 10 + 1e-12;
  return {
    game_id: game.game_id, season: game.season, kickoff_utc: game.kickoff_utc || '',
    policy: 'edge-first', side: pick.side, model_p: pick.model_p, price: pick.price,
    edge: pick.edge, odds: pick.odds, result, market_p: marketP,
    suspect_moneyline: suspectMoneyline, suspect_spread: suspectSpread
  };
}

function winFirstBet(game, minP) {
  const sides = [];
  const add = (side, modelP, odds) => {
    const cost = V5.amP(odds);
    if (!Number.isFinite(modelP) || !Number.isFinite(cost)) return;
    sides.push({ side, floor: modelP - 0.02, cost, odds: V5.num(odds), model_p: modelP });
  };
  add('mlH', game.p, game.ml_home);
  add('mlA', 1 - game.p, game.ml_away);
  const pick = V5.pickWinFirst(sides, minP);
  if (!pick) return null;
  const result = V5.settle(pick.side, game);
  if (!result) return null;
  const marketP = V5.marketProbability(game, pick.side);
  return {
    game_id: game.game_id, season: game.season, kickoff_utc: game.kickoff_utc || '',
    policy: 'win-first-' + Math.round(minP * 100), side: pick.side,
    model_p: pick.model_p, price: pick.cost, edge: pick.edge, odds: pick.odds,
    result, market_p: marketP,
    suspect_moneyline: V5.suspectPrice(pick.model_p, marketP), suspect_spread: false
  };
}

function calibrationBins(rows) {
  const bins = Array.from({ length: 10 }, (_, i) => ({ lo: i / 10, hi: (i + 1) / 10, n: 0, p: 0, y: 0 }));
  for (const row of rows) {
    let i = Math.floor(row.p * 10);
    i = Math.max(0, Math.min(9, i));
    bins[i].n++;
    bins[i].p += row.p;
    bins[i].y += row.y;
  }
  return bins.map(b => ({ lo: b.lo, hi: b.hi, n: b.n, avg: b.n ? b.p / b.n : NaN, actual: b.n ? b.y / b.n : NaN }));
}

function mae(rows, predicted) {
  return rows.length ? rows.reduce((s, r) => s + Math.abs(r.margin_home - predicted(r)), 0) / rows.length : NaN;
}

function signalTest(rows) {
  const pairs = rows.map(r => ({ x: r.mu + r.spread_home, y: r.margin_home + r.spread_home }))
    .filter(r => Number.isFinite(r.x) && Number.isFinite(r.y));
  const n = pairs.length;
  if (n < 3) return { n, slope: NaN, lo: NaN, hi: NaN, correlation: NaN };
  const mx = pairs.reduce((s, r) => s + r.x, 0) / n;
  const my = pairs.reduce((s, r) => s + r.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const r of pairs) {
    sxx += (r.x - mx) ** 2;
    syy += (r.y - my) ** 2;
    sxy += (r.x - mx) * (r.y - my);
  }
  if (sxx <= 0 || syy <= 0) return { n, slope: NaN, lo: NaN, hi: NaN, correlation: NaN };
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let sse = 0;
  for (const r of pairs) sse += (r.y - intercept - slope * r.x) ** 2;
  const se = Math.sqrt((sse / (n - 2)) / sxx);
  return { n, slope, lo: slope - 1.96 * se, hi: slope + 1.96 * se, correlation: sxy / Math.sqrt(sxx * syy) };
}

function cleanBet(b) {
  return !b.suspect_moneyline && !b.suspect_spread;
}

function groupStats(bets) {
  return V5.betStats(bets);
}

function buildReport(sport, predictions, ratingResult, chosen, fits) {
  const config = CONFIG[sport];
  const headline = predictions.filter(r => r.season <= LAST_FULL_SEASON);
  const current = predictions.filter(r => r.season === LIVE_SEASON);
  const decided = headline.filter(r => r.y === 0 || r.y === 1);
  const paired = decided.filter(r => Number.isFinite(r.market) && Number.isFinite(r.v5_p));
  const margins = headline.filter(r => Number.isFinite(r.margin_home) && Number.isFinite(r.spread_home));
  const allEdge = predictions.map(edgeFirstBet).filter(Boolean);
  const headlineEdge = allEdge.filter(b => b.season <= LAST_FULL_SEASON);
  const cleanEdge = headlineEdge.filter(cleanBet);
  const currentEdge = allEdge.filter(b => b.season === LIVE_SEASON && cleanBet(b));
  const suspectMoneyline = headlineEdge.filter(b => b.suspect_moneyline);
  const suspectSpread = headlineEdge.filter(b => b.suspect_spread);
  const bandNames = ['Price under 20%', 'Price 20-30%', 'Price 30-40%', 'Price 40-70%'];
  const winFirst = MIN_PS.map(minP => {
    const all = predictions.map(g => winFirstBet(g, minP)).filter(Boolean);
    const head = all.filter(b => b.season <= LAST_FULL_SEASON);
    const clean = head.filter(cleanBet);
    return {
      minP, policy: 'win-first-' + Math.round(minP * 100), bets: all,
      all: groupStats(clean), current: groupStats(all.filter(b => b.season === LIVE_SEASON && cleanBet(b))),
      suspect: groupStats(head.filter(b => b.suspect_moneyline)),
      buckets: ['positive edge', '0 to -2 pts', '-2 to -5 pts'].map(name => ({
        name, stats: groupStats(clean.filter(b => V5.edgeBucket(b.edge) === name))
      }))
    };
  });
  const seasons = [...new Set(headline.map(r => r.season))].sort((a, b) => a - b);
  const bySeason = seasons.map(season => {
    const rows = headline.filter(r => r.season === season);
    const pair = rows.filter(r => r.y != null && Number.isFinite(r.market));
    const ms = rows.filter(r => Number.isFinite(r.margin_home) && Number.isFinite(r.spread_home));
    const bets = cleanEdge.filter(b => b.season === season);
    return {
      season, games: rows.length,
      modelBrier: pair.length ? brier(pair) : NaN,
      marketBrier: pair.length ? brier(pair, 'market') : NaN,
      modelMae: mae(ms, r => r.mu), spreadMae: mae(ms, r => -r.spread_home),
      edgeN: bets.length, edgeRoi: V5.betStats(bets, { bootstrap: false }).roi
    };
  });
  const final = ratingResult.finalTable.slice().sort((a, b) => b.rating - a.rating);
  const edge = {
    all: groupStats(cleanEdge), moneyline: groupStats(cleanEdge.filter(b => b.side === 'mlH' || b.side === 'mlA')),
    spread: groupStats(cleanEdge.filter(b => b.side === 'spH' || b.side === 'spA')),
    total: groupStats([]), current: groupStats(currentEdge),
    suspectMoneyline: groupStats(suspectMoneyline), suspectSpread: groupStats(suspectSpread),
    priceBands: bandNames.map(name => ({ name, stats: groupStats(cleanEdge.filter(b => V5.edgePriceBand(b.price) === name)) }))
  };
  return {
    sport, label: config.label, chosen, fits, games: headline.length, currentGames: current.length,
    testStart: config.testStart, testEnd: LAST_FULL_SEASON, trainStart: config.trainStart,
    tuning: { start: config.tuneStart, end: config.tuneEnd },
    win: {
      n: paired.length, modelBrier: brier(paired), marketBrier: brier(paired, 'market'), v5Brier: brier(paired, 'v5_p'),
      modelLog: logLoss(paired), marketLog: logLoss(paired, 'market'), v5Log: logLoss(paired, 'v5_p')
    },
    margin: { n: margins.length, modelMae: mae(margins, r => r.mu), spreadMae: mae(margins, r => -r.spread_home), signal: signalTest(margins) },
    bins: calibrationBins(decided), edge, winFirst, bySeason,
    top: final.slice(0, 10), bottom: final.slice(-5).reverse(),
    bets: allEdge.concat(...winFirst.map(w => w.bets)).map(b => Object.assign({ sport }, b)),
    predictions: predictions.map(r => ({ game_id: r.game_id, season: r.season, mu: r.mu, sd: r.sd, p: r.p, market: r.market, y: r.y }))
  };
}

function pad(value, width) { const s = String(value); return s.length >= width ? s : ' '.repeat(width - s.length) + s; }
function padEnd(value, width) { const s = String(value); return s.length >= width ? s : s + ' '.repeat(width - s.length); }
function f3(x) { return Number.isFinite(x) ? x.toFixed(3) : 'n/a'; }
function f2(x) { return Number.isFinite(x) ? x.toFixed(2) : 'n/a'; }
function pct(x) { return Number.isFinite(x) ? (100 * x).toFixed(1) + '%' : 'n/a'; }
function signedPct(x) { return Number.isFinite(x) ? (x > 0 ? '+' : '') + (100 * x).toFixed(1) + '%' : 'n/a'; }
function units(x) { return Number.isFinite(x) ? (x > 0 ? '+' : '') + x.toFixed(3) : 'n/a'; }

function groupLine(label, s, note = '') {
  const range = Number.isFinite(s.roiLo) ? signedPct(s.roiLo) + ' to ' + signedPct(s.roiHi) : 'n/a';
  const notes = [];
  if (V5.isNotProven(s)) notes.push('not proven');
  if (note) notes.push(note);
  return '  ' + padEnd(label, 28) + ' n=' + pad(s.n, 5) + '  ' + padEnd(s.wins + '-' + s.losses + '-' + s.pushes, 13) +
    ' win ' + padEnd(pct(s.winRate), 7) + ' model ' + padEnd(pct(s.avgModel), 7) + ' price ' + padEnd(pct(s.avgPrice), 7) +
    ' units ' + padEnd(units(s.units), 9) + ' ROI ' + padEnd(signedPct(s.roi), 8) + ' (95% ' + range + ')' +
    ' drawdown ' + f2(s.drawdown) + (notes.length ? '  ' + notes.join('; ') : '');
}

function summaryLine(rep) {
  const e = rep.edge.all, sp = rep.edge.spread, sig = rep.margin.signal;
  const range = Number.isFinite(e.roiLo) ? signedPct(e.roiLo) + ' to ' + signedPct(e.roiHi) : 'n/a';
  const spreadRange = Number.isFinite(sp.roiLo) ? signedPct(sp.roiLo) + ' to ' + signedPct(sp.roiHi) : 'n/a';
  const noSignal = !(Number.isFinite(sig.lo) && sig.lo > 0);
  return 'SUMMARY ' + rep.sport + ' v6: Brier model ' + f3(rep.win.modelBrier) + ' vs market ' + f3(rep.win.marketBrier) +
    '; MAE model ' + f2(rep.margin.modelMae) + ' vs spread ' + f2(rep.margin.spreadMae) +
    '; signal slope ' + f3(sig.slope) + ' (' + f3(sig.lo) + ' to ' + f3(sig.hi) + ')' +
    (noSignal ? ' no proven information beyond line' : '') +
    '; edge-first ' + e.n + ' bets ROI ' + signedPct(e.roi) + ' (' + range + ')' + (V5.isNotProven(e) ? ' not proven' : '') +
    '; spread bets ' + sp.n + ' ROI ' + signedPct(sp.roi) + ' (' + spreadRange + ')' + (V5.isNotProven(sp) ? ' not proven' : '');
}

function textReport(rep) {
  const c = rep.chosen, sig = rep.margin.signal;
  const lines = [
    '=== ' + rep.label + ' v6 ' + rep.testStart + '-' + rep.testEnd + ': ' + rep.games + ' completed scoring games ===',
    ...ASSUMPTIONS,
    'Chosen Elo: K=' + c.K + ', HFA=' + c.HFA + ', regress=' + f3(c.regress) +
      ' (tuned ' + rep.tuning.start + '-' + rep.tuning.end + ', log loss ' + f3(c.logLoss) + ', n=' + c.n + ').',
    'Margin training starts ' + rep.trainStart + '; tests are walk-forward ' + rep.testStart + '-' + rep.testEnd + '; 2026 is listed separately.',
    '',
    'Win probability on same moneyline games (n=' + rep.win.n + '):',
    '  Brier: model ' + f3(rep.win.modelBrier) + ' vs market ' + f3(rep.win.marketBrier) + ' vs v5 ' + f3(rep.win.v5Brier),
    '  Log loss: model ' + f3(rep.win.modelLog) + ' vs market ' + f3(rep.win.marketLog) + ' vs v5 ' + f3(rep.win.v5Log),
    'Margin accuracy (n=' + rep.margin.n + '): model MAE ' + f2(rep.margin.modelMae) + ' vs closing spread MAE ' + f2(rep.margin.spreadMae),
    'Signal test: slope ' + f3(sig.slope) + ' (95% ' + f3(sig.lo) + ' to ' + f3(sig.hi) + '), correlation ' + f3(sig.correlation) +
      (Number.isFinite(sig.lo) && sig.lo > 0 ? '' : ' — no proven information beyond the line'),
    '',
    'Calibration:',
    '  bin          n    avg predicted   actual'
  ];
  for (const b of rep.bins) lines.push('  ' + padEnd(Math.round(b.lo * 100) + '-' + Math.round(b.hi * 100) + '%', 10) + pad(b.n, 7) + '   ' + padEnd(pct(b.avg), 14) + '  ' + pct(b.actual));
  lines.push('', 'Edge-first (edge >= 3 pts, EV > 0, price <= 70%; totals not modeled):');
  lines.push(groupLine('All', rep.edge.all));
  lines.push(groupLine('Moneyline', rep.edge.moneyline));
  lines.push(groupLine('Spread', rep.edge.spread));
  lines.push(groupLine('Total (not modeled)', rep.edge.total));
  for (const b of rep.edge.priceBands) lines.push(groupLine(b.name, b.stats));
  lines.push(groupLine('suspect moneyline price', rep.edge.suspectMoneyline));
  lines.push(groupLine('suspect spread >10 points', rep.edge.suspectSpread));
  lines.push(groupLine('2026 so far', rep.edge.current));
  for (const w of rep.winFirst) {
    lines.push('', 'Win-first ' + Math.round(w.minP * 100) + '%:');
    lines.push(groupLine('All', w.all));
    for (const b of w.buckets) {
      const negative = b.name !== 'positive edge';
      lines.push(groupLine(b.name, b.stats, V5.bucketNote(negative, b.stats.roi)));
    }
    lines.push(groupLine('suspect moneyline price', w.suspect));
    lines.push(groupLine('2026 so far', w.current));
  }
  lines.push('', 'By season:', '  season  games  Brier model/market  MAE model/spread  edge n      ROI');
  for (const s of rep.bySeason) lines.push('  ' + s.season + pad(s.games, 7) + '  ' + f3(s.modelBrier) + '/' + f3(s.marketBrier) + '         ' + f2(s.modelMae) + '/' + f2(s.spreadMae) + pad(s.edgeN, 9) + '   ' + signedPct(s.edgeRoi));
  lines.push('', 'Top 10 current Elo:');
  for (const r of rep.top) lines.push('  ' + padEnd(r.team, 32) + padEnd(r.level, 8) + f2(r.rating));
  lines.push('Bottom 5 current Elo:');
  for (const r of rep.bottom) lines.push('  ' + padEnd(r.team, 32) + padEnd(r.level, 8) + f2(r.rating));
  lines.push('', 'CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (tools/live-odds.js) going forward.');
  return lines.join('\n');
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function numberCell(v) {
  return Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '';
}

function betsCsv(bets) {
  const rows = bets.slice().sort((a, b) => a.season - b.season || String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  return 'game_id,season,policy,side,model_p,price,edge,odds,result\n' + rows.map(b => [
    csvCell(b.game_id), b.season, b.policy, b.side, numberCell(b.model_p), numberCell(b.price), numberCell(b.edge), numberCell(b.odds), b.result
  ].join(',')).join('\n') + '\n';
}

function ratingsCsv(ratingResults) {
  const rows = [];
  for (const item of ratingResults) for (const r of item.result.seasonTables) rows.push(Object.assign({ sport: item.sport }, r));
  rows.sort((a, b) => a.sport.localeCompare(b.sport) || a.season - b.season || b.rating - a.rating);
  return 'sport,season,team,level,rating,games\n' + rows.map(r => [r.sport, r.season, csvCell(r.team), r.level, numberCell(r.rating), r.games].join(',')).join('\n') + '\n';
}

function markdown(reports, summaries) {
  const lines = ['# v6 Elo model backtest', '', 'The model uses only prior game results. Market lines are benchmarks and bet prices, never model inputs.', ''];
  for (const report of reports) lines.push('```text', textReport(report), '```', '');
  lines.push('## Summary', '', ...summaries, '');
  return lines.join('\n');
}

function writeOutputs(reports, ratingResults, summaries) {
  const resultDir = path.join(__dirname, 'results');
  const backtestDir = path.join(C.DATA, 'backtests');
  fs.mkdirSync(resultDir, { recursive: true });
  fs.mkdirSync(backtestDir, { recursive: true });
  fs.writeFileSync(path.join(resultDir, 'v6-elo-model.md'), markdown(reports, summaries));
  const replacer = (key, value) => typeof value === 'number' && !Number.isFinite(value) ? null : value;
  fs.writeFileSync(path.join(resultDir, 'v6-elo-model.json'), JSON.stringify({
    generated_at: new Date().toISOString(), assumptions: ASSUMPTIONS, summaries, sports: reports
  }, replacer, 2) + '\n');
  fs.writeFileSync(path.join(backtestDir, 'v6-elo-model-bets.csv'), betsCsv(reports.flatMap(r => r.bets)));
  fs.writeFileSync(path.join(backtestDir, 'v6-elo-ratings.csv'), ratingsCsv(ratingResults));
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let sport = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--sport') sport = args[++i];
    else if (args[i].startsWith('--sport=')) sport = args[i].slice(8);
    else throw new Error('Unknown argument: ' + args[i]);
  }
  if (sport != null && !CONFIG[sport]) throw new Error('Unknown sport: ' + sport + '. Use nfl or cfb.');
  return sport ? [sport] : ['nfl', 'cfb'];
}

function loadGames(sport) {
  const file = path.join(C.DATA, 'clean', sport, 'games.csv');
  return fs.existsSync(file) ? C.readGames(file) : null;
}

function runSport(sport, rawGames) {
  const config = CONFIG[sport];
  const ratingGames = rawGames.filter(g => g.completed === true && V5.num(g.season) >= config.ratingStart);
  const chosen = tuneElo(sport, ratingGames, config);
  const ratingResult = Elo.rateGames(ratingGames, {
    K: chosen.K, HFA: chosen.HFA, regress: chosen.regress, means: config.means
  });
  const rows = buildFeatureRows(ratingGames, ratingResult.games, sport);
  const walked = walkForwardPredictions(rows, sport, { config, endSeason: LIVE_SEASON });
  return { report: buildReport(sport, walked.predictions, ratingResult, chosen, walked.fits), ratingResult };
}

function main() {
  const reports = [], ratingResults = [];
  for (const sport of parseArgs(process.argv)) {
    const games = loadGames(sport);
    if (!games) {
      console.log('No data/clean/' + sport + '/games.csv yet: run node model/build/' + sport + '.js');
      continue;
    }
    const built = runSport(sport, games);
    reports.push(built.report);
    ratingResults.push({ sport, result: built.ratingResult });
    console.log(textReport(built.report));
  }
  const summaries = reports.map(summaryLine);
  if (summaries.length) console.log(summaries.join('\n'));
  if (reports.length) writeOutputs(reports, ratingResults, summaries);
}

module.exports = {
  CONFIG, ASSUMPTIONS, phi, solveLinear, ridgeOls, dot, fbsVsLower,
  featureVector, buildFeatureRows, eligibleGame, brier, logLoss, tuneElo,
  fitMarginModel, marketHomeProbability, walkForwardPredictions,
  coverProbability, expectedValue, edgeCandidates, edgeFirstBet, winFirstBet,
  calibrationBins, mae, signalTest, buildReport, summaryLine, textReport,
  betsCsv, ratingsCsv, parseArgs, runSport
};

if (require.main === module) main();
