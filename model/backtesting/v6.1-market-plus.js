#!/usr/bin/env node
// v6.1 market-plus backtest. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/features/nfl.js
//   node model/features/cfb.js
//   node test/v6.1-features.test.js
//   node model/backtesting/v6.1-market-plus.js
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const V5 = require('./v5-current-model.js');
const V6 = require('./v6-elo-model.js');
const NflFeatures = require('../features/nfl.js');
const CfbFeatures = require('../features/cfb.js');

const LIVE_SEASON = 2026;
const LAST_FULL_SEASON = 2025;
const CLIP = 7;
const LAMBDAS = [0.01, 0.1, 1, 10, 100, 1000];
const MIN_PS = [0.60, 0.65, 0.70];
const CONFIG = {
  nfl: { label: 'NFL', trainStart: 2011, tuneStart: 2012, tuneEnd: 2015, testStart: 2016, featureModule: NflFeatures },
  cfb: { label: 'CFB', trainStart: 2013, tuneStart: 2013, tuneEnd: 2015, testStart: 2016, featureModule: CfbFeatures }
};
const ASSUMPTIONS = [
  'Assumptions: the closing spread and total are baselines only. They never enter the feature vector. Every feature is known before kickoff or computed from strictly earlier games.',
  'These are closing lines. Beating the close in a backtest is the hardest test there is, and most features will not pass it.',
  'Spreads and totals cost -110; moneylines use recorded odds; fee 0; flat 1-unit stakes; pushes return the stake. Corrections are clipped to +/-7 points.',
  'NFL weather is marked near-pregame because recorded game weather can differ slightly from the forecast available before kickoff.',
  'A slope interval containing zero means no proven information beyond the line. ROI intervals containing zero are labeled not proven. Nothing here is live performance.'
];

function clip(value, limit = CLIP) {
  return Math.max(-limit, Math.min(limit, value));
}

function mean(values) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function fitRidge(rows, columns, target, lambda) {
  if (!rows.length || !columns.length) return null;
  const means = columns.map(column => mean(rows.map(r => r.features[column])));
  const scales = columns.map((column, i) => {
    const variance = mean(rows.map(r => (r.features[column] - means[i]) ** 2));
    return Math.sqrt(variance) || 1;
  });
  const p = columns.length;
  const xtx = Array.from({ length: p }, () => Array(p).fill(0));
  const xty = Array(p).fill(0);
  for (const row of rows) {
    const x = columns.map((column, i) => (row.features[column] - means[i]) / scales[i]);
    const y = target(row);
    if (!Number.isFinite(y)) continue;
    for (let j = 0; j < p; j++) {
      xty[j] += x[j] * y;
      for (let k = 0; k < p; k++) xtx[j][k] += x[j] * x[k];
    }
  }
  for (let j = 0; j < p; j++) xtx[j][j] += lambda;
  const beta = V6.solveLinear(xtx, xty);
  return beta ? { columns: columns.slice(), means, scales, beta, lambda } : null;
}

function predictRidge(model, features) {
  if (!model) return NaN;
  return model.beta.reduce((sum, beta, i) => sum + beta * (features[model.columns[i]] - model.means[i]) / model.scales[i], 0);
}

function eligible(sport, row) {
  if (!row || row.completed !== true || !Number.isFinite(V5.num(row.margin_home))) return false;
  return sport !== 'cfb' || row.home_level === 'fbs' || row.away_level === 'fbs';
}

function joinFeatures(games, featureRows, sport) {
  const map = new Map(featureRows.map(row => [row.game_id, row]));
  const columns = CONFIG[sport].featureModule.FEATURE_COLUMNS;
  return games.filter(game => eligible(sport, game) && map.has(game.game_id)).map(game => {
    const source = map.get(game.game_id), features = {};
    for (const column of columns) features[column] = Number.isFinite(V5.num(source[column])) ? V5.num(source[column]) : 0;
    return Object.assign({}, game, { features, feature_meta: source });
  });
}

function targetSpread(row) { return V5.num(row.margin_home) + V5.num(row.spread_home); }
function targetTotal(row) { return V5.num(row.total_points) - V5.num(row.total_line); }

function trainingRows(rows, season, start, market) {
  return rows.filter(r => r.season >= start && r.season < season && Number.isFinite(market === 'spread' ? targetSpread(r) : targetTotal(r)));
}

