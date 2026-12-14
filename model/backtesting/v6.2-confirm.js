#!/usr/bin/env node
// v6.2 pre-registered confirmation test. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/ingest/espn-core-odds.js --sport nfl --from 2014
//   node model/backtesting/v6.2-confirm.js
//   node test/v6.2-confirm.test.js && node test/pregame-lines.test.js && node test/paper-v62.test.js
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('../build/common.js');
const ESPN = require('../ingest/espn-core-odds.js');
const V5 = require('./v5-current-model.js');
const V6 = require('./v6-elo-model.js');
const M61 = require('./v6.1-market-plus.js');
const NFL = require('../features/nfl.js');
const CFB = require('../features/cfb.js');

const PREREG = deepFreeze({
  version: 'v6.2-confirmation',
  model: {
    source: 'v6.1 all-features correction',
    ridge_lambda: 1000,
    correction_clip_points: 7,
    walk_forward: 'fit season S on seasons before S only',
    residual_sd: 'training seasons'
  },
  markets: [
    { id: 'nfl-totals', sport: 'nfl', market: 'total' },
    { id: 'cfb-spreads', sport: 'cfb', market: 'spread', level: 'fbs' }
  ],
  bet: { one_per_game_market: true, minimum_probability: 0.5538, price_american: -110 },
  primary: { endpoint: 'opening-line CLV points', interval: 0.975, bootstrap_resamples: 2000, seed: 20261214 },
  secondary: ['ROI at opening number', 'ROI at closing number', 'opening-line correction slope', 'share CLV above zero'],
  information_at_open: {
    neutralize_to_training_mean: ['NFL injuries', 'NFL recorded wind', 'NFL recorded temperature'],
    nfl_qb: 'previous game starter'
  },
  test_seasons: { nfl: [2016, 2023, 2024, 2025], cfb: [2021, 2022, 2023, 2024, 2025], fresh_holdout: 2026 },
  verdict: {
    confirmed: 'lower 97.5% bound above 0',
    consistent_but_not_proven: 'mean above 0 and interval includes 0',
    not_confirmed: 'mean 0 or below'
  }
});

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function preregCanonical() { return JSON.stringify(PREREG); }
function preregHash() { return crypto.createHash('sha256').update(preregCanonical()).digest('hex'); }

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return NaN;
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function nflEspnMap(dir = C.DATA) {
  const file = path.join(dir, 'raw', 'nflverse', 'nfl', 'all', 'games.csv');
  const byGame = new Map(), byEspn = new Map();
  if (!fs.existsSync(file)) return { byGame, byEspn };
  for (const row of C.readCsv(file)) if (row.game_id && row.espn) {
    byGame.set('nfl:' + row.game_id, String(row.espn));
    byEspn.set(String(row.espn), 'nfl:' + row.game_id);
  }
  return { byGame, byEspn };
}

function loadNflOpeners(games, dir = C.DATA) {
  const ids = nflEspnMap(dir).byGame, out = new Map();
  for (const game of games) {
    const espn = ids.get(game.game_id);
    if (!espn) continue;
    const file = path.join(dir, 'raw', 'espn-core', 'nfl', String(game.season), espn + '.json.gz');
    if (!fs.existsSync(file)) continue;
    const values = ESPN.lines(ESPN.readGz(file)).map(row => row.openTotal).filter(Number.isFinite);
    const openTotal = median(values);
    if (Number.isFinite(openTotal)) out.set(game.game_id, { open: openTotal, espn_id: espn, books: values.length });
  }
  return out;
}

