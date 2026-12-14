#!/usr/bin/env node
// League v6.3: the NFL v6.3 method applied to every other league (CFB, NHL, MLB, college basketball, MMA).
// Market-plus correction: the line is the baseline and a model only learns a correction on top of it.
// Ridge (shrunk toward zero = "the market is right") vs a small residual MLP on top of ridge, walk-forward by season,
// pregame features only, week-block bootstrap, Holm across each league's headline tests, opening-line CLV where the
// data has openers, and edge-only bets. Research and paper only: nothing here places a bet.
//
// Each league's feature builder writes data/features/<league>-v63.json (see model/features/*-v63.js). Then:
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/league-v6.3.js --league nhl            full backtest, report, frozen weights
//   node model/backtesting/league-v6.3.js --league nhl --refit-only   refit on every finished game (live use)
// Settings, features and the go-live rule are fixed in model/backtesting/league-v6.3-prior.json (SHA-256 printed).
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('../build/common.js');
const Ridge = require('../ml/ridge-prior.js');
const MLP = require('../ml/mlp.js');

const PRIOR_FILE = path.resolve(__dirname, 'league-v6.3-prior.json');
const RESULT_DIR = path.resolve(__dirname, 'results');

function finite(v) { return typeof v === 'number' && isFinite(v); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function mean(a) { const c = a.filter(finite); return c.length ? c.reduce((x, y) => x + y, 0) / c.length : NaN; }
function quantile(values, p) { const a = values.filter(finite).sort((x, y) => x - y); if (!a.length) return NaN; const at = (a.length - 1) * p, lo = Math.floor(at), hi = Math.ceil(at); return lo === hi ? a[lo] : a[lo] * (hi - at) + a[hi] * (at - lo); }
function mulberry32(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function logit(p) { const q = clamp(p, 1e-4, 1 - 1e-4); return Math.log(q / (1 - q)); }

// ---------- odds helpers ----------
function implied(american) { return !finite(american) || american === 0 ? NaN : american < 0 ? -american / (-american + 100) : 100 / (american + 100); }
function noVig(home, away) { const h = implied(home), a = implied(away); return finite(h) && finite(a) && h + a > 0 ? h / (h + a) : NaN; }
function decimalToAmerican(d) { return !finite(d) || d <= 1 ? NaN : d >= 2 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1)); }
function unitProfit(american, result) { if (result === 'push') return 0; if (result === 'loss') return -1; if (result !== 'win' || !finite(american)) return NaN; return american > 0 ? american / 100 : 100 / -american; }

// The SHA-256 covers the shared rule, the defaults and this league's own section, so adding a league later doesn't change another's.
function loadPrior(file = PRIOR_FILE) { return { prior: JSON.parse(fs.readFileSync(file, 'utf8')) }; }
function leagueSha(prior, league) { return crypto.createHash('sha256').update(JSON.stringify({ model: prior.model, headline_tests: prior.headline_tests, go_live_rule: prior.go_live_rule, defaults: prior.defaults, league: prior.leagues[league] })).digest('hex'); }
function leagueConfig(prior, league) { const cfg = prior.leagues[league]; if (!cfg) throw new Error('Unknown league ' + league + '; add it to ' + PRIOR_FILE); return { ...prior.defaults, ...cfg, mlp: { ...prior.defaults.mlp, ...(cfg.mlp || {}) } }; }
function featureFile(league, dir = C.DATA) { return path.join(dir, 'features', league + '-v63.json'); }
function loadRows(league, dir = C.DATA) { const file = featureFile(league, dir); if (!fs.existsSync(file)) throw new Error('Missing ' + file + '. Run the league feature builder first.'); return JSON.parse(fs.readFileSync(file, 'utf8')); }