function residualSd(rows, model, target) {
  if (!rows.length || !model) return NaN;
  let sse = 0;
  for (const row of rows) {
    const error = target(row) - clip(predictRidge(model, row.features));
    sse += error * error;
  }
  return Math.sqrt(sse / Math.max(1, rows.length - model.beta.length));
}

function fitSeason(rows, columns, season, config, lambda) {
  const spreadRows = trainingRows(rows, season, config.trainStart, 'spread');
  const totalRows = trainingRows(rows, season, config.trainStart, 'total');
  const spread = fitRidge(spreadRows, columns, targetSpread, lambda);
  const total = fitRidge(totalRows, columns, targetTotal, lambda);
  if (!spread) return null;
  const sd = residualSd(spreadRows, spread, targetSpread);
  const sdTotal = total ? residualSd(totalRows, total, targetTotal) : NaN;
  if (!Number.isFinite(sd) || sd <= 0) return null;
  const calibrationRows = [];
  for (const row of spreadRows) {
    const y = V5.homeLabel(row);
    if (y == null) continue;
    const correction = clip(predictRidge(spread, row.features));
    const mu = -V5.num(row.spread_home) + correction;
    calibrationRows.push({ x: V5.logit(V6.phi(mu / sd)), y });
  }
  const calibration = calibrationRows.length >= 2 ? V5.fitLogistic(calibrationRows) : { a: 0, b: 1, fallback: true };
  return { season, spread, total, sd, sdTotal, calibration, nSpread: spreadRows.length, nTotal: totalRows.length };
}

function tuningError(rows, columns, config, lambda) {
  let sum = 0, n = 0;
  for (let season = config.tuneStart; season <= config.tuneEnd; season++) {
    const spreadTrain = trainingRows(rows, season, config.trainStart, 'spread');
    const totalTrain = trainingRows(rows, season, config.trainStart, 'total');
    const spread = fitRidge(spreadTrain, columns, targetSpread, lambda);
    const total = fitRidge(totalTrain, columns, targetTotal, lambda);
    for (const row of rows.filter(r => r.season === season)) {
      if (spread && Number.isFinite(targetSpread(row))) { const e = targetSpread(row) - clip(predictRidge(spread, row.features)); sum += e * e; n++; }
      if (total && Number.isFinite(targetTotal(row))) { const e = targetTotal(row) - clip(predictRidge(total, row.features)); sum += e * e; n++; }
    }
  }
  return n ? { mse: sum / n, n } : { mse: Infinity, n: 0 };
}

function tuneLambda(rows, columns, config, candidates = LAMBDAS) {
  let best = null;
  for (const lambda of candidates) {
    const score = tuningError(rows, columns, config, lambda);
    if (!best || score.mse < best.mse - 1e-12) best = { lambda, mse: score.mse, n: score.n };
  }
  return best;
}

function marketHome(game) {
  return V6.marketHomeProbability(game);
}

function totalProbability(correction, sd, line, side) {
  if (!Number.isFinite(correction) || !Number.isFinite(sd) || sd <= 0 || !Number.isFinite(V5.num(line))) return NaN;
  const whole = Math.abs(V5.num(line) - Math.round(V5.num(line))) < 1e-9;
  const continuity = whole ? 0.5 : 0;
  return side === 'ov' ? V6.phi((correction - continuity) / sd) : V6.phi((-correction - continuity) / sd);
}

