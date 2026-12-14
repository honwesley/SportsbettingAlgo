#!/usr/bin/env node
// NFL v6.3 prior-ridge and residual-MLP walk-forward research backtest.
// Run from the repository root after building all four nfl-extra half-lives:
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/nfl-v6.3.js
//   node model/backtesting/nfl-v6.3.js --permutations 200
//   node model/backtesting/nfl-v6.3.js --refit-only
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('../build/common.js');
const V5 = require('./v5-current-model.js');
const V6 = require('./v6-elo-model.js');
const M61 = require('./v6.1-market-plus.js');
const Confirm = require('./v6.2-confirm.js');
const ESPN = require('../ingest/espn-core-odds.js');
const NFL = require('../features/nfl.js');
const Ridge = require('../ml/ridge-prior.js');
const MLP = require('../ml/mlp.js');

const PRIOR_FILE = path.resolve(__dirname, 'nfl-v6.3-prior.json');
const RESULT_DIR = path.resolve(__dirname, 'results');
const WEIGHTS_FILE = path.resolve(RESULT_DIR, 'nfl-v6.3-weights.json');
// Fixed in the outline but absent from the JSON; changing any value requires a new model version.
const OUTLINE_RULES = Object.freeze({ trainStart: 2012, tunePredictStart: 2013, tuneEnd: 2015, testStart: 2016, testEnd: 2025, holdout: 2026, openSeasons: [2016, 2023, 2024, 2025], bootstrap: 2000, seed: 20261214, alpha: 0.05 });