// ---------- market math ----------
// Every market is "home" oriented. ml: p = home no-vig probability; target = home win (1/0) - p.
// total: target = actual total - line. spread: line is the home spread (-3 = home favored); target = margin + line.
function baseline(row, market, mode, cfg) {
  const m = row.markets[market]; if (!m) return NaN;
  const type = cfg.markets[market].type;
  if (type === 'ml') return mode === 'open' ? m.open_p : m.close_p;
  return mode === 'open' ? m.open : m.close;
}
function target(row, market, mode, cfg) {
  const m = row.markets[market], b = baseline(row, market, mode, cfg); if (!m || !finite(b)) return NaN;
  const type = cfg.markets[market].type;
  if (type === 'ml') return finite(m.outcome) ? m.outcome - b : NaN;
  if (type === 'total') return finite(m.actual) ? m.actual - b : NaN;
  return finite(m.margin) ? m.margin + b : NaN;
}
function lineLevel(row, market, mode, cfg) {
  const b = baseline(row, market, mode, cfg), spec = cfg.markets[market];
  return spec.type === 'ml' ? logit(b) : b - (spec.line_center || 0);
}
function featureValue(row, name, market, mode, cfg) {
  if (name === 'intercept') return 1;
  if (name === 'line_level') return lineLevel(row, market, mode, cfg);
  const src = mode === 'open' && row.fo && Object.hasOwn(row.fo, name) ? row.fo : row.f;
  const v = src ? src[name] : NaN; return finite(v) ? v : 0; // builders write neutral values; anything missing counts as neutral
}
function spec(cfg, market) { return cfg.features[market].map(item => typeof item === 'string' ? { name: item, scale: 1 } : item); }
function vector(row, market, mode, cfg, s = spec(cfg, market)) { return s.map(item => featureValue(row, item.name, market, mode, cfg) / item.scale); }
function fitTarget(row, market, mode, cfg) { const w = cfg.markets[market].winsorize; const t = target(row, market, mode, cfg); return finite(w) ? clamp(t, -w, w) : t; }
function clip(value, market, cfg) { const c = cfg.markets[market].clip; return clamp(value, -c, c); }

// ---------- fitting ----------
function trainingRows(rows, market, season, cfg) { return rows.filter(r => r.season >= cfg.train_start && r.season < season && r.completed && finite(target(r, market, 'close', cfg))); }
function fitRidge(rows, market, season, lambda, cfg, omit = new Set()) {
  const s = spec(cfg, market).filter(item => !omit.has(item.name)), train = trainingRows(rows, market, season, cfg);
  if (train.length < cfg.min_train_rows) return null;
  const X = train.map(r => vector(r, market, 'close', cfg, s)), y = train.map(r => fitTarget(r, market, 'close', cfg));
  const fence = cfg.fence || 1e6;
  const model = Ridge.fit({ X, y, lambda, start: s.map(() => 0), min: s.map(() => -fence), max: s.map(() => fence) });
  model.spec = s; model.market = market; model.n = train.length; return model;
}
function predictRidge(model, row, mode, cfg) { return Ridge.predict(model, vector(row, model.market, mode, cfg, model.spec)); }
function fitMlp(rows, market, season, ridge, decay, cfg) {
  const train = trainingRows(rows, market, season, cfg); if (train.length < cfg.min_train_rows || !ridge) return null;
  const X = train.map(r => vector(r, market, 'close', cfg)), y = train.map(r => [fitTarget(r, market, 'close', cfg)]);
  const base = train.map(r => [predictRidge(ridge, r, 'close', cfg)]);
  return MLP.train({ X, y, ridge: base, seasons: train.map(r => r.season), config: cfg.mlp, seeds: cfg.mlp.seeds, weightDecay: decay });
}
function predictMlp(model, row, market, mode, cfg, ridgeRaw) { return model ? MLP.predict(model, vector(row, market, mode, cfg), [ridgeRaw])[0] : ridgeRaw; }

// ---------- tuning (tuning seasons only; frozen before test seasons are scored) ----------
function mse(pairs) { return mean(pairs.map(p => (p[0] - p[1]) ** 2)); }
function tune(rows, cfg) {
  const market = cfg.main_market, ridgeGrid = [];
  for (const lambda of cfg.ridge_lambda) {
    const pairs = [];
    for (const season of cfg.tune_seasons) { const m = fitRidge(rows, market, season, lambda, cfg); if (!m) continue; for (const r of rows.filter(x => x.season === season && x.completed)) { const t = target(r, market, 'close', cfg); if (finite(t)) pairs.push([predictRidge(m, r, 'close', cfg), t]); } }
    ridgeGrid.push({ lambda, n: pairs.length, mse: mse(pairs) });
  }
  const chosen = ridgeGrid.filter(g => finite(g.mse)).sort((a, b) => a.mse - b.mse || b.lambda - a.lambda)[0];
  if (!chosen) throw new Error('No tuning data. Check tune_seasons and train_start.');
  const mlpGrid = [];
  for (const decay of cfg.mlp_weight_decay) {
    const pairs = [];
    for (const season of cfg.tune_seasons) { const rg = fitRidge(rows, market, season, chosen.lambda, cfg); const m = fitMlp(rows, market, season, rg, decay, cfg); if (!m) continue; for (const r of rows.filter(x => x.season === season && x.completed)) { const t = target(r, market, 'close', cfg); if (finite(t)) pairs.push([predictMlp(m, r, market, 'close', cfg, predictRidge(rg, r, 'close', cfg)), t]); } }
    mlpGrid.push({ decay, n: pairs.length, mse: mse(pairs) });
  }
  const chosenMlp = mlpGrid.filter(g => finite(g.mse)).sort((a, b) => a.mse - b.mse || b.decay - a.decay)[0] || { decay: cfg.mlp_weight_decay[cfg.mlp_weight_decay.length - 1] };
  return { ridgeGrid, mlpGrid, settings: { lambda: chosen.lambda, decay: chosenMlp.decay } };
}