function walkForward(rows, sport, columns, opts = {}) {
  const config = opts.config || CONFIG[sport];
  const chosen = opts.lambda == null ? tuneLambda(rows, columns, config) : { lambda: opts.lambda, mse: NaN, n: 0 };
  const predictions = [], fits = {};
  let spreadClipped = 0, totalClipped = 0;
  for (let season = config.testStart; season <= (opts.endSeason || LIVE_SEASON); season++) {
    const tests = rows.filter(r => r.season === season && Number.isFinite(V5.num(r.spread_home)));
    if (!tests.length) continue;
    const fit = fitSeason(rows, columns, season, config, chosen.lambda);
    fits[season] = fit;
    if (!fit) continue;
    for (const game of tests) {
      const rawC = predictRidge(fit.spread, game.features), c = clip(rawC);
      if (Math.abs(rawC) > CLIP) spreadClipped++;
      const rawT = fit.total && Number.isFinite(V5.num(game.total_line)) ? predictRidge(fit.total, game.features) : NaN;
      const t = Number.isFinite(rawT) ? clip(rawT) : NaN;
      if (Number.isFinite(rawT) && Math.abs(rawT) > CLIP) totalClipped++;
      const mu = -V5.num(game.spread_home) + c;
      const predictedTotal = Number.isFinite(t) ? V5.num(game.total_line) + t : NaN;
      const rawP = V6.phi(mu / fit.sd), p = V5.calibrate(rawP, fit.calibration);
      predictions.push(Object.assign({}, game, {
        group: opts.group || 'all', correction: c, raw_correction: rawC,
        total_correction: t, raw_total_correction: rawT,
        mu, predicted_total: predictedTotal, sd: fit.sd, sd_total: fit.sdTotal,
        raw_p: rawP, p, y: V5.homeLabel(game), market: marketHome(game)
      }));
    }
  }
  return { predictions, fits, chosen, clipping: { spread: spreadClipped, total: totalClipped } };
}

function edgeCandidates(game) {
  const candidates = [];
  const add = (side, probability, odds) => {
    const price = V5.amP(odds);
    if (!Number.isFinite(probability) || !Number.isFinite(price) || price > 0.70 + 1e-9) return;
    const edge = probability - price, ev = V6.expectedValue(probability, odds);
    if (edge >= 0.03 - 1e-9 && ev > 0) candidates.push({ side, model_p: probability, price, edge, odds: V5.num(odds), ev });
  };
  add('mlH', game.p, game.ml_home);
  add('mlA', 1 - game.p, game.ml_away);
  add('spH', V6.coverProbability(game.mu, game.sd, game.spread_home, 'spH'), -110);
  add('spA', V6.coverProbability(game.mu, game.sd, game.spread_home, 'spA'), -110);
  add('ov', totalProbability(game.total_correction, game.sd_total, game.total_line, 'ov'), -110);
  add('un', totalProbability(game.total_correction, game.sd_total, game.total_line, 'un'), -110);
  candidates.sort((a, b) => b.edge - a.edge || b.ev - a.ev);
  return candidates;
}

function edgeFirstBet(game) {
  const pick = edgeCandidates(game)[0];
  if (!pick) return null;
  const result = V5.settle(pick.side, game);
  if (!result) return null;
  const moneyline = pick.side === 'mlH' || pick.side === 'mlA';
  const spread = pick.side === 'spH' || pick.side === 'spA';
  const marketP = moneyline ? V5.marketProbability(game, pick.side) : NaN;
  return {
    game_id: game.game_id, season: game.season, kickoff_utc: game.kickoff_utc || '', group: game.group,
    policy: 'edge-first', side: pick.side, model_p: pick.model_p, price: pick.price,
    edge: pick.edge, odds: pick.odds, result, market_p: marketP,
    suspect_moneyline: moneyline && V5.suspectPrice(pick.model_p, marketP),
    suspect_spread: spread && Math.abs(game.correction) > 10
  };
}

function cleanBet(bet) { return !bet.suspect_moneyline && !bet.suspect_spread; }

function signal(rows, prediction, target) {
  return V6.signalTest(rows.map(row => ({
    mu: prediction(row), spread_home: 0, margin_home: target(row)
  })).filter(row => Number.isFinite(row.mu) && Number.isFinite(row.margin_home)));
}

function roiStats(bets) { return V5.betStats(bets); }

function ablationRow(name, walked) {
  const head = walked.predictions.filter(r => r.season <= LAST_FULL_SEASON);
  const bets = head.map(edgeFirstBet).filter(Boolean).filter(cleanBet);
  const spreadBets = bets.filter(b => b.side === 'spH' || b.side === 'spA');
  const totalBets = bets.filter(b => b.side === 'ov' || b.side === 'un');
  return {
    name, lambda: walked.chosen.lambda, n: head.length,
    spreadSignal: signal(head, r => r.correction, targetSpread),
    totalSignal: signal(head, r => r.total_correction, targetTotal),
    spreadStats: roiStats(spreadBets), totalStats: roiStats(totalBets)
  };
}