function loadCfbOpeners(games, dir = C.DATA) {
  const wanted = new Map(games.map(game => [String(game.game_id).replace(/^cfb:/, ''), game]));
  const out = new Map(), seasons = [...new Set(games.map(game => game.season))];
  for (const season of seasons) {
    const file = path.join(dir, 'raw', 'cfbd', 'cfb', String(season), 'lines.json.gz');
    if (!fs.existsSync(file)) continue;
    for (const item of C.readJson(file)) {
      const game = wanted.get(String(item.id));
      if (!game) continue;
      const values = (item.lines || []).map(line => V5.num(line.spreadOpen)).filter(Number.isFinite);
      const openSpread = median(values);
      if (Number.isFinite(openSpread)) out.set(game.game_id, { open: openSpread, espn_id: String(item.id), books: values.length });
    }
  }
  return out;
}

function qbStateValue(state) {
  return state ? state.epa * state.weight / (state.weight + 20) : 0;
}

function previousQbFeatures(games, context, qbGames) {
  const sorted = [...games].sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  const lastStarter = new Map(), qbState = new Map(), output = new Map();
  const alpha = NFL.decayAlpha();
  const teamKey = (game, side) => String(game[side + '_id'] || game[side + '_team']);
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const batch = sorted.slice(i, j);
    for (const game of batch) {
      const home = lastStarter.get(teamKey(game, 'home')) || '';
      const away = lastStarter.get(teamKey(game, 'away')) || '';
      output.set(game.game_id, {
        qb_home_change: 0, qb_away_change: 0,
        qb_epa_diff: qbStateValue(qbState.get(home)) - qbStateValue(qbState.get(away)),
        home_previous_starter: home, away_previous_starter: away
      });
    }
    for (const game of batch) {
      if (game.completed !== true) continue;
      const raw = context.get(game.game_id) || {}, sourceId = String(game.game_id).replace(/^nfl:/, '');
      for (const side of ['home', 'away']) {
        const starter = raw[side + '_qb_id'] || '';
        if (!starter) continue;
        lastStarter.set(teamKey(game, side), starter);
        const played = qbGames.get(sourceId + '|' + game[side + '_team'] + '|' + starter);
        if (!played || !played.dropbacks) continue;
        const value = played.epa / played.dropbacks, old = qbState.get(starter);
        qbState.set(starter, {
          epa: old ? (1 - alpha) * old.epa + alpha * value : value,
          weight: (old ? old.weight : 0) + played.dropbacks
        });
      }
    }
    i = j;
  }
  return output;
}

async function loadPreviousQbFeatures(games, dir = C.DATA) {
  const base = path.join(dir, 'raw', 'nflverse', 'nfl');
  const raw = NFL.rawContextMap(C.readCsv(path.join(base, 'all', 'games.csv')));
  const seasons = [...new Set(games.map(game => game.season))];
  const pbp = await NFL.readPbp(base, seasons);
  return previousQbFeatures(games, raw, pbp.qb);
}

function columnMeans(rows, columns) {
  const means = {};
  for (const column of columns) {
    const values = rows.map(row => row.features[column]).filter(Number.isFinite);
    means[column] = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }
  return means;
}

function atOpenFeatures(row, means, sport, previousQb) {
  const features = Object.assign({}, row.features);
  if (sport === 'nfl') {
    for (const column of NFL.GROUPS.injuries) features[column] = means[column];
    for (const column of ['ctx_wind15', 'ctx_cold32']) features[column] = means[column];
    const previous = previousQb || {};
    features.qb_home_change = 0;
    features.qb_away_change = 0;
    features.qb_epa_diff = Number.isFinite(previous.qb_epa_diff) ? previous.qb_epa_diff : 0;
  }
  return Object.assign({}, row, { features });
}

function atOpenRows(rows, sport, season, previousQbMap = new Map()) {
  if (sport !== 'nfl') return rows.map(row => Object.assign({}, row, { features: Object.assign({}, row.features) }));
  const neutral = [...NFL.GROUPS.injuries, 'ctx_wind15', 'ctx_cold32'];
  const training = rows.filter(row => row.season < season);
  const means = columnMeans(training, neutral);
  return rows.map(row => row.season === season
    ? atOpenFeatures(row, means, sport, previousQbMap.get(row.game_id))
    : Object.assign({}, row, { features: Object.assign({}, row.features) }));
}