// ---------- walk-forward ----------
function isolation(rows, season) {
  const train = rows.filter(r => r.completed && r.season < season).map(r => Date.parse(r.date)).filter(finite);
  const test = rows.filter(r => r.season === season).map(r => Date.parse(r.date)).filter(finite);
  return { season, maxTrain: train.length ? new Date(Math.max(...train)).toISOString() : null, minTest: test.length ? new Date(Math.min(...test)).toISOString() : null, isolated: !train.length || !test.length || Math.max(...train) < Math.min(...test) };
}
function seasonsToScore(cfg) { const out = []; for (let s = cfg.test_start; s <= cfg.test_end; s++) out.push(s); for (const s of cfg.holdout || []) if (!out.includes(s)) out.push(s); return out; }
function walkForward(rows, cfg, settings, log = () => {}) {
  const predictions = [], fits = {}, checks = [];
  for (const season of seasonsToScore(cfg)) {
    const check = isolation(rows, season); checks.push(check); if (!check.isolated) throw new Error('Walk-forward leakage at season ' + season);
    const fit = {};
    for (const market of Object.keys(cfg.markets)) { const ridge = fitRidge(rows, market, season, settings.lambda, cfg); fit[market] = { ridge, mlp: ridge ? fitMlp(rows, market, season, ridge, settings.decay, cfg) : null }; }
    fits[season] = fit; log('  fitted ' + season);
    for (const r of rows.filter(x => x.season === season && x.completed)) for (const mode of ['close', 'open']) {
      const p = { id: r.id, season, block: r.block, mode, row: r };
      let any = false;
      for (const market of Object.keys(cfg.markets)) {
        const f = fit[market]; if (!f.ridge || !finite(baseline(r, market, mode, cfg))) continue;
        const raw = predictRidge(f.ridge, r, mode, cfg);
        p['ridge_' + market] = clip(raw, market, cfg); p['mlp_' + market] = clip(predictMlp(f.mlp, r, market, mode, cfg, raw), market, cfg);
        p['target_' + market] = target(r, market, mode, cfg); if (mode === 'open') p['move_' + market] = lineMove(r, market, cfg); any = true;
      }
      if (any) predictions.push(p);
    }
  }
  return { predictions, fits, checks };
}

// ---------- bets ----------
function chooseSide(market, correction, cfg) { const m = cfg.markets[market]; if (!finite(correction) || Math.abs(correction) < m.threshold) return null; return correction > 0 ? 'home' : 'away'; }
function settle(row, market, side, mode, cfg) {
  const m = row.markets[market], type = cfg.markets[market].type, line = baseline(row, market, mode, cfg);
  if (type === 'ml') { if (!finite(m.outcome)) return 'push'; const won = side === 'home' ? m.outcome === 1 : m.outcome === 0; return won ? 'win' : 'loss'; }
  if (type === 'total') { const d = m.actual - line; if (d === 0) return 'push'; return (side === 'home' ? d > 0 : d < 0) ? 'win' : 'loss'; }
  const d = m.margin + line; if (d === 0) return 'push'; return (side === 'home' ? d > 0 : d < 0) ? 'win' : 'loss';
}
function price(row, market, side, mode, cfg) {
  const m = row.markets[market], type = cfg.markets[market].type, pre = mode === 'open' ? 'open_' : 'close_';
  if (type === 'ml') return side === 'home' ? m[pre + 'price_home'] : m[pre + 'price_away'];
  const key = type === 'total' ? (side === 'home' ? 'price_over' : 'price_under') : (side === 'home' ? 'price_home' : 'price_away');
  return finite(m[pre + key]) ? m[pre + key] : cfg.default_price;
}
// Line move from open to close toward the home side / the over (ml in probability points x100). A positive slope of this
// on the at-open correction means the market later moved the way the model leaned: continuous CLV, every game counts.
function lineMove(row, market, cfg) {
  const m = row.markets[market], type = cfg.markets[market].type;
  if (type === 'ml') return finite(m.open_p) && finite(m.close_p) ? 100 * (m.close_p - m.open_p) : NaN;
  if (!finite(m.open) || !finite(m.close)) return NaN;
  return type === 'total' ? m.close - m.open : m.open - m.close;
}
// CLV: how much better the bet's number was than the close. ml in probability points (x100), totals/spreads in points.
function clv(row, market, side, cfg) {
  const m = row.markets[market], type = cfg.markets[market].type;
  if (type === 'ml') { if (!finite(m.open_p) || !finite(m.close_p)) return NaN; const d = m.close_p - m.open_p; return 100 * (side === 'home' ? d : -d); }
  if (!finite(m.open) || !finite(m.close)) return NaN;
  if (type === 'total') return side === 'home' ? m.close - m.open : m.open - m.close; // over: close higher than our number
  return side === 'home' ? m.open - m.close : m.close - m.open; // home spread: our +3 vs close +1 = +2
}
function bets(predictions, model, market, cfg) {
  const out = [];
  for (const p of predictions) {
    const c = p[model + '_' + market], side = chooseSide(market, c, cfg); if (!side) continue;
    const result = settle(p.row, market, side, p.mode, cfg), odds = price(p.row, market, side, p.mode, cfg);
    out.push({ id: p.id, season: p.season, block: p.block, mode: p.mode, model, market, side, line: baseline(p.row, market, p.mode, cfg), correction: c, odds, result, profit: unitProfit(odds, result), clv: p.mode === 'open' ? clv(p.row, market, side, cfg) : NaN });
  }
  return out;
}