function metricRows(rows, v5Map, v6Map) {
  return rows.map(row => Object.assign({}, row, {
    v5_p: v5Map.get(row.game_id), v6_p: v6Map.get(row.game_id)
  })).filter(row => row.y != null && Number.isFinite(row.market) && Number.isFinite(row.v5_p) && Number.isFinite(row.v6_p));
}

function brier(rows, key) { return rows.length ? rows.reduce((s, r) => s + (r[key] - r.y) ** 2, 0) / rows.length : NaN; }
function logLoss(rows, key) {
  return rows.length ? rows.reduce((s, r) => { const p = Math.max(1e-15, Math.min(1 - 1e-15, r[key])); return s - r.y * Math.log(p) - (1 - r.y) * Math.log(1 - p); }, 0) / rows.length : NaN;
}
function mae(rows, actual, predicted) { return rows.length ? rows.reduce((s, r) => s + Math.abs(actual(r) - predicted(r)), 0) / rows.length : NaN; }

function coverage(rows, sport) {
  const groups = Object.keys(CONFIG[sport].featureModule.GROUPS);
  const result = {};
  for (const group of groups) {
    const key = 'available_' + group;
    result[group] = rows.length ? rows.reduce((s, r) => s + (V5.num(r.feature_meta[key]) ? 1 : 0), 0) / rows.length : NaN;
  }
  const matches = rows.reduce((s, r) => s + (V5.num(r.feature_meta.injury_matches) || 0), 0);
  const candidates = rows.reduce((s, r) => s + (V5.num(r.feature_meta.injury_candidates) || 0), 0);
  return { groups: result, injuryMatches: matches, injuryCandidates: candidates, injuryRate: candidates ? matches / candidates : NaN };
}