function finite(value) { return typeof value === 'number' && isFinite(value); }
function number(value) { const x = Number(value); return finite(x) ? x : NaN; }
function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
function mean(values) { const clean = values.filter(finite); return clean.length ? clean.reduce((a, b) => a + b, 0) / clean.length : NaN; }
function quantile(values, p) { const a = values.filter(finite).sort((x, y) => x - y); if (!a.length) return NaN; const at = (a.length - 1) * p, lo = Math.floor(at), hi = Math.ceil(at); return lo === hi ? a[lo] : a[lo] * (hi - at) + a[hi] * (at - lo); }
function mulberry32(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function loadPrior(file = PRIOR_FILE) {
  const bytes = fs.readFileSync(file);
  return { prior: JSON.parse(bytes), sha256: crypto.createHash('sha256').update(bytes).digest('hex'), file };
}

function csvRows(file) { return C.readCsv(file).map(row => { for (const key of Object.keys(row)) if (!['game_id', 'kickoff_utc', 'prev_qb_home_id', 'prev_qb_away_id', 'qb_home_id', 'qb_away_id'].includes(key)) row[key] = number(row[key]); return row; }); }
function rowsById(rows) { return new Map(rows.map(row => [row.game_id, row])); }

// v6.2 only exports a total opener loader. This copies its median-per-book pattern and also retains ESPN openSpread.
function loadNflOpeners(games, dir = C.DATA) {
  const ids = Confirm.nflEspnMap(dir).byGame, out = new Map();
  for (const game of games) {
    const espn = ids.get(game.game_id); if (!espn) continue;
    const file = path.join(dir, 'raw', 'espn-core', 'nfl', String(game.season), espn + '.json.gz'); if (!fs.existsSync(file)) continue;
    const lines = ESPN.lines(ESPN.readGz(file)), totals = lines.map(row => row.openTotal).filter(finite), spreads = lines.map(row => row.openSpread).filter(finite);
    const total = Confirm.median(totals), spread = Confirm.median(spreads);
    if (finite(total) || finite(spread)) out.set(game.game_id, { total, spread, espn_id: espn, totalBooks: totals.length, spreadBooks: spreads.length });
  }
  return out;
}

function joinRows(games, nflRows, extraRows) {
  const nfl = rowsById(nflRows), extra = rowsById(extraRows);
  return games.filter(game => game.season >= OUTLINE_RULES.trainStart && nfl.has(game.game_id) && extra.has(game.game_id)).map(game => ({ game, nfl: nfl.get(game.game_id), extra: extra.get(game.game_id), season: game.season, week: game.week, kickoff_utc: game.kickoff_utc, game_id: game.game_id }));
}

function sourceNumber(text, fallback = NaN) { const match = String(text || '').match(/(?:minus|\-|\+\/\-|\+\/-|above)\s*(\d+(?:\.\d+)?)/i); return match ? Number(match[1]) : fallback; }

function namedFeatures(row, market, baseline, mode, means, prior) {
  const n = row.nfl, x = row.extra, open = mode === 'open', values = {};
  const spec = prior[market], lineSpec = spec.find(item => item.name === 'line_level'), restSpec = spec.find(item => item.name === 'rest_diff');
  const lineCenter = market === 'total' && lineSpec ? sourceNumber(lineSpec.source) : 0; // line_level may be dropped in an ablation
  const restCap = restSpec ? sourceNumber(restSpec.source) : Infinity;
  values.intercept = 1;
  values.line_level = market === 'total' ? baseline - lineCenter : baseline;
  values.qb_change_count = open ? 0 : n.qb_home_change + n.qb_away_change;
  values.qb_change_diff = open ? 0 : n.qb_home_change - n.qb_away_change;
  values.qb_downgrade_sum = open ? 0 : x.qb_downgrade_sum;
  values.qb_downgrade_diff = open ? 0 : x.qb_downgrade_diff;
  values.qb_epa_sum = open ? x.prev_qb_epa_sum : x.qb_epa_sum;
  values.qb_rookie_count = open ? x.prev_qb_rookie_count : x.qb_rookie_count;
  values.qb_epa_diff = open ? x.prev_qb_home_epa - x.prev_qb_away_epa : n.qb_epa_diff;
  for (const name of ['off_epa_sum', 'def_epa_sum', 'pace_sum', 'pass_rate_sum', 'ou_resid_sum', 'ats_resid_diff', 'early_season']) values[name] = x[name];
  for (const name of ['eff_off_epa_diff', 'eff_def_epa_diff', 'strength_elo_diff', 'rest_home_bye', 'rest_away_bye', 'ctx_dome', 'ctx_division', 'ctx_postseason', 'ctx_neutral']) values[name] = n[name];
  values.short_rest_count = n.rest_home_short + n.rest_away_short;
  values.rest_diff = clamp(n.rest_diff, -restCap, restCap);
  for (const name of ['ctx_wind15', 'ctx_cold32']) values[name] = open ? means[name] : n[name];
  for (const name of ['inj_ol_sum', 'inj_skill_sum', 'inj_def_sum']) values[name] = open ? means[name] : x[name];
  for (const name of ['inj_ol_diff', 'inj_skill_diff', 'inj_front_diff', 'inj_secondary_diff']) values[name] = open ? means[name] : n[name];
  return values;
}

function vectorFromNamed(named, spec) { return spec.map(item => named[item.name] / item.scale); }
function vectorFor(row, market, baseline, mode, means, prior) { return vectorFromNamed(namedFeatures(row, market, baseline, mode, means, prior), prior[market]); }
function mlpVector(row, totalLine, spreadLine, mode, means, prior) {
  const total = vectorFor(row, 'total', totalLine, mode, means, prior), spread = vectorFor(row, 'spread', spreadLine, mode, means, prior);
  return total.concat(spread);
}

function target(row, market, line) { return market === 'total' ? row.game.total_points - line : row.game.margin_home + line; }
function fittingTarget(row, market, line, prior) { const cap = prior.fixed_rules.target_winsorize_for_fitting; return clamp(target(row, market, line), -cap, cap); }
function closeLine(row, market) { return market === 'total' ? row.game.total_line : row.game.spread_home; }
function openLine(row, market, openers) { const item = openers.get(row.game_id); return item ? item[market] : NaN; }
function neutralLine(prior, market) { return market === 'total' ? sourceNumber(prior.total.find(item => item.name === 'line_level').source) : 0; }

function trainingMeans(rows, season) {
  const names = ['ctx_wind15', 'ctx_cold32', 'inj_ol_sum', 'inj_skill_sum', 'inj_def_sum', 'inj_ol_diff', 'inj_skill_diff', 'inj_front_diff', 'inj_secondary_diff'], result = {};
  const training = rows.filter(row => row.season < season && row.game.completed);
  for (const name of names) result[name] = mean(training.map(row => Object.hasOwn(row.nfl, name) ? row.nfl[name] : row.extra[name]));
  return result;
}

function walkForwardIsolation(rows, season) {
  const train = rows.filter(row => row.game.completed && row.season < season).map(row => Date.parse(row.kickoff_utc)).filter(finite);
  const test = rows.filter(row => row.season === season).map(row => Date.parse(row.kickoff_utc)).filter(finite);
  return { maxTrainKickoff: train.length ? Math.max(...train) : NaN, minTestKickoff: test.length ? Math.min(...test) : NaN, isolated: train.length > 0 && test.length > 0 && Math.max(...train) < Math.min(...test) };
}

function ridgeArrays(spec) { return { start: spec.map(item => item.start), min: spec.map(item => item.min), max: spec.map(item => item.max) }; }
function fitRidgeMarket(rows, market, season, lambda, prior, omit = new Set()) {
  const spec = prior[market].filter(item => !omit.has(item.name)), arrays = ridgeArrays(spec), train = rows.filter(row => row.game.completed && row.season >= OUTLINE_RULES.trainStart && row.season < season && finite(closeLine(row, market)));
  if (!train.length) return null;
  const X = train.map(row => vectorFromNamed(namedFeatures(row, market, closeLine(row, market), 'close', {}, { [market]: spec }), spec));
  const y = train.map(row => fittingTarget(row, market, closeLine(row, market), prior));
  const model = Ridge.fit({ X, y, lambda, ...arrays }); model.spec = spec; model.market = market; model.n = train.length; return model;
}

function predictRidge(model, row, baseline, mode, means, prior) { return Ridge.predict(model, vectorFromNamed(namedFeatures(row, model.market, baseline, mode, means, { [model.market]: model.spec }), model.spec)); }

function fitMlp(rows, season, ridgeModels, weightDecay, prior) {
  const train = rows.filter(row => row.game.completed && row.season >= OUTLINE_RULES.trainStart && row.season < season && finite(row.game.total_line) && finite(row.game.spread_home));
  if (!train.length) return null;
  const empty = {}, X = train.map(row => mlpVector(row, row.game.total_line, row.game.spread_home, 'close', empty, prior));
  const y = train.map(row => [fittingTarget(row, 'total', row.game.total_line, prior), fittingTarget(row, 'spread', row.game.spread_home, prior)]);
  const ridge = train.map(row => [predictRidge(ridgeModels.total, row, row.game.total_line, 'close', empty, prior), predictRidge(ridgeModels.spread, row, row.game.spread_home, 'close', empty, prior)]);
  return MLP.train({ X, y, ridge, seasons: train.map(row => row.season), config: prior.mlp, seeds: prior.mlp.seeds, weightDecay });
}

function predictMlp(model, row, totalLine, spreadLine, mode, means, prior, ridgePrediction) { return MLP.predict(model, mlpVector(row, totalLine, spreadLine, mode, means, prior), ridgePrediction); }

function mse(rows, key, targetKey) { return mean(rows.map(row => (row[key] - row[targetKey]) ** 2)); }

function tuneRidge(allByHalfLife, prior) {
  const grid = [];
  for (const halfLife of prior.tunable_hyperparameters.epa_half_life_games) {
    const rows = allByHalfLife.get(halfLife); if (!rows) { grid.push({ halfLife, skipped: 'missing feature file' }); continue; }
    for (const lambda of prior.tunable_hyperparameters.ridge_lambda) {
      const predictions = [];
      for (let season = OUTLINE_RULES.tunePredictStart; season <= OUTLINE_RULES.tuneEnd; season++) {
        const model = fitRidgeMarket(rows, 'total', season, lambda, prior); if (!model) continue;
        for (const row of rows.filter(item => item.season === season && item.game.completed && finite(item.game.total_line))) predictions.push({ predicted: predictRidge(model, row, row.game.total_line, 'close', {}, prior), actual: target(row, 'total', row.game.total_line) });
      }
      grid.push({ halfLife, lambda, n: predictions.length, totalMse: mse(predictions, 'predicted', 'actual') });
    }
  }
  const chosen = grid.filter(row => finite(row.totalMse)).sort((a, b) => a.totalMse - b.totalMse || a.lambda - b.lambda || a.halfLife - b.halfLife)[0];
  if (!chosen) throw new Error('No ridge tuning cell had data. Build the nfl-extra half-life files first.');
  return { grid, chosen };
}

function tuneMlp(rows, lambda, prior) {
  const grid = [];
  for (const weightDecay of prior.tunable_hyperparameters.mlp_weight_decay) {
    const predictions = [];
    for (let season = OUTLINE_RULES.tunePredictStart; season <= OUTLINE_RULES.tuneEnd; season++) {
      const ridge = { total: fitRidgeMarket(rows, 'total', season, lambda, prior), spread: fitRidgeMarket(rows, 'spread', season, lambda, prior) }; if (!ridge.total || !ridge.spread) continue;
      const mlp = fitMlp(rows, season, ridge, weightDecay, prior); if (!mlp) continue;
      for (const row of rows.filter(item => item.season === season && item.game.completed && finite(item.game.total_line) && finite(item.game.spread_home))) {
        const base = [predictRidge(ridge.total, row, row.game.total_line, 'close', {}, prior), predictRidge(ridge.spread, row, row.game.spread_home, 'close', {}, prior)];
        const prediction = predictMlp(mlp, row, row.game.total_line, row.game.spread_home, 'close', {}, prior, base);
        predictions.push({ total: prediction[0], spread: prediction[1], actualTotal: target(row, 'total', row.game.total_line), actualSpread: target(row, 'spread', row.game.spread_home) });
      }
    }
    grid.push({ weightDecay, n: predictions.length, totalMse: mse(predictions, 'total', 'actualTotal'), spreadMse: mse(predictions, 'spread', 'actualSpread') });
  }
  const chosen = grid.filter(row => finite(row.totalMse)).sort((a, b) => a.totalMse - b.totalMse || a.weightDecay - b.weightDecay)[0];
  if (!chosen) throw new Error('No MLP tuning cell had data.');
  return { grid, chosen };
}

function v62Models(games, season, nflFeatureRows, previousQb, mode) {
  const joined = M61.joinFeatures(games, nflFeatureRows, 'nfl');
  const source = mode === 'open' ? Confirm.atOpenRows(joined, 'nfl', season, previousQb) : joined;
  return { fit: M61.fitSeason(source, NFL.FEATURE_COLUMNS, season, M61.CONFIG.nfl, Confirm.PREREG.model.ridge_lambda), rows: new Map(source.map(row => [row.game_id, row])) };
}

function clipCorrection(value, prior) { const limit = prior.fixed_rules.correction_clip; return clamp(value, -limit, limit); }
function chooseBet(market, correction, prior) {
  const c = clipCorrection(correction, prior), threshold = prior.fixed_rules.bet_threshold_points[market];
  if (Math.abs(c) < threshold) return null;
  return { market, side: market === 'total' ? (c > 0 ? 'ov' : 'un') : (c > 0 ? 'spH' : 'spA'), correction: c, price: prior.fixed_rules.price, stake: prior.fixed_rules.stake_units };
}

function walkForward(rows, nflFeatureRows, openers, previousQb, settings, prior, championGames = rows.map(row => row.game)) {
  const predictions = [], fits = {};
  for (let season = OUTLINE_RULES.testStart; season <= OUTLINE_RULES.holdout; season++) {
    const ridge = { total: fitRidgeMarket(rows, 'total', season, settings.lambda, prior), spread: fitRidgeMarket(rows, 'spread', season, settings.lambda, prior) };
    if (!ridge.total || !ridge.spread) { fits[season] = { skipped: 'not enough training data' }; continue; }
    const mlp = fitMlp(rows, season, ridge, settings.weightDecay, prior), means = trainingMeans(rows, season);
    const v62close = v62Models(championGames, season, nflFeatureRows, previousQb, 'close'), v62open = v62Models(championGames, season, nflFeatureRows, previousQb, 'open');
    fits[season] = { ridge, mlp };
    for (const row of rows.filter(item => item.season === season && item.game.completed)) {
      const closeTotal = row.game.total_line, closeSpread = row.game.spread_home;
      if (finite(closeTotal) && finite(closeSpread)) {
        const ridgeRaw = [predictRidge(ridge.total, row, closeTotal, 'close', means, prior), predictRidge(ridge.spread, row, closeSpread, 'close', means, prior)];
        const ridgeClose = ridgeRaw.map(value => clipCorrection(value, prior));
        const mlpClose = predictMlp(mlp, row, closeTotal, closeSpread, 'close', means, prior, ridgeRaw).map(value => clipCorrection(value, prior));
        const vrow = v62close.rows.get(row.game_id), vfit = v62close.fit;
        const v62 = vrow && vfit ? [M61.clip(M61.predictRidge(vfit.total, vrow.features)), M61.clip(M61.predictRidge(vfit.spread, vrow.features))] : [NaN, NaN];
        predictions.push({ game_id: row.game_id, season, week: row.week, kickoff_utc: row.kickoff_utc, mode: 'close', row, total_line: closeTotal, spread_line: closeSpread, target_total: target(row, 'total', closeTotal), target_spread: target(row, 'spread', closeSpread), ridge_total: ridgeClose[0], ridge_spread: ridgeClose[1], mlp_total: mlpClose[0], mlp_spread: mlpClose[1], v62_total: v62[0], v62_spread: v62[1] });
      }
      const openTotal = openLine(row, 'total', openers), openSpread = openLine(row, 'spread', openers);
      if (finite(openTotal) || finite(openSpread)) {
        const safeTotal = finite(openTotal) ? openTotal : neutralLine(prior, 'total'), safeSpread = finite(openSpread) ? openSpread : neutralLine(prior, 'spread');
        const ridgeRaw = [predictRidge(ridge.total, row, safeTotal, 'open', means, prior), predictRidge(ridge.spread, row, safeSpread, 'open', means, prior)];
        const ridgeOpen = ridgeRaw.map(value => clipCorrection(value, prior));
        const mlpOpen = predictMlp(mlp, row, safeTotal, safeSpread, 'open', means, prior, ridgeRaw).map(value => clipCorrection(value, prior));
        const vrow = v62open.rows.get(row.game_id), vfit = v62open.fit;
        const v62 = vrow && vfit ? [M61.clip(M61.predictRidge(vfit.total, vrow.features)), M61.clip(M61.predictRidge(vfit.spread, vrow.features))] : [NaN, NaN];
        predictions.push({ game_id: row.game_id, season, week: row.week, kickoff_utc: row.kickoff_utc, mode: 'open', row, total_line: openTotal, spread_line: openSpread, close_total: closeTotal, close_spread: closeSpread, target_total: finite(openTotal) ? target(row, 'total', openTotal) : NaN, target_spread: finite(openSpread) ? target(row, 'spread', openSpread) : NaN, ridge_total: finite(openTotal) ? ridgeOpen[0] : NaN, ridge_spread: finite(openSpread) ? ridgeOpen[1] : NaN, mlp_total: finite(openTotal) ? mlpOpen[0] : NaN, mlp_spread: finite(openSpread) ? mlpOpen[1] : NaN, v62_total: finite(openTotal) ? v62[0] : NaN, v62_spread: finite(openSpread) ? v62[1] : NaN });
      }
    }
  }
  return { predictions, fits };
}

function slope(rows, prediction, actual) {
  const pairs = rows.map(row => [row[prediction], row[actual]]).filter(pair => pair.every(finite)); if (pairs.length < 2) return NaN;
  const mx = mean(pairs.map(p => p[0])), my = mean(pairs.map(p => p[1]));
  const den = pairs.reduce((sum, p) => sum + (p[0] - mx) ** 2, 0); return den ? pairs.reduce((sum, p) => sum + (p[0] - mx) * (p[1] - my), 0) / den : NaN;
}

function blockBootstrap(rows, statistic, options = {}) {
  const reps = options.reps == null ? OUTLINE_RULES.bootstrap : options.reps, seed = options.seed == null ? OUTLINE_RULES.seed : options.seed, blocks = new Map();
  for (const row of rows) { const key = row.season + ':' + row.week; if (!blocks.has(key)) blocks.set(key, []); blocks.get(key).push(row); }
  const values = [...blocks.values()], rng = mulberry32(seed), estimates = [];
  if (!values.length) return { estimate: NaN, lo: NaN, hi: NaN, p: NaN, reps: 0, blocks: 0 };
  for (let r = 0; r < reps; r++) { const sample = []; for (let b = 0; b < values.length; b++) sample.push(...values[Math.floor(rng() * values.length)]); estimates.push(statistic(sample)); }
  const clean = estimates.filter(finite), estimate = statistic(rows), nonpositive = clean.filter(value => value <= 0).length;
  return { estimate, lo: quantile(clean, 0.025), hi: quantile(clean, 0.975), p: (nonpositive + 1) / (clean.length + 1), reps: clean.length, blocks: values.length };
}

function holm(tests, alpha = OUTLINE_RULES.alpha) {
  const sorted = tests.map((test, index) => ({ ...test, index })).sort((a, b) => a.rawP - b.rawP), m = sorted.length; let previous = 0, stillPassing = true;
  for (let rank = 0; rank < m; rank++) { const item = sorted[rank]; item.holmP = Math.max(previous, Math.min(1, (m - rank) * item.rawP)); previous = item.holmP; item.pass = stillPassing && item.rawP <= alpha / (m - rank); if (!item.pass) stillPassing = false; }
  return sorted.sort((a, b) => a.index - b.index).map(({ index, ...item }) => item);
}

function betsFromPredictions(predictions, model, market, prior) {
  const key = model + '_' + market, lineKey = market + '_line', closeKey = market === 'total' ? 'close_total' : 'close_spread', bets = [];
  for (const row of predictions) {
    const bet = chooseBet(market, row[key], prior), line = row[lineKey]; if (!bet || !finite(line)) continue;
    const result = Confirm.settleAtLine(row.row.game, bet.side, line), close = row.mode === 'open' ? row[closeKey] : line;
    bets.push({ game_id: row.game_id, season: row.season, week: row.week, mode: row.mode, model, market, side: bet.side, line, close_line: close, correction: bet.correction, odds: prior.fixed_rules.price, result, clv: row.mode === 'open' ? Confirm.clvPoints(market, bet.side, line, close) : NaN });
  }
  return bets;
}

function profit(bet) { return V5.unitProfit(bet.odds, bet.result); }
function roiBootstrap(bets) { return blockBootstrap(bets, sample => mean(sample.map(profit))); }
function clvBootstrap(bets) { return blockBootstrap(bets.filter(row => finite(row.clv)), sample => mean(sample.map(row => row.clv))); }

function headlineTests(predictions, prior) {
  const historyClose = predictions.filter(row => row.mode === 'close' && row.season <= OUTLINE_RULES.testEnd), historyOpen = predictions.filter(row => row.mode === 'open' && OUTLINE_RULES.openSeasons.includes(row.season));
  const tests = [];
  for (const model of ['ridge', 'mlp']) for (const market of ['total', 'spread']) {
    const stat = blockBootstrap(historyClose, rows => slope(rows, model + '_' + market, 'target_' + market));
    tests.push({ id: 'H' + (tests.length + 1), model, market, endpoint: 'closing slope', estimate: stat.estimate, lo: stat.lo, hi: stat.hi, rawP: stat.p, n: historyClose.filter(row => finite(row[model + '_' + market]) && finite(row['target_' + market])).length });
  }
  for (const model of ['ridge', 'mlp']) for (const market of ['total', 'spread']) {
    const bets = betsFromPredictions(historyOpen, model, market, prior), stat = clvBootstrap(bets);
    tests.push({ id: 'H' + (tests.length + 1), model, market, endpoint: 'opening CLV', estimate: stat.estimate, lo: stat.lo, hi: stat.hi, rawP: stat.p, n: bets.length });
  }
  return holm(tests);
}

function pairedError(predictions, challenger, champion, market) {
  const keyA = challenger + '_' + market, keyB = champion + '_' + market, actual = 'target_' + market;
  const rows = predictions.filter(row => row.mode === 'close' && row.season <= OUTLINE_RULES.testEnd && finite(row[keyA]) && finite(row[keyB]) && finite(row[actual])).map(row => ({ ...row, improvement: (row[keyB] - row[actual]) ** 2 - (row[keyA] - row[actual]) ** 2 }));
  return blockBootstrap(rows, sample => mean(sample.map(row => row.improvement)));
}

function openingClv(predictions, model, market, prior) { return clvBootstrap(betsFromPredictions(predictions.filter(row => row.mode === 'open' && OUTLINE_RULES.openSeasons.includes(row.season)), model, market, prior)); }

function verdicts(predictions, tests, prior) {
  const result = {};
  for (const market of ['total', 'spread']) {
    const ridgeError = pairedError(predictions, 'ridge', 'v62', market), mlpError = pairedError(predictions, 'mlp', 'v62', market), mlpVsRidge = pairedError(predictions, 'mlp', 'ridge', market);
    const clv = { ridge: openingClv(predictions, 'ridge', market, prior), mlp: openingClv(predictions, 'mlp', market, prior), v62: openingClv(predictions, 'v62', market, prior) };
    const selected = mlpVsRidge.lo > 0 ? 'mlp' : 'ridge', ownTests = tests.filter(test => test.market === market && test.model === selected), passes = ownTests.some(test => test.pass);
    const notWorse = (selected === 'mlp' ? mlpError : ridgeError).estimate >= 0, beatsClv = clv[selected].estimate > clv.v62.estimate;
    const live = market === 'total' ? passes && notWorse && beatsClv : passes;
    result[market] = { selected, live, passesHeadline: passes, notWorseThanV62: notWorse, beatsV62Clv: beatsClv, ridgeError, mlpError, mlpVsRidge, clv, verdict: live ? selected + ' passes the pre-registered ' + market + ' rules' : market === 'spread' ? 'spread challenger does not go live' : 'v6.2 remains champion; challenger not better' };
  }
  return result;
}

const GROUPS = {
  qb: ['qb_change_count', 'qb_change_diff', 'qb_downgrade_sum', 'qb_downgrade_diff', 'qb_epa_sum', 'qb_epa_diff', 'qb_rookie_count'],
  efficiency_pace: ['off_epa_sum', 'def_epa_sum', 'pace_sum', 'pass_rate_sum', 'eff_off_epa_diff', 'eff_def_epa_diff', 'strength_elo_diff'],
  streaks: ['ou_resid_sum', 'ats_resid_diff'],
  weather_context: ['ctx_wind15', 'ctx_cold32', 'ctx_dome', 'short_rest_count', 'rest_diff', 'rest_home_bye', 'rest_away_bye', 'ctx_division', 'ctx_postseason', 'early_season', 'ctx_neutral'],
  injuries: ['inj_ol_sum', 'inj_skill_sum', 'inj_def_sum', 'inj_ol_diff', 'inj_skill_diff', 'inj_front_diff', 'inj_secondary_diff'],
  line_level: ['line_level']
};

function ablations(rows, settings, prior) {
  const output = [];
  for (const market of ['total', 'spread']) for (const [group, names] of Object.entries(GROUPS)) {
    const predictions = [];
    for (let season = OUTLINE_RULES.testStart; season <= OUTLINE_RULES.testEnd; season++) {
      const model = fitRidgeMarket(rows, market, season, settings.lambda, prior, new Set(names)); if (!model) continue;
      for (const row of rows.filter(item => item.season === season && item.game.completed && finite(closeLine(item, market)))) predictions.push({ season, week: row.week, prediction: clipCorrection(predictRidge(model, row, closeLine(row, market), 'close', {}, prior), prior), actual: target(row, market, closeLine(row, market)) });
    }
    const stat = blockBootstrap(predictions, sample => slope(sample, 'prediction', 'actual'));
    output.push({ market, dropped: group, n: predictions.length, slope: stat });
  }
  return output;
}

function exploration(predictions, prior) {
  const rows = [];
  for (const model of ['ridge', 'mlp', 'v62']) for (const market of ['total', 'spread']) for (const mode of ['close', 'open']) {
    const bets = betsFromPredictions(predictions.filter(row => row.mode === mode && row.season <= OUTLINE_RULES.testEnd), model, market, prior), roi = roiBootstrap(bets), clv = mode === 'open' ? clvBootstrap(bets) : null;
    rows.push({ model, market, mode, bets: bets.length, roi, clv });
  }
  const bySeason = [];
  for (let season = OUTLINE_RULES.testStart; season <= OUTLINE_RULES.holdout; season++) for (const model of ['ridge', 'mlp', 'v62']) for (const market of ['total', 'spread']) {
    const close = predictions.filter(row => row.mode === 'close' && row.season === season), bets = betsFromPredictions(close, model, market, prior), roi = roiBootstrap(bets);
    bySeason.push({ season, model, market, games: close.length, slope: slope(close, model + '_' + market, 'target_' + market), bets: bets.length, roi: roi.estimate });
  }
  return { rows, bySeason };
}

function openerCoverage(rows, openers) { return [...new Set(rows.map(row => row.season))].sort((a, b) => a - b).map(season => { const block = rows.filter(row => row.season === season); return { season, games: block.length, total: block.filter(row => finite(openLine(row, 'total', openers))).length, spread: block.filter(row => finite(openLine(row, 'spread', openers))).length }; }); }

function permutationRank(predictions, count, seed = OUTLINE_RULES.seed) {
  if (!count) return null;
  const rows = predictions.filter(row => row.mode === 'close' && row.season <= OUTLINE_RULES.testEnd && finite(row.ridge_total) && finite(row.target_total)), real = slope(rows, 'ridge_total', 'target_total'), rng = mulberry32(seed), shuffled = [];
  for (let p = 0; p < count; p++) {
    const copy = rows.map(row => ({ ...row }));
    for (const season of [...new Set(copy.map(row => row.season))]) { const block = copy.filter(row => row.season === season), targets = block.map(row => row.target_total); for (let i = targets.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; } block.forEach((row, i) => { row.target_total = targets[i]; }); }
    shuffled.push(slope(copy, 'ridge_total', 'target_total'));
  }
  return { real, permutations: count, rank: 1 + shuffled.filter(value => value >= real).length, percentile: shuffled.filter(value => value < real).length / shuffled.length };
}

function modelWeights(model) { return model.spec.map((item, index) => ({ name: item.name, start: item.start, min: item.min, max: item.max, weight: model.weights[index], on_fence: model.onFence[index] })); }
function weightsBySeason(fits) { const rows = []; for (const [seasonText, fit] of Object.entries(fits)) if (fit.ridge) for (const market of ['total', 'spread']) for (const weight of modelWeights(fit.ridge[market])) rows.push({ season: Number(seasonText), market, ...weight }); return rows; }

function latestFit(rows, settings, prior) {
  const completed = rows.filter(row => row.game.completed), season = Math.max(...completed.map(row => row.season)) + 1;
  const ridge = { total: fitRidgeMarket(completed, 'total', season, settings.lambda, prior), spread: fitRidgeMarket(completed, 'spread', season, settings.lambda, prior) };
  return { season, ridge, mlp: fitMlp(completed, season, ridge, settings.weightDecay, prior) };
}

function writeWeights(fit, settings, priorInfo, verdict, file = WEIGHTS_FILE) {
  let old = null; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) {}
  const snapshot = { at: new Date().toISOString(), total: modelWeights(fit.ridge.total), spread: modelWeights(fit.ridge.spread) }, history = old && Array.isArray(old.history) ? old.history.slice(-2) : [];
  history.push(snapshot);
  const fenceStreak = {};
  for (const market of ['total', 'spread']) for (const weight of snapshot[market]) {
    const side = Math.abs(weight.weight - weight.min) <= 1e-8 ? 'min' : Math.abs(weight.weight - weight.max) <= 1e-8 ? 'max' : null;
    fenceStreak[market + ':' + weight.name] = !!side && history.length >= 3 && history.every(entry => { const found = entry[market].find(item => item.name === weight.name); return found && Math.abs(found.weight - found[side]) <= 1e-8; });
  }
  const selectedModel = verdict ? { total: verdict.total.selected, total_live: verdict.total.live, spread: verdict.spread.selected, spread_live: verdict.spread.live } : old && old.selected_model ? old.selected_model : { total: 'ridge', total_live: false, spread: 'ridge', spread_live: false };
  const payload = { model: priorInfo.prior.model, prior_sha256: priorInfo.sha256, fitted_at: snapshot.at, through_season: fit.season - 1, selection: settings, selected_model: selectedModel, ridge: { total: snapshot.total, spread: snapshot.spread }, mlp: fit.mlp, fence_streak: fenceStreak, history };
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(payload, null, 2) + '\n'); return payload;
}