// ---------- statistics ----------
function slope(rows, x, y) { const pairs = rows.map(r => [r[x], r[y]]).filter(p => finite(p[0]) && finite(p[1])); if (pairs.length < 3) return NaN; const mx = mean(pairs.map(p => p[0])), my = mean(pairs.map(p => p[1])), den = pairs.reduce((s, p) => s + (p[0] - mx) ** 2, 0); return den ? pairs.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / den : NaN; }
function blockBootstrap(rows, statistic, cfg, seed) {
  const blocks = new Map(); for (const r of rows) { if (!blocks.has(r.block)) blocks.set(r.block, []); blocks.get(r.block).push(r); }
  const values = [...blocks.values()], rng = mulberry32(seed == null ? cfg.seed : seed), est = [];
  if (!values.length) return { estimate: NaN, lo: NaN, hi: NaN, p: NaN, n: 0 };
  for (let k = 0; k < cfg.bootstrap; k++) { const sample = []; for (let b = 0; b < values.length; b++) sample.push(...values[Math.floor(rng() * values.length)]); est.push(statistic(sample)); }
  const clean = est.filter(finite);
  return { estimate: statistic(rows), lo: quantile(clean, 0.025), hi: quantile(clean, 0.975), p: (clean.filter(v => v <= 0).length + 1) / (clean.length + 1), n: rows.length };
}
function holm(tests, alpha) {
  const sorted = tests.map((t, i) => ({ ...t, i })).filter(t => finite(t.rawP)).sort((a, b) => a.rawP - b.rawP), m = sorted.length; let prev = 0, ok = true;
  for (let k = 0; k < m; k++) { const t = sorted[k]; t.holmP = Math.max(prev, Math.min(1, (m - k) * t.rawP)); prev = t.holmP; t.pass = ok && t.rawP <= alpha / (m - k); if (!t.pass) ok = false; }
  const byIndex = new Map(sorted.map(t => [t.i, t]));
  return tests.map((t, i) => byIndex.has(i) ? (({ i: _i, ...rest }) => rest)(byIndex.get(i)) : { ...t, holmP: NaN, pass: false });
}
function testRows(predictions, cfg, mode) { return predictions.filter(p => p.mode === mode && p.season >= cfg.test_start && p.season <= cfg.test_end); }
function hasOpeners(predictions, cfg, market) { return testRows(predictions, cfg, 'open').some(p => finite(p['ridge_' + market])); }
function headlineTests(predictions, cfg) {
  const tests = [], close = testRows(predictions, cfg, 'close'), open = testRows(predictions, cfg, 'open');
  for (const market of Object.keys(cfg.markets)) for (const model of ['ridge', 'mlp']) {
    const s = blockBootstrap(close, rows => slope(rows, model + '_' + market, 'target_' + market), cfg);
    tests.push({ id: 'H' + (tests.length + 1), market, model, endpoint: 'closing slope', estimate: s.estimate, lo: s.lo, hi: s.hi, rawP: s.p, n: close.filter(p => finite(p[model + '_' + market]) && finite(p['target_' + market])).length });
    if (hasOpeners(predictions, cfg, market)) {
      const c = blockBootstrap(open, rows => slope(rows, model + '_' + market, 'move_' + market), cfg);
      tests.push({ id: 'H' + (tests.length + 1), market, model, endpoint: 'open-to-close move slope', estimate: c.estimate, lo: c.lo, hi: c.hi, rawP: c.p, n: open.filter(p => finite(p[model + '_' + market]) && finite(p['move_' + market])).length });
    }
  }
  return holm(tests, cfg.alpha);
}
function pairedError(predictions, a, b, market, cfg) {
  const rows = testRows(predictions, cfg, 'close').filter(p => finite(p[a + '_' + market]) && finite(p[b + '_' + market]) && finite(p['target_' + market])).map(p => ({ block: p.block, gain: (p[b + '_' + market] - p['target_' + market]) ** 2 - (p[a + '_' + market] - p['target_' + market]) ** 2 }));
  return blockBootstrap(rows, s => mean(s.map(x => x.gain)), cfg);
}
// Pre-registered go-live (paper) rule, also written in the prior JSON: the selected model (ridge unless the MLP's squared
// error is significantly lower) must pass at least one Holm-adjusted headline test for that market, and none of its
// headline estimates for that market may be <= 0.
function verdicts(predictions, tests, cfg) {
  const out = {};
  for (const market of Object.keys(cfg.markets)) {
    const mlpVsRidge = pairedError(predictions, 'mlp', 'ridge', market, cfg), selected = mlpVsRidge.lo > 0 ? 'mlp' : 'ridge';
    const own = tests.filter(t => t.market === market && t.model === selected), live = own.some(t => t.pass) && own.every(t => finite(t.estimate) && t.estimate > 0);
    out[market] = { selected, live, mlpVsRidge, verdict: live ? selected + ' passes: paper-track as a live model' : 'no proven edge over the line: shadow-log only' };
  }
  return out;
}
function exploration(predictions, cfg) {
  const rows = [], seasons = [];
  for (const market of Object.keys(cfg.markets)) for (const model of ['ridge', 'mlp']) for (const mode of ['close', 'open']) {
    const scored = predictions.filter(p => p.mode === mode && p.season >= cfg.test_start && p.season <= cfg.test_end), b = bets(scored, model, market, cfg).filter(x => finite(x.profit));
    if (!b.length) continue;
    const roi = blockBootstrap(b, s => mean(s.map(x => x.profit)), cfg), c = mode === 'open' ? blockBootstrap(b.filter(x => finite(x.clv)), s => mean(s.map(x => x.clv)), cfg) : null;
    rows.push({ market, model, mode, bets: b.length, winRate: mean(b.map(x => x.result === 'win' ? 1 : x.result === 'loss' ? 0 : NaN)), roi, clv: c });
  }
  for (const season of seasonsToScore(cfg)) for (const market of Object.keys(cfg.markets)) for (const model of ['ridge', 'mlp']) {
    const close = predictions.filter(p => p.mode === 'close' && p.season === season), b = bets(close, model, market, cfg).filter(x => finite(x.profit));
    const open = predictions.filter(p => p.mode === 'open' && p.season === season), bo = bets(open, model, market, cfg).filter(x => finite(x.clv));
    seasons.push({ season, holdout: (cfg.holdout || []).includes(season), market, model, games: close.filter(p => finite(p['target_' + market])).length, slope: slope(close, model + '_' + market, 'target_' + market), bets: b.length, roi: mean(b.map(x => x.profit)), openBets: bo.length, clv: mean(bo.map(x => x.clv)) });
  }
  return { rows, seasons };
}
function holdoutSummary(predictions, cfg) {
  const hs = cfg.holdout || [], out = [];
  if (!hs.length) return out;
  for (const market of Object.keys(cfg.markets)) for (const model of ['ridge', 'mlp']) {
    const close = predictions.filter(p => p.mode === 'close' && hs.includes(p.season)), open = predictions.filter(p => p.mode === 'open' && hs.includes(p.season));
    const s = blockBootstrap(close, rows => slope(rows, model + '_' + market, 'target_' + market), cfg), b = bets(close, model, market, cfg).filter(x => finite(x.profit)), bo = bets(open, model, market, cfg).filter(x => finite(x.clv));
    out.push({ market, model, slope: s, bets: b.length, roi: mean(b.map(x => x.profit)), openBets: bo.length, clv: mean(bo.map(x => x.clv)) });
  }
  return out;
}
function ablations(rows, cfg, settings) {
  const out = [];
  for (const [group, names] of Object.entries(cfg.groups || {})) for (const market of Object.keys(cfg.markets)) {
    const preds = [];
    for (let season = cfg.test_start; season <= cfg.test_end; season++) { const m = fitRidge(rows, market, season, settings.lambda, cfg, new Set(names)); if (!m) continue; for (const r of rows.filter(x => x.season === season && x.completed)) { const t = target(r, market, 'close', cfg); if (finite(t)) preds.push({ block: r.block, x: clip(predictRidge(m, r, 'close', cfg), market, cfg), y: t }); } }
    out.push({ market, dropped: group, n: preds.length, slope: blockBootstrap(preds, s => slope(s, 'x', 'y'), cfg) });
  }
  return out;
}
function coverage(rows, cfg) {
  const by = new Map();
  for (const r of rows) { const s = by.get(r.season) || { season: r.season, games: 0, completed: 0 }; s.games++; if (r.completed) s.completed++; for (const market of Object.keys(cfg.markets)) { const m = r.markets[market]; if (!m) continue; const t = cfg.markets[market].type, close = t === 'ml' ? m.close_p : m.close, open = t === 'ml' ? m.open_p : m.open; if (finite(close)) s[market + '_close'] = (s[market + '_close'] || 0) + 1; if (finite(open)) s[market + '_open'] = (s[market + '_open'] || 0) + 1; } by.set(r.season, s); }
  return [...by.values()].sort((a, b) => a.season - b.season);
}