function buildReport(sport, rows, allWalk, ablations, v5Map, v6Map) {
  const config = CONFIG[sport];
  const head = allWalk.predictions.filter(r => r.season <= LAST_FULL_SEASON);
  const current = allWalk.predictions.filter(r => r.season === LIVE_SEASON);
  const metrics = metricRows(head, v5Map, v6Map);
  const allBets = allWalk.predictions.map(edgeFirstBet).filter(Boolean);
  const headlineBets = allBets.filter(b => b.season <= LAST_FULL_SEASON);
  const clean = headlineBets.filter(cleanBet);
  const winFirst = MIN_PS.map(minP => {
    const bets = allWalk.predictions.map(game => {
      const bet = V6.winFirstBet(game, minP);
      return bet ? Object.assign(bet, { group: 'all' }) : null;
    }).filter(Boolean);
    const headline = bets.filter(b => b.season <= LAST_FULL_SEASON);
    const usable = headline.filter(cleanBet);
    return {
      minP, bets, all: roiStats(usable), current: roiStats(bets.filter(b => b.season === LIVE_SEASON && cleanBet(b))),
      suspect: roiStats(headline.filter(b => b.suspect_moneyline)),
      buckets: ['positive edge', '0 to -2 pts', '-2 to -5 pts'].map(name => ({ name, stats: roiStats(usable.filter(b => V5.edgeBucket(b.edge) === name)) }))
    };
  });
  const edge = {
    all: roiStats(clean), moneyline: roiStats(clean.filter(b => b.side === 'mlH' || b.side === 'mlA')),
    spread: roiStats(clean.filter(b => b.side === 'spH' || b.side === 'spA')),
    total: roiStats(clean.filter(b => b.side === 'ov' || b.side === 'un')),
    current: roiStats(allBets.filter(b => b.season === LIVE_SEASON && cleanBet(b))),
    suspectMoneyline: roiStats(headlineBets.filter(b => b.suspect_moneyline)),
    suspectSpread: roiStats(headlineBets.filter(b => b.suspect_spread)),
    priceBands: ['Price under 20%', 'Price 20-30%', 'Price 30-40%', 'Price 40-70%'].map(name => ({ name, stats: roiStats(clean.filter(b => V5.edgePriceBand(b.price) === name)) }))
  };
  const spreadRows = head.filter(r => Number.isFinite(targetSpread(r)));
  const totalRows = head.filter(r => Number.isFinite(targetTotal(r)) && Number.isFinite(r.predicted_total));
  const seasons = [...new Set(head.map(r => r.season))].sort((a, b) => a - b);
  const bySeason = seasons.map(season => {
    const block = head.filter(r => r.season === season), paired = metricRows(block, v5Map, v6Map);
    const bets = clean.filter(b => b.season === season);
    return {
      season, games: block.length, modelBrier: brier(paired, 'p'), marketBrier: brier(paired, 'market'),
      modelMae: mae(block, r => r.margin_home, r => r.mu), spreadMae: mae(block, r => r.margin_home, r => -r.spread_home),
      edgeN: bets.length, edgeRoi: V5.betStats(bets, { bootstrap: false }).roi,
      spreadSignal: signal(block, r => r.correction, targetSpread)
    };
  });
  const bins = V6.calibrationBins(head.filter(r => r.y != null));
  const coverageInfo = coverage(rows.filter(r => r.season >= config.testStart && r.season <= LAST_FULL_SEASON), sport);
  const best = ablations.filter(a => a.name !== 'all' && Number.isFinite(a.spreadSignal.slope)).sort((a, b) => b.spreadSignal.slope - a.spreadSignal.slope)[0] || ablations[0];
  return {
    sport, label: config.label, config, games: head.length, currentGames: current.length,
    lambda: allWalk.chosen, clipping: allWalk.clipping, coverage: coverageInfo,
    win: {
      n: metrics.length, modelBrier: brier(metrics, 'p'), marketBrier: brier(metrics, 'market'), v5Brier: brier(metrics, 'v5_p'), v6Brier: brier(metrics, 'v6_p'),
      modelLog: logLoss(metrics, 'p'), marketLog: logLoss(metrics, 'market'), v5Log: logLoss(metrics, 'v5_p'), v6Log: logLoss(metrics, 'v6_p')
    },
    margin: { n: spreadRows.length, modelMae: mae(spreadRows, r => r.margin_home, r => r.mu), spreadMae: mae(spreadRows, r => r.margin_home, r => -r.spread_home), signal: signal(spreadRows, r => r.correction, targetSpread) },
    total: { n: totalRows.length, modelMae: mae(totalRows, r => r.total_points, r => r.predicted_total), lineMae: mae(totalRows, r => r.total_points, r => r.total_line), signal: signal(totalRows, r => r.total_correction, targetTotal) },
    ablations, best, bins, edge, winFirst, bySeason,
    bets: allBets.concat(...winFirst.map(w => w.bets)),
    predictions: allWalk.predictions.map(r => ({ game_id: r.game_id, season: r.season, correction: r.correction, total_correction: r.total_correction, mu: r.mu, p: r.p }))
  };
}

function f3(x) { return Number.isFinite(x) ? x.toFixed(3) : 'n/a'; }
function f2(x) { return Number.isFinite(x) ? x.toFixed(2) : 'n/a'; }
function pct(x) { return Number.isFinite(x) ? (100 * x).toFixed(1) + '%' : 'n/a'; }
function spct(x) { return Number.isFinite(x) ? (x > 0 ? '+' : '') + (100 * x).toFixed(1) + '%' : 'n/a'; }
function pad(x, n) { x = String(x); return x.length >= n ? x : ' '.repeat(n - x.length) + x; }
function padEnd(x, n) { x = String(x); return x.length >= n ? x : x + ' '.repeat(n - x.length); }
function signalLabel(s) { return Number.isFinite(s.lo) && s.lo > 0 ? 'adds information to the line' : 'no proven information beyond the line'; }

function groupLine(label, s, note = '') {
  const range = Number.isFinite(s.roiLo) ? spct(s.roiLo) + ' to ' + spct(s.roiHi) : 'n/a';
  const notes = [];
  if (V5.isNotProven(s)) notes.push('not proven');
  if (note) notes.push(note);
  return '  ' + padEnd(label, 28) + ' n=' + pad(s.n, 5) + ' ' + padEnd(s.wins + '-' + s.losses + '-' + s.pushes, 12) +
    ' win ' + padEnd(pct(s.winRate), 7) + ' model ' + padEnd(pct(s.avgModel), 7) + ' price ' + padEnd(pct(s.avgPrice), 7) +
    ' units ' + padEnd((s.units > 0 ? '+' : '') + f3(s.units), 9) + ' ROI ' + padEnd(spct(s.roi), 8) +
    ' (95% ' + range + ') drawdown ' + f2(s.drawdown) + (notes.length ? '  ' + notes.join('; ') : '');
}