function correctionProbability(market, correction, sd, line, side) {
  if (market === 'total') return M61.totalProbability(correction, sd, line, side);
  const mu = -line + correction;
  return V6.coverProbability(mu, sd, line, side);
}

function chooseFixedBet(market, correction, sd, line) {
  const sides = market === 'total' ? ['ov', 'un'] : ['spH', 'spA'];
  const priced = sides.map(side => ({ side, probability: correctionProbability(market, correction, sd, line, side) }))
    .filter(row => Number.isFinite(row.probability)).sort((a, b) => b.probability - a.probability);
  return priced.length && priced[0].probability >= PREREG.bet.minimum_probability ? priced[0] : null;
}

function clvPoints(market, side, open, close) {
  if (![open, close].every(Number.isFinite)) return NaN;
  if (market === 'total') return side === 'ov' ? close - open : open - close;
  return side === 'spH' ? open - close : close - open;
}

function settleAtLine(game, side, line) {
  const copy = Object.assign({}, game, side === 'ov' || side === 'un' ? { total_line: line } : { spread_home: line });
  return V5.settle(side, copy);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function quantile(sorted, probability) {
  if (!sorted.length) return NaN;
  const x = (sorted.length - 1) * probability, lo = Math.floor(x), hi = Math.ceil(x);
  return lo === hi ? sorted[lo] : sorted[lo] * (hi - x) + sorted[hi] * (x - lo);
}

function bootstrapMean(values, opts = {}) {
  const clean = values.filter(Number.isFinite), n = clean.length;
  if (!n) return { mean: NaN, lo: NaN, hi: NaN, n: 0 };
  const reps = opts.resamples || PREREG.primary.bootstrap_resamples;
  const level = opts.level || PREREG.primary.interval;
  const rng = mulberry32(opts.seed == null ? PREREG.primary.seed : opts.seed), samples = [];
  for (let i = 0; i < reps; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += clean[(rng() * n) | 0];
    samples.push(sum / n);
  }
  samples.sort((a, b) => a - b);
  const alpha = (1 - level) / 2;
  return { mean: clean.reduce((a, b) => a + b, 0) / n, lo: quantile(samples, alpha), hi: quantile(samples, 1 - alpha), n };
}

function verdict(stats) {
  if (!Number.isFinite(stats.mean) || stats.mean <= 0) return 'not confirmed';
  if (stats.lo > 0) return 'confirmed';
  return 'consistent but not proven';
}

function signal975(rows, prediction, target) {
  const pairs = rows.map(row => ({ x: prediction(row), y: target(row) })).filter(row => Number.isFinite(row.x) && Number.isFinite(row.y));
  const n = pairs.length;
  if (n < 3) return { n, slope: NaN, lo: NaN, hi: NaN, correlation: NaN };
  const mx = pairs.reduce((s, r) => s + r.x, 0) / n, my = pairs.reduce((s, r) => s + r.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const row of pairs) { sxx += (row.x - mx) ** 2; syy += (row.y - my) ** 2; sxy += (row.x - mx) * (row.y - my); }
  if (!(sxx > 0 && syy > 0)) return { n, slope: NaN, lo: NaN, hi: NaN, correlation: NaN };
  const slope = sxy / sxx, intercept = my - slope * mx;
  let sse = 0;
  for (const row of pairs) sse += (row.y - intercept - slope * row.x) ** 2;
  const se = Math.sqrt((sse / (n - 2)) / sxx), z = 2.2414027276;
  return { n, slope, lo: slope - z * se, hi: slope + z * se, correlation: sxy / Math.sqrt(sxx * syy) };
}

function evaluatePeriod(bets, signalRows) {
  const clv = bootstrapMean(bets.map(bet => bet.clv));
  const openStats = V5.betStats(bets.map(bet => ({ odds: -110, result: bet.open_result })));
  const closeStats = V5.betStats(bets.map(bet => ({ odds: -110, result: bet.close_result })));
  return {
    bets: bets.length, clv, verdict: verdict(clv), openStats, closeStats,
    positiveClv: bets.length ? bets.filter(bet => bet.clv > 0).length / bets.length : NaN,
    slope: signal975(signalRows, row => row.correction, row => row.open_target)
  };
}

function marketConfig(sport) {
  return sport === 'nfl'
    ? { id: 'nfl-totals', market: 'total', seasons: [...PREREG.test_seasons.nfl, PREREG.test_seasons.fresh_holdout], columns: NFL.FEATURE_COLUMNS }
    : { id: 'cfb-spreads', market: 'spread', seasons: [...PREREG.test_seasons.cfb, PREREG.test_seasons.fresh_holdout], columns: CFB.FEATURE_COLUMNS };
}

function evaluateMarket(sport, rows, openers, previousQbMap = new Map()) {
  const config = M61.CONFIG[sport], fixed = marketConfig(sport), bets = [], closeBets = [], signals = [];
  for (const season of fixed.seasons) {
    const openRows = atOpenRows(rows, sport, season, previousQbMap);
    const openById = new Map(openRows.map(row => [row.game_id, row]));
    const openFit = M61.fitSeason(openRows, fixed.columns, season, config, PREREG.model.ridge_lambda);
    const closeFit = M61.fitSeason(rows, fixed.columns, season, config, PREREG.model.ridge_lambda);
    if (!openFit || !closeFit) continue;
    for (const original of rows.filter(row => row.season === season && openers.has(row.game_id))) {
      const opener = openers.get(original.game_id), atOpen = openById.get(original.game_id);
      const openModel = fixed.market === 'total' ? openFit.total : openFit.spread;
      const closeModel = fixed.market === 'total' ? closeFit.total : closeFit.spread;
      const sdOpen = fixed.market === 'total' ? openFit.sdTotal : openFit.sd;
      const sdClose = fixed.market === 'total' ? closeFit.sdTotal : closeFit.sd;
      if (!openModel || !closeModel || !Number.isFinite(sdOpen) || !Number.isFinite(sdClose)) continue;
      const correction = M61.clip(M61.predictRidge(openModel, atOpen.features));
      const closeCorrection = M61.clip(M61.predictRidge(closeModel, original.features));
      const closeLine = fixed.market === 'total' ? V5.num(original.total_line) : V5.num(original.spread_home);
      if (!Number.isFinite(closeLine)) continue;
      const openTarget = fixed.market === 'total' ? V5.num(original.total_points) - opener.open : V5.num(original.margin_home) + opener.open;
      const closeTarget = fixed.market === 'total' ? V5.num(original.total_points) - closeLine : V5.num(original.margin_home) + closeLine;
      signals.push({ game_id: original.game_id, season, correction, close_correction: closeCorrection, open_target: openTarget, close_target: closeTarget });
      const pick = chooseFixedBet(fixed.market, correction, sdOpen, opener.open);
      if (pick) bets.push({
        game_id: original.game_id, season, sport, market: fixed.market, side: pick.side,
        open_line: opener.open, close_line: closeLine, model_p: pick.probability, correction,
        clv: clvPoints(fixed.market, pick.side, opener.open, closeLine),
        open_result: settleAtLine(original, pick.side, opener.open), close_result: settleAtLine(original, pick.side, closeLine)
      });
      const closePick = chooseFixedBet(fixed.market, closeCorrection, sdClose, closeLine);
      if (closePick) closeBets.push({ game_id: original.game_id, season, side: closePick.side, model_p: closePick.probability, correction: closeCorrection });
    }
  }
  const history = bets.filter(bet => bet.season <= 2025), holdout = bets.filter(bet => bet.season === 2026);
  const historySignals = signals.filter(row => row.season <= 2025), holdoutSignals = signals.filter(row => row.season === 2026);
  return {
    id: fixed.id, sport, market: fixed.market, bets, closeBets, signals,
    periods: {
      history: evaluatePeriod(history, historySignals),
      holdout2026: evaluatePeriod(holdout, holdoutSignals),
      combined: evaluatePeriod(bets, signals)
    },
    closeVersion: {
      bets: closeBets.length,
      slope: signal975(signals, row => row.close_correction, row => row.close_target)
    }
  };
}

function openerCoverage(rows, openers, seasons) {
  return seasons.map(season => ({
    season,
    games: rows.filter(row => row.season === season).length,
    openers: rows.filter(row => row.season === season && openers.has(row.game_id)).length
  }));
}

function pct(value) { return Number.isFinite(value) ? (100 * value).toFixed(1) + '%' : 'n/a'; }
function f3(value) { return Number.isFinite(value) ? value.toFixed(3) : 'n/a'; }
function spct(value) { return Number.isFinite(value) ? (value > 0 ? '+' : '') + (100 * value).toFixed(1) + '%' : 'n/a'; }

function textReport(report) {
  const lines = [
    '=== v6.2 PRE-REGISTERED CONFIRMATION ===',
    'PREREG SHA-256: ' + report.prereg_sha,
    'Rules: all v6.1 features; ridge lambda 1000; clip +/-7; threshold 0.5538; -110; only NFL totals and FBS college spreads.',
    'Honesty: this is a confirmation test with rules fixed in advance. The verdict is reported even when it is "not confirmed".',
    'CLV is primary because it can show a signal without hundreds of bets; ROI over a few hundred bets is mostly noise.',
    'Paper tracking is not real betting. It measures whether the model beats the line it would have bet into.',
    'No result counts as proven live performance until the paper log shows positive CLV over a full season.',
    ''
  ];
  for (const market of report.markets) {
    lines.push('Opener coverage — ' + market.id + ':', '  season  games  openers  note');
    for (const row of market.coverage) lines.push('  ' + row.season + '    ' + String(row.games).padStart(5) + '   ' + String(row.openers).padStart(5) + (row.openers < 50 ? '  fewer than 50 openers; retained' : ''));
    lines.push('');
  }
  for (const market of report.markets) {
    lines.push('--- ' + market.id + ' ---');
    for (const [name, stats] of Object.entries(market.periods)) {
      const label = name === 'history' ? (market.sport === 'nfl' ? '2016 and 2023-2025' : '2021-2025') : name === 'holdout2026' ? '2026 fresh holdout' : 'combined';
      lines.push(label + ': ' + stats.verdict + '; mean CLV ' + f3(stats.clv.mean) + ' pts (' + f3(stats.clv.lo) + ' to ' + f3(stats.clv.hi) + '), n=' + stats.bets);
      lines.push('  secondary only: ROI open ' + spct(stats.openStats.roi) + '; ROI close ' + spct(stats.closeStats.roi) + '; slope ' + f3(stats.slope.slope) + ' (' + f3(stats.slope.lo) + ' to ' + f3(stats.slope.hi) + '); CLV>0 ' + pct(stats.positiveClv));
    }
    lines.push('At-open information: injuries/weather neutralized to training means; NFL QB uses previous-game starter.');
    lines.push('At-close full v6.1 features: ' + market.closeVersion.bets + ' threshold bets; closing-target slope ' + f3(market.closeVersion.slope.slope) + ' (' + f3(market.closeVersion.slope.lo) + ' to ' + f3(market.closeVersion.slope.hi) + ').', '');
  }
  for (const market of report.markets) {
    lines.push('By season — ' + market.id + ':', '  season  bets  mean CLV  ROI open  ROI close');
    for (const row of market.bySeason) lines.push('  ' + row.season + '    ' + String(row.bets).padStart(4) + '    ' + f3(row.clv.mean).padStart(8) + '  ' + spct(row.openStats.roi).padStart(8) + '  ' + spct(row.closeStats.roi).padStart(9));
    lines.push('');
  }
  for (const market of report.markets) {
    const stats = market.periods.combined;
    lines.push('CONFIRM ' + market.id + ': ' + stats.verdict + '; mean CLV ' + f3(stats.clv.mean) + ' pts (' + f3(stats.clv.lo) + ' to ' + f3(stats.clv.hi) + '), ' + stats.bets + ' bets');
  }
  return lines.join('\n');
}

function csvCell(value) { const s = value == null ? '' : String(value); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function betsCsv(markets) {
  const rows = markets.flatMap(market => market.bets.map(bet => Object.assign({ id: market.id }, bet)));
  const columns = ['id', 'game_id', 'season', 'sport', 'market', 'side', 'open_line', 'close_line', 'model_p', 'correction', 'clv', 'open_result', 'close_result'];
  return columns.join(',') + '\n' + rows.map(row => columns.map(column => csvCell(row[column])).join(',')).join('\n') + '\n';
}

function markdown(report) { return '# v6.2 confirmation\n\n```text\n' + textReport(report) + '\n```\n'; }

function writeOutputs(report) {
  const resultDir = path.join(__dirname, 'results'), dataDir = path.join(C.DATA, 'backtests');
  fs.mkdirSync(resultDir, { recursive: true }); fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(resultDir, 'v6.2-confirm.md'), markdown(report));
  fs.writeFileSync(path.join(resultDir, 'v6.2-confirm.json'), JSON.stringify(report, (key, value) => typeof value === 'number' && !Number.isFinite(value) ? null : value, 2) + '\n');
  fs.writeFileSync(path.join(dataDir, 'v6.2-confirm-bets.csv'), betsCsv(report.markets));
}

async function buildReport(dir = C.DATA) {
  const markets = [];
  const nflGames = C.readGames(path.join(dir, 'clean', 'nfl', 'games.csv'));
  const cfbGames = C.readGames(path.join(dir, 'clean', 'cfb', 'games.csv'));
  const nflRows = M61.joinFeatures(nflGames, M61.parseFeatureCsv(path.join(dir, 'features', 'nfl.csv')), 'nfl');
  const cfbRows = M61.joinFeatures(cfbGames, M61.parseFeatureCsv(path.join(dir, 'features', 'cfb.csv')), 'cfb');
  const nflOpeners = loadNflOpeners(nflRows, dir), cfbOpeners = loadCfbOpeners(cfbRows, dir);
  const previousQb = await loadPreviousQbFeatures(nflGames, dir);
  for (const item of [
    { sport: 'nfl', rows: nflRows, openers: nflOpeners, previousQb },
    { sport: 'cfb', rows: cfbRows, openers: cfbOpeners, previousQb: new Map() }
  ]) {
    const result = evaluateMarket(item.sport, item.rows, item.openers, item.previousQb);
    result.coverage = openerCoverage(item.rows, item.openers, marketConfig(item.sport).seasons);
    result.bySeason = marketConfig(item.sport).seasons.map(season => evaluatePeriod(result.bets.filter(bet => bet.season === season), result.signals.filter(row => row.season === season)));
    result.bySeason.forEach((row, index) => { row.season = marketConfig(item.sport).seasons[index]; });
    markets.push(result);
  }
  return { prereg: PREREG, prereg_sha: preregHash(), generated_at: new Date().toISOString(), markets };
}

async function main() {
  const report = await buildReport();
  console.log(textReport(report));
  writeOutputs(report);
}

module.exports = {
  PREREG, preregCanonical, preregHash, median, nflEspnMap, loadNflOpeners,
  loadCfbOpeners, previousQbFeatures, loadPreviousQbFeatures, columnMeans,
  atOpenFeatures, atOpenRows, correctionProbability, chooseFixedBet, clvPoints,
  settleAtLine, bootstrapMean, verdict, signal975, evaluatePeriod, marketConfig,
  evaluateMarket, openerCoverage, textReport, betsCsv, buildReport
};

if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