// Data check before any verdict: the closing line must actually predict the result (slope of result on the line near 1).
// A slope under 0.5 means the lines and results don't belong together (misaligned rows, wrong signs): no model is judged.
function marketSanity(rows, cfg) {
  const out = {};
  for (const market of Object.keys(cfg.markets)) {
    const type = cfg.markets[market].type, pairs = [];
    for (const r of rows) { const m = r.markets[market]; if (!r.completed || !m) continue; const x = type === 'ml' ? m.close_p : type === 'spread' ? -m.close : m.close, y = type === 'ml' ? m.outcome : type === 'spread' ? m.margin : m.actual; if (finite(x) && finite(y)) pairs.push({ x, y }); }
    const sl = slope(pairs, 'x', 'y'); out[market] = { n: pairs.length, slope: sl, ok: finite(sl) && sl >= 0.5 };
  }
  return out;
}

// ---------- weights for live paper tracking ----------
function weightsFile(league) { return path.join(RESULT_DIR, league + '-v6.3-weights.json'); }
function latestFit(rows, cfg, settings) {
  const season = Math.max(...rows.filter(r => r.completed).map(r => r.season)) + 1, out = {};
  for (const market of Object.keys(cfg.markets)) { const ridge = fitRidge(rows, market, season, settings.lambda, cfg); out[market] = { ridge: ridge && { spec: ridge.spec, weights: ridge.weights, n: ridge.n }, mlp: ridge ? fitMlp(rows, market, season, ridge, settings.decay, cfg) : null }; }
  return { through_season: season - 1, markets: out };
}
function writeWeights(league, fit, settings, sha, verdict, extra = {}) {
  let old = null; try { old = JSON.parse(fs.readFileSync(weightsFile(league), 'utf8')); } catch (_) {}
  const selected = verdict ? Object.fromEntries(Object.entries(verdict).map(([m, v]) => [m, { model: v.selected, live: v.live }])) : old && old.selected || {};
  const payload = { model: 'league-v6.3', league, prior_sha256: sha, fitted_at: new Date().toISOString(), through_season: fit.through_season, settings, selected, markets: fit.markets, ...extra };
  fs.mkdirSync(RESULT_DIR, { recursive: true }); fs.writeFileSync(weightsFile(league), JSON.stringify(payload) + '\n'); return payload;
}
// Correction for one live row (same feature format as the builder's rows), used by tools/paper-league.js.
function liveCorrection(weights, row, market, mode, cfg) {
  const fit = weights.markets[market]; if (!fit || !fit.ridge) return NaN;
  const raw = Ridge.predict({ weights: fit.ridge.weights }, vector(row, market, mode, cfg, fit.ridge.spec));
  const model = (weights.selected[market] || {}).model || 'ridge';
  return clip(model === 'mlp' && fit.mlp ? predictMlp(fit.mlp, row, market, mode, cfg, raw) : raw, market, cfg);
}