function signalText(s) { return f3(s.slope) + ' (' + f3(s.lo) + ' to ' + f3(s.hi) + ')'; }

function summaryLine(rep) {
  const e = rep.edge.all, spread = rep.margin.signal, total = rep.total.signal, best = rep.best.spreadSignal;
  const range = Number.isFinite(e.roiLo) ? spct(e.roiLo) + ' to ' + spct(e.roiHi) : 'n/a';
  const allNoSignal = rep.ablations.every(row =>
    !(Number.isFinite(row.spreadSignal.lo) && row.spreadSignal.lo > 0) &&
    !(Number.isFinite(row.totalSignal.lo) && row.totalSignal.lo > 0));
  return 'SUMMARY ' + rep.sport + ' v6.1: spread slope ' + signalText(spread) + ' ' + signalLabel(spread) +
    '; total slope ' + signalText(total) + ' ' + signalLabel(total) +
    '; best group ' + rep.best.name + ' slope ' + signalText(best) +
    '; edge-first ' + e.n + ' bets ROI ' + spct(e.roi) + ' (' + range + ')' + (V5.isNotProven(e) ? ' not proven' : '') +
    '; Brier model ' + f3(rep.win.modelBrier) + ' vs market ' + f3(rep.win.marketBrier) +
    (allNoSignal ? '; closing line already prices these features; test earlier prices next' : '');
}