function f3(value) { return finite(value) ? value.toFixed(3) : 'n/a'; }
function pct(value) { return finite(value) ? (100 * value).toFixed(1) + '%' : 'n/a'; }
function reportText(report) {
  const lines = ['=== NFL v6.3 MARKET-PLUS RESEARCH ===', 'PRIOR SHA-256: ' + report.prior_sha256, 'Research only. No real bets are placed. 2026 is a separate holdout and never affects choices.', 'An interval excluding zero is described as adding information beyond the line; otherwise there is no proven information.', ''];
  lines.push('Walk-forward isolation: ' + report.isolation.filter(row => finite(row.maxTrainKickoff) && finite(row.minTestKickoff)).every(row => row.isolated) + ' (every latest training kickoff precedes the earliest test kickoff).', '');
  lines.push('Opening-line coverage:', 'season  games  totals  spreads  note');
  for (const row of report.coverage) lines.push(row.season + '  ' + row.games + '  ' + row.total + '  ' + row.spread + (row.total || row.spread ? '' : '  no opening data; skipped at open'));
  lines.push('', 'Ridge tuning (2013-2015 predictions; total MSE):');
  for (const row of report.tuning.ridge.grid) lines.push('half-life ' + row.halfLife + (row.skipped ? ': ' + row.skipped : ', lambda ' + row.lambda + ': n=' + row.n + ', MSE ' + f3(row.totalMse)));
  lines.push('Chosen: half-life ' + report.settings.halfLife + ', lambda ' + report.settings.lambda, '', 'MLP weight-decay tuning:');
  for (const row of report.tuning.mlp.grid) lines.push('decay ' + row.weightDecay + ': n=' + row.n + ', total MSE ' + f3(row.totalMse) + ', spread MSE ' + f3(row.spreadMse));
  lines.push('Chosen decay: ' + report.settings.weightDecay, '', 'Eight pre-registered headline tests (one-sided, week-block bootstrap, Holm together):');
  for (const test of report.tests) lines.push(test.id + ' ' + test.model + ' ' + test.market + ' ' + test.endpoint + ': ' + f3(test.estimate) + ' (' + f3(test.lo) + ' to ' + f3(test.hi) + '), n=' + test.n + ', raw p=' + f3(test.rawP) + ', Holm p=' + f3(test.holmP) + ' — ' + (test.pass ? 'PASS' : 'FAIL'));
  lines.push('', 'Paired squared-error improvement (positive favors first named challenger):');
  for (const market of ['total', 'spread']) { const v = report.verdicts[market]; lines.push(market + ': ridge vs v6.2 ' + f3(v.ridgeError.estimate) + ' (' + f3(v.ridgeError.lo) + ' to ' + f3(v.ridgeError.hi) + '); MLP vs v6.2 ' + f3(v.mlpError.estimate) + ' (' + f3(v.mlpError.lo) + ' to ' + f3(v.mlpError.hi) + '); MLP vs ridge ' + f3(v.mlpVsRidge.estimate) + ' (' + f3(v.mlpVsRidge.lo) + ' to ' + f3(v.mlpVsRidge.hi) + ').'); lines.push('  opening mean CLV: ridge ' + f3(v.clv.ridge.estimate) + ', MLP ' + f3(v.clv.mlp.estimate) + ', v6.2 ' + f3(v.clv.v62.estimate)); }
  lines.push('', 'EXPLORATION — ROI and CLV:');
  for (const row of report.exploration.rows) lines.push(row.model + ' ' + row.market + ' ' + row.mode + ': ' + row.bets + ' bets, ROI ' + pct(row.roi.estimate) + ' (' + pct(row.roi.lo) + ' to ' + pct(row.roi.hi) + ')' + (row.roi.lo <= 0 && row.roi.hi >= 0 ? ' not proven' : '') + (row.clv ? ', CLV ' + f3(row.clv.estimate) + ' (' + f3(row.clv.lo) + ' to ' + f3(row.clv.hi) + ')' : ''));
  lines.push('', 'EXPLORATION — drop-one ridge slopes:');
  for (const row of report.ablations) lines.push(row.market + ' minus ' + row.dropped + ': slope ' + f3(row.slope.estimate) + ' (' + f3(row.slope.lo) + ' to ' + f3(row.slope.hi) + '), n=' + row.n + (row.slope.lo > 0 ? ' adds information beyond the line' : ' no proven information'));
  lines.push('', 'EXPLORATION — by season:', 'season model market games bets slope ROI');
  for (const row of report.exploration.bySeason) lines.push([row.season, row.model, row.market, row.games, row.bets, f3(row.slope), pct(row.roi)].join(' '));
  lines.push('', 'Latest ridge weights (* = on fence):');
  for (const market of ['total', 'spread']) { lines.push(market + ':'); for (const weight of report.latest_weights[market]) lines.push('  ' + weight.name + ': ' + f3(weight.weight) + ' start ' + f3(weight.start) + ' fence [' + f3(weight.min) + ', ' + f3(weight.max) + ']' + (weight.on_fence ? ' *' : '') + (report.fence_streak[market + ':' + weight.name] ? ' DRIFT: on fence for 3 refits' : '')); }
  lines.push('', 'EXPLORATION — ridge weights by prediction season (* = on fence):');
  for (const weight of report.weights_by_season) lines.push(weight.season + ' ' + weight.market + ' ' + weight.name + ': ' + f3(weight.weight) + ' start ' + f3(weight.start) + ' fence [' + f3(weight.min) + ', ' + f3(weight.max) + ']' + (weight.on_fence ? ' *' : ''));
  if (report.permutations) lines.push('', 'Permutation check: real totals slope ' + f3(report.permutations.real) + ' ranks ' + report.permutations.rank + ' of ' + (report.permutations.permutations + 1) + ' (percentile ' + pct(report.permutations.percentile) + ').');
  lines.push('', 'VERDICT total: ' + report.verdicts.total.verdict, 'VERDICT spread: ' + report.verdicts.spread.verdict);
  return lines.join('\n');
}