// ---------- report ----------
function f3(v) { return finite(v) ? v.toFixed(3) : 'n/a'; }
function pct(v) { return finite(v) ? (100 * v).toFixed(1) + '%' : 'n/a'; }
function unit(cfg, market) { return cfg.markets[market].type === 'ml' ? 'prob pts' : cfg.markets[market].unit || 'pts'; }
function reportText(rep, cfg) {
  const L = ['=== ' + rep.league.toUpperCase() + ' v6.3 MARKET-PLUS RESEARCH ===', 'PRIOR SHA-256: ' + rep.prior_sha256, 'Data: ' + (cfg.data_note || ''), 'Research and paper only. Holdout seasons (' + (cfg.holdout || []).join(', ') + ') never affect choices or headline tests.', ''];
  L.push('Walk-forward isolation: ' + rep.isolation.every(c => c.isolated));
  L.push('Data check (slope of result on the closing line, should be near 1): ' + Object.entries(rep.sanity).map(([m, c]) => m + ' ' + f3(c.slope) + ' over ' + c.n + (c.ok ? ' ok' : ' FAILED')).join(', '), '', 'Coverage by season (close / open lines):');
  for (const s of rep.coverage) L.push('  ' + s.season + ': ' + s.games + ' games, ' + Object.keys(cfg.markets).map(m => m + ' ' + (s[m + '_close'] || 0) + '/' + (s[m + '_open'] || 0)).join(', '));
  L.push('', 'Tuning on ' + cfg.tune_seasons.join(', ') + ' (' + cfg.main_market + ' MSE):');
  for (const g of rep.tuning.ridgeGrid) L.push('  lambda ' + g.lambda + ': n=' + g.n + ' MSE ' + (finite(g.mse) ? g.mse.toFixed(5) : 'n/a'));
  for (const g of rep.tuning.mlpGrid) L.push('  MLP decay ' + g.decay + ': n=' + g.n + ' MSE ' + (finite(g.mse) ? g.mse.toFixed(5) : 'n/a'));
  L.push('Chosen: lambda ' + rep.settings.lambda + ', MLP decay ' + rep.settings.decay, '', 'Headline tests ' + cfg.test_start + '-' + cfg.test_end + ' (one-sided, week-block bootstrap ' + cfg.bootstrap + ', Holm across all ' + rep.tests.length + '):');
  for (const t of rep.tests) L.push('  ' + t.id + ' ' + t.market + ' ' + t.model + ' ' + t.endpoint + ': ' + f3(t.estimate) + ' (' + f3(t.lo) + ' to ' + f3(t.hi) + ') ' + 'slope' + ', n=' + t.n + ', raw p=' + f3(t.rawP) + ', Holm p=' + f3(t.holmP) + ' ' + (t.pass ? 'PASS' : 'FAIL'));
  L.push('', 'MLP vs ridge (squared-error gain, positive favors MLP):');
  for (const [m, v] of Object.entries(rep.verdicts)) L.push('  ' + m + ': ' + f3(v.mlpVsRidge.estimate) + ' (' + f3(v.mlpVsRidge.lo) + ' to ' + f3(v.mlpVsRidge.hi) + ') -> ' + v.selected);
  L.push('', 'EXPLORATION: edge-only bets, ROI at the bet price (' + cfg.test_start + '-' + cfg.test_end + '):');
  for (const r of rep.exploration.rows) L.push('  ' + r.market + ' ' + r.model + ' at ' + r.mode + ': ' + r.bets + ' bets, win ' + pct(r.winRate) + ', ROI ' + pct(r.roi.estimate) + ' (' + pct(r.roi.lo) + ' to ' + pct(r.roi.hi) + ')' + (r.roi.lo <= 0 ? ' not proven' : '') + (r.clv ? ', CLV ' + f3(r.clv.estimate) + ' ' + unit(cfg, r.market) + ' (' + f3(r.clv.lo) + ' to ' + f3(r.clv.hi) + ')' : ''));
  if (rep.holdout.length) { L.push('', 'HOLDOUT (' + cfg.holdout.join(', ') + '), never used for choices:'); for (const h of rep.holdout) L.push('  ' + h.market + ' ' + h.model + ': slope ' + f3(h.slope.estimate) + ' (' + f3(h.slope.lo) + ' to ' + f3(h.slope.hi) + '), close bets ' + h.bets + ' ROI ' + pct(h.roi) + ', open bets ' + h.openBets + ' CLV ' + f3(h.clv)); }
  if (rep.ablations.length) { L.push('', 'EXPLORATION: drop-one-group ridge slopes:'); for (const a of rep.ablations) L.push('  ' + a.market + ' minus ' + a.dropped + ': ' + f3(a.slope.estimate) + ' (' + f3(a.slope.lo) + ' to ' + f3(a.slope.hi) + '), n=' + a.n); }
  L.push('', 'EXPLORATION: by season (market model games slope bets ROI openBets CLV):');
  for (const s of rep.exploration.seasons) L.push('  ' + s.season + (s.holdout ? '*' : '') + ' ' + s.market + ' ' + s.model + ' ' + s.games + ' ' + f3(s.slope) + ' ' + s.bets + ' ' + pct(s.roi) + ' ' + s.openBets + ' ' + f3(s.clv));
  L.push('', 'Latest ridge weights (fit on every finished game, through ' + rep.latest.through_season + '):');
  for (const [m, f] of Object.entries(rep.latest.markets)) if (f.ridge) L.push('  ' + m + ': ' + f.ridge.spec.map((s, i) => s.name + ' ' + f.ridge.weights[i].toFixed(4)).join(', '));
  L.push('');
  for (const [m, v] of Object.entries(rep.verdicts)) L.push('VERDICT ' + m + ': ' + v.verdict);
  return L.join('\n');
}