function textReport(rep) {
  const lines = [
    '=== ' + rep.label + ' v6.1 ' + rep.config.testStart + '-' + LAST_FULL_SEASON + ': ' + rep.games + ' games ===',
    ...ASSUMPTIONS,
    'Windows: train from ' + rep.config.trainStart + ', tune ' + rep.config.tuneStart + '-' + rep.config.tuneEnd + ', walk-forward test ' + rep.config.testStart + '-' + LAST_FULL_SEASON + ', 2026 separate.',
    'Chosen ridge (all features): ' + rep.lambda.lambda + ' (tuning MSE ' + f3(rep.lambda.mse) + ', n=' + rep.lambda.n + ').',
    'Clipping: spread ' + rep.clipping.spread + ', total ' + rep.clipping.total + ' predictions clipped at +/-' + CLIP + '.',
    'Feature coverage:'
  ];
  for (const [group, value] of Object.entries(rep.coverage.groups)) lines.push('  ' + padEnd(group, 14) + pct(value) + (rep.sport === 'nfl' && group === 'context' ? '  near-pregame weather' : ''));
  if (rep.sport === 'nfl') lines.push('  injury-snap matches ' + rep.coverage.injuryMatches + '/' + rep.coverage.injuryCandidates + ' (' + pct(rep.coverage.injuryRate) + ')');
  lines.push('', 'Win probability on same games (n=' + rep.win.n + '):');
  lines.push('  Brier: v6.1 ' + f3(rep.win.modelBrier) + ' vs market ' + f3(rep.win.marketBrier) + ' vs v5 ' + f3(rep.win.v5Brier) + ' vs v6 ' + f3(rep.win.v6Brier));
  lines.push('  Log loss: v6.1 ' + f3(rep.win.modelLog) + ' vs market ' + f3(rep.win.marketLog) + ' vs v5 ' + f3(rep.win.v5Log) + ' vs v6 ' + f3(rep.win.v6Log));
  lines.push('Margin MAE: model ' + f2(rep.margin.modelMae) + ' vs closing spread ' + f2(rep.margin.spreadMae) + ' (n=' + rep.margin.n + ')');
  lines.push('Total MAE: model ' + f2(rep.total.modelMae) + ' vs closing total ' + f2(rep.total.lineMae) + ' (n=' + rep.total.n + ')');
  lines.push('Spread signal: ' + signalText(rep.margin.signal) + ', corr ' + f3(rep.margin.signal.correlation) + ', n=' + rep.margin.signal.n + ' — ' + signalLabel(rep.margin.signal));
  lines.push('Total signal:  ' + signalText(rep.total.signal) + ', corr ' + f3(rep.total.signal.correlation) + ', n=' + rep.total.signal.n + ' — ' + signalLabel(rep.total.signal));
  lines.push('', 'Ablation:', '  group         ridge   spread slope (95%)       total slope (95%)        ATS ROI (95%)             totals ROI (95%)          n');
  for (const row of rep.ablations) {
    const sr = Number.isFinite(row.spreadStats.roiLo) ? spct(row.spreadStats.roi) + ' (' + spct(row.spreadStats.roiLo) + ' to ' + spct(row.spreadStats.roiHi) + ')' + (V5.isNotProven(row.spreadStats) ? ' not proven' : '') : 'n/a';
    const tr = Number.isFinite(row.totalStats.roiLo) ? spct(row.totalStats.roi) + ' (' + spct(row.totalStats.roiLo) + ' to ' + spct(row.totalStats.roiHi) + ')' + (V5.isNotProven(row.totalStats) ? ' not proven' : '') : 'n/a';
    lines.push('  ' + padEnd(row.name, 13) + padEnd(row.lambda, 8) + padEnd(signalText(row.spreadSignal), 27) + padEnd(signalText(row.totalSignal), 27) + padEnd(sr, 26) + padEnd(tr, 26) + row.n);
  }
  lines.push('', 'Calibration:', '  bin          n    avg predicted   actual');
  for (const b of rep.bins) lines.push('  ' + padEnd(Math.round(b.lo * 100) + '-' + Math.round(b.hi * 100) + '%', 10) + pad(b.n, 7) + '   ' + padEnd(pct(b.avg), 14) + '  ' + pct(b.actual));
  lines.push('', 'Edge-first:');
  lines.push(groupLine('All', rep.edge.all));
  lines.push(groupLine('Moneyline', rep.edge.moneyline));
  lines.push(groupLine('Spread', rep.edge.spread));
  lines.push(groupLine('Total', rep.edge.total));
  for (const band of rep.edge.priceBands) lines.push(groupLine(band.name, band.stats));
  lines.push(groupLine('suspect moneyline price', rep.edge.suspectMoneyline));
  lines.push(groupLine('suspect spread >10 points', rep.edge.suspectSpread));
  lines.push(groupLine('2026 so far', rep.edge.current));
  for (const w of rep.winFirst) {
    lines.push('', 'Win-first ' + Math.round(w.minP * 100) + '%:');
    lines.push(groupLine('All', w.all));
    for (const bucket of w.buckets) lines.push(groupLine(bucket.name, bucket.stats, V5.bucketNote(bucket.name !== 'positive edge', bucket.stats.roi)));
    lines.push(groupLine('suspect moneyline price', w.suspect));
    lines.push(groupLine('2026 so far', w.current));
  }
  lines.push('', 'By season:', '  season games Brier model/market MAE model/spread edge n ROI       spread slope');
  for (const s of rep.bySeason) lines.push('  ' + s.season + pad(s.games, 6) + ' ' + f3(s.modelBrier) + '/' + f3(s.marketBrier) + '          ' + f2(s.modelMae) + '/' + f2(s.spreadMae) + pad(s.edgeN, 7) + ' ' + padEnd(spct(s.edgeRoi), 9) + signalText(s.spreadSignal));
  lines.push('', 'CLV is not measurable here, because every bet is at the closing line. If the close already prices these features, the next test is opening lines and the live odds log.');
  return lines.join('\n');
}

function csvCell(value) { const s = value == null ? '' : String(value); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function ncell(value) { return Number.isFinite(value) ? String(Math.round(value * 1e6) / 1e6) : ''; }
function betsCsv(bets) {
  return 'game_id,season,policy,side,model_p,price,edge,odds,result,group\n' + bets.slice().sort((a, b) => a.season - b.season || String(a.kickoff_utc).localeCompare(String(b.kickoff_utc))).map(b => [
    csvCell(b.game_id), b.season, b.policy, b.side, ncell(b.model_p), ncell(b.price), ncell(b.edge), ncell(b.odds), b.result, b.group
  ].join(',')).join('\n') + '\n';
}

function markdown(reports, summaries) {
  const lines = ['# v6.1 market-plus backtest', '', 'Closing lines are baselines only; every feature is pregame and line-free.', ''];
  for (const report of reports) lines.push('```text', textReport(report), '```', '');
  lines.push('## Summary', '', ...summaries, '');
  return lines.join('\n');
}

function writeOutputs(reports, summaries) {
  const resultDir = path.join(__dirname, 'results'), dataDir = path.join(C.DATA, 'backtests');
  fs.mkdirSync(resultDir, { recursive: true }); fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(resultDir, 'v6.1-market-plus.md'), markdown(reports, summaries));
  const replacer = (key, value) => typeof value === 'number' && !Number.isFinite(value) ? null : value;
  fs.writeFileSync(path.join(resultDir, 'v6.1-market-plus.json'), JSON.stringify({ generated_at: new Date().toISOString(), assumptions: ASSUMPTIONS, summaries, sports: reports }, replacer, 2) + '\n');
  fs.writeFileSync(path.join(dataDir, 'v6.1-market-plus-bets.csv'), betsCsv(reports.flatMap(r => r.bets)));
}