function csvCell(value) { const text = value == null ? '' : String(value); return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text; }
function betsCsv(bets) { const columns = ['prior_sha256', 'game_id', 'season', 'week', 'mode', 'model', 'market', 'side', 'line', 'close_line', 'correction', 'odds', 'result', 'clv']; return columns.join(',') + '\n' + bets.map(row => columns.map(name => csvCell(row[name])).join(',')).join('\n') + '\n'; }

function writeOutputs(report, bets) {
  fs.mkdirSync(RESULT_DIR, { recursive: true });
  fs.writeFileSync(path.join(RESULT_DIR, 'nfl-v6.3.md'), '# NFL v6.3\n\n```text\n' + reportText(report) + '\n```\n');
  fs.writeFileSync(path.join(RESULT_DIR, 'nfl-v6.3.json'), JSON.stringify(report, (key, value) => typeof value === 'number' && !isFinite(value) ? null : value, 2) + '\n');
  fs.writeFileSync(path.join(RESULT_DIR, 'nfl-v6.3-bets.csv'), betsCsv(bets));
}

function parseArgs(argv) { let permutations = 0, refitOnly = false; for (let i = 2; i < argv.length; i++) { if (argv[i] === '--permutations') permutations = Number(argv[++i]); else if (argv[i].startsWith('--permutations=')) permutations = Number(argv[i].slice(15)); else if (argv[i] === '--refit-only') refitOnly = true; else throw new Error('Unknown argument: ' + argv[i]); } return { permutations, refitOnly }; }