function parseArgs(argv) { const a = { league: null, refitOnly: false, quiet: false }; for (let i = 2; i < argv.length; i++) { if (argv[i] === '--league') a.league = argv[++i]; else if (argv[i] === '--refit-only') a.refitOnly = true; else if (argv[i] === '--quiet') a.quiet = true; else throw new Error('Unknown argument ' + argv[i]); } if (!a.league) throw new Error('Pass --league <cfb|nhl|mlb|cbb|mma>'); return a; }

function run(league, opts = {}) {
  const { prior } = loadPrior(), cfg = leagueConfig(prior, league), sha256 = leagueSha(prior, league), data = loadRows(league), rows = data.rows.filter(r => r.season >= cfg.train_start);
  const log = opts.quiet ? () => {} : m => console.error(m);
  if (opts.refitOnly) {
    const old = JSON.parse(fs.readFileSync(weightsFile(league), 'utf8'));
    const fit = latestFit(rows, cfg, old.settings), w = writeWeights(league, fit, old.settings, sha256, null);
    console.log('PRIOR SHA-256: ' + sha256 + '\nRefit only: ' + weightsFile(league) + ' through season ' + w.through_season); return w;
  }
  log(league + ': ' + rows.length + ' rows; tuning');
  const sanity = marketSanity(rows, cfg);
  const tuning = tune(rows, cfg), walked = walkForward(rows, cfg, tuning.settings, log), tests = headlineTests(walked.predictions, cfg), verdict = verdicts(walked.predictions, tests, cfg);
  for (const [market, check] of Object.entries(sanity)) if (!check.ok) verdict[market] = { ...verdict[market], live: false, verdict: 'DATA FAILED: the closing line does not predict results (slope ' + f3(check.slope) + '); lines and results are misaligned, so no result here counts' };
  log('  tests done; final fit');
  const latest = latestFit(rows, cfg, tuning.settings);
  writeWeights(league, latest, tuning.settings, sha256, verdict);
  const rep = { league, model: 'league-v6.3', generated_at: new Date().toISOString(), prior_sha256: sha256, built_at: data.built_at, sanity, isolation: walked.checks, coverage: coverage(rows, cfg), tuning, settings: tuning.settings, tests, verdicts: verdict, exploration: exploration(walked.predictions, cfg), holdout: holdoutSummary(walked.predictions, cfg), ablations: ablations(rows, cfg, tuning.settings), latest };
  const text = reportText(rep, cfg);
  fs.mkdirSync(RESULT_DIR, { recursive: true });
  fs.writeFileSync(path.join(RESULT_DIR, league + '-v6.3.md'), '# ' + league.toUpperCase() + ' v6.3\n\n```text\n' + text + '\n```\n');
  const slim = { ...rep, latest: { through_season: latest.through_season } };
  fs.writeFileSync(path.join(RESULT_DIR, league + '-v6.3.json'), JSON.stringify(slim, (k, v) => typeof v === 'number' && !isFinite(v) ? null : v, 1) + '\n');
  const allBets = Object.keys(cfg.markets).flatMap(m => ['ridge', 'mlp'].flatMap(model => bets(walked.predictions, model, m, cfg)));
  const cols = ['id', 'season', 'mode', 'model', 'market', 'side', 'line', 'correction', 'odds', 'result', 'profit', 'clv'];
  fs.writeFileSync(path.join(RESULT_DIR, league + '-v6.3-bets.csv'), cols.join(',') + '\n' + allBets.map(b => cols.map(c => finite(b[c]) ? +b[c].toFixed(5) : b[c] == null || (typeof b[c] === 'number') ? '' : b[c]).join(',')).join('\n') + '\n');
  console.log(text);
  return rep;
}

module.exports = { mulberry32, marketSanity, leagueSha, finite, implied, noVig, decimalToAmerican, unitProfit, logit, loadPrior, leagueConfig, loadRows, featureFile, baseline, target, vector, spec, fitRidge, predictRidge, fitMlp, tune, walkForward, bets, settle, clv, slope, blockBootstrap, holm, headlineTests, verdicts, weightsFile, liveCorrection, isolation, run };

if (require.main === module) { try { const a = parseArgs(process.argv); run(a.league, a); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