function parseFeatureCsv(file) {
  return C.readCsv(file).map(row => { for (const key of Object.keys(row)) if (!['game_id', 'kickoff_utc'].includes(key)) row[key] = V5.num(row[key]); return row; });
}

function runSport(sport, games, featureRows) {
  const config = CONFIG[sport], rows = joinFeatures(games, featureRows, sport);
  const allColumns = config.featureModule.FEATURE_COLUMNS;
  const allWalk = walkForward(rows, sport, allColumns, { group: 'all' });
  const ablationWalks = [{ name: 'all', walked: allWalk }];
  for (const [name, columns] of Object.entries(config.featureModule.GROUPS)) ablationWalks.push({ name, walked: walkForward(rows, sport, columns, { group: name }) });
  const ablations = ablationWalks.map(x => ablationRow(x.name, x.walked));
  const v5Map = new Map(), scoredGames = games.filter(g => eligible(sport, g) && Number.isFinite(V5.num(g.spread_home)));
  for (const game of scoredGames) v5Map.set(game.game_id, V5.scoreGame(sport, game).p);
  const v6Built = V6.runSport(sport, games), v6Map = new Map(v6Built.report.predictions.map(r => [r.game_id, r.p]));
  const report = buildReport(sport, rows, allWalk, ablations, v5Map, v6Map);
  const winFirstBets = report.bets.filter(b => b.policy !== 'edge-first');
  const ablationBets = ablationWalks.flatMap(item => item.walked.predictions.map(edgeFirstBet).filter(Boolean));
  report.bets = ablationBets.concat(winFirstBets);
  return report;
}

function parseArgs(argv) {
  const args = argv.slice(2); let sport = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--sport') sport = args[++i];
    else if (args[i].startsWith('--sport=')) sport = args[i].slice(8);
    else throw new Error('Unknown argument: ' + args[i]);
  }
  if (sport && !CONFIG[sport]) throw new Error('Unknown sport: ' + sport + '. Use nfl or cfb.');
  return sport ? [sport] : ['nfl', 'cfb'];
}

function main() {
  const reports = [];
  for (const sport of parseArgs(process.argv)) {
    const gameFile = path.join(C.DATA, 'clean', sport, 'games.csv'), featureFile = path.join(C.DATA, 'features', sport + '.csv');
    if (!fs.existsSync(gameFile)) { console.log('Missing ' + gameFile + ': run node model/build/' + sport + '.js'); continue; }
    if (!fs.existsSync(featureFile)) { console.log('Missing ' + featureFile + ': run node model/features/' + sport + '.js'); continue; }
    const report = runSport(sport, C.readGames(gameFile), parseFeatureCsv(featureFile));
    reports.push(report); console.log(textReport(report));
  }
  const summaries = reports.map(summaryLine);
  if (summaries.length) console.log(summaries.join('\n'));
  if (reports.length) writeOutputs(reports, summaries);
}

module.exports = {
  CONFIG, ASSUMPTIONS, CLIP, LAMBDAS, clip, fitRidge, predictRidge, eligible,
  joinFeatures, targetSpread, targetTotal, residualSd, fitSeason, tuningError,
  tuneLambda, totalProbability, walkForward, edgeCandidates, edgeFirstBet,
  signal, ablationRow, coverage, buildReport, summaryLine, textReport,
  betsCsv, parseFeatureCsv, runSport
};

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.stack || error.message); process.exitCode = 1; }
}