async function loadData(priorInfo, dir = C.DATA) {
  const games = C.readGames(path.join(dir, 'clean', 'nfl', 'games.csv')).filter(game => game.season >= 2011), nfl = csvRows(path.join(dir, 'features', 'nfl.csv')), allByHalfLife = new Map();
  for (const halfLife of priorInfo.prior.tunable_hyperparameters.epa_half_life_games) { const file = path.join(dir, 'features', 'nfl-extra-hl' + halfLife + '.csv'); if (fs.existsSync(file)) allByHalfLife.set(halfLife, joinRows(games, nfl, csvRows(file))); }
  return { games, nfl, allByHalfLife, openers: loadNflOpeners(games, dir), previousQb: await Confirm.loadPreviousQbFeatures(games, dir) };
}

async function main() {
  const args = parseArgs(process.argv), priorInfo = loadPrior(), prior = priorInfo.prior, data = await loadData(priorInfo);
  if (args.refitOnly) {
    if (!fs.existsSync(WEIGHTS_FILE)) throw new Error('No frozen weights file exists. Run the full backtest first.');
    const frozen = JSON.parse(fs.readFileSync(WEIGHTS_FILE, 'utf8')), rows = data.allByHalfLife.get(frozen.selection.halfLife); if (!rows) throw new Error('Missing chosen half-life feature file.');
    const fit = latestFit(rows, frozen.selection, prior), written = writeWeights(fit, frozen.selection, priorInfo, null);
    console.log('PRIOR SHA-256: ' + priorInfo.sha256); console.log('Refit only: wrote ' + WEIGHTS_FILE + ' through season ' + written.through_season + '.'); return;
  }
  const ridgeTuning = tuneRidge(data.allByHalfLife, prior), rows = data.allByHalfLife.get(ridgeTuning.chosen.halfLife), mlpTuning = tuneMlp(rows, ridgeTuning.chosen.lambda, prior);
  const isolation = [];
  for (let season = OUTLINE_RULES.testStart; season <= OUTLINE_RULES.holdout; season++) { const check = { season, ...walkForwardIsolation(rows, season) }; if (finite(check.maxTrainKickoff) && finite(check.minTestKickoff) && !check.isolated) throw new Error('Walk-forward leakage at season ' + season); isolation.push(check); }
  const settings = { halfLife: ridgeTuning.chosen.halfLife, lambda: ridgeTuning.chosen.lambda, weightDecay: mlpTuning.chosen.weightDecay }, walked = walkForward(rows, data.nfl, data.openers, data.previousQb, settings, prior, data.games);
  const tests = headlineTests(walked.predictions, prior), verdict = verdicts(walked.predictions, tests, prior), latest = latestFit(rows, settings, prior), weights = writeWeights(latest, settings, priorInfo, verdict);
  const report = { model: prior.model, generated_at: new Date().toISOString(), prior_sha256: priorInfo.sha256, outline_rules: OUTLINE_RULES, isolation, settings, tuning: { ridge: ridgeTuning, mlp: mlpTuning }, coverage: openerCoverage(rows, data.openers), tests, verdicts: verdict, exploration: exploration(walked.predictions, prior), ablations: ablations(rows, settings, prior), permutations: permutationRank(walked.predictions, args.permutations), latest_weights: weights.ridge, weights_by_season: weightsBySeason(walked.fits), fence_streak: weights.fence_streak };
  const bets = ['ridge', 'mlp', 'v62'].flatMap(model => ['total', 'spread'].flatMap(market => betsFromPredictions(walked.predictions, model, market, prior))).map(row => ({ prior_sha256: priorInfo.sha256, ...row }));
  console.log(reportText(report)); writeOutputs(report, bets);
}

module.exports = {
  OUTLINE_RULES, finite, mean, quantile, mulberry32, loadPrior, csvRows, loadNflOpeners, joinRows, sourceNumber, namedFeatures,
  vectorFromNamed, vectorFor, mlpVector, target, fittingTarget, neutralLine, trainingMeans, walkForwardIsolation, fitRidgeMarket,
  predictRidge, fitMlp, predictMlp, tuneRidge, tuneMlp, v62Models, clipCorrection, chooseBet, walkForward,
  slope, blockBootstrap, holm, betsFromPredictions, roiBootstrap, clvBootstrap, headlineTests,
  pairedError, openingClv, verdicts, ablations, exploration, openerCoverage,
  permutationRank, modelWeights, weightsBySeason, latestFit, writeWeights, reportText, betsCsv, parseArgs, loadData
};

if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
