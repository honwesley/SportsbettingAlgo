#!/usr/bin/env node
// Daily paper-only tracking for NFL v6.3 against frozen v6.2. Never places or recommends a real bet.
// Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node tools/paper-nfl.js --dry-run
//   node tools/paper-nfl.js
//   node tools/paper-nfl.js --report
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const C = require('../model/build/common.js');
const V5 = require('../model/backtesting/v5-current-model.js');
const V6 = require('../model/backtesting/v6-elo-model.js');
const M61 = require('../model/backtesting/v6.1-market-plus.js');
const Confirm = require('../model/backtesting/v6.2-confirm.js');
const V63 = require('../model/backtesting/nfl-v6.3.js');
const MLP = require('../model/ml/mlp.js');
const Paper62 = require('./paper-v62.js');
const Pregame = require('./pregame-lines.js');

function option(name, fallback) { const index = process.argv.indexOf('--' + name); return index >= 0 && process.argv[index + 1] && !process.argv[index + 1].startsWith('--') ? process.argv[index + 1] : fallback; }
const LOG_FILE = path.resolve(option('file', path.join(ROOT, 'Logs', 'paper-nfl.jsonl')));
const PREGAME_DIR = path.resolve(option('pregame-lines-dir', path.join(ROOT, 'PregameOdds')));
const WEIGHTS_FILE = path.resolve(option('weights', path.join(ROOT, 'model', 'backtesting', 'results', 'nfl-v6.3-weights.json')));

function readLog(file = LOG_FILE) { try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(JSON.parse); } catch (error) { if (error.code === 'ENOENT') return []; throw error; } }
function key(row) { return [row.sp, row.gid, row.model, row.market].join(':'); }
function appendUnique(file, rows, dryRun = false) {
  const seen = new Set(readLog(file).map(key)), added = [];
  for (const row of rows) { const id = key(row); if (seen.has(id)) continue; if (!dryRun) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, JSON.stringify(row) + '\n'); } seen.add(id); added.push(row); }
  return added;
}

function lineMaps(dir = PREGAME_DIR) {
  const rows = Pregame.readRows(dir).filter(row => row.sp === 'nfl'), first = new Map(), last = new Map();
  for (const row of rows) { const id = 'nfl:' + row.gid; if (!first.has(id)) first.set(id, row); last.set(id, row); }
  return { rows, first, last };
}

function ridgeModel(weights, prior, market) { return { weights: weights.ridge[market].map(row => row.weight), spec: prior[market], market }; }
function probability(market, correction, line, prior) { const sd = prior.fixed_rules.residual_sd_fallback[market]; return market === 'total' ? M61.totalProbability(correction, sd, line, correction > 0 ? 'ov' : 'un') : V6.coverProbability(-line + correction, sd, line, correction > 0 ? 'spH' : 'spA'); }

async function candidates(options = {}) {
  const priorInfo = V63.loadPrior(), prior = priorInfo.prior, weights = JSON.parse(fs.readFileSync(options.weightsFile || WEIGHTS_FILE, 'utf8'));
  if (weights.prior_sha256 !== priorInfo.sha256) throw new Error('Weights use a different prior SHA-256; refit before paper tracking.');
  const games = C.readGames(path.join(C.DATA, 'clean', 'nfl', 'games.csv')), nflRows = V63.csvRows(path.join(C.DATA, 'features', 'nfl.csv'));
  const extraFile = path.join(C.DATA, 'features', 'nfl-extra-hl' + weights.selection.halfLife + '.csv'), extraRows = V63.csvRows(extraFile), joined = V63.joinRows(games, nflRows, extraRows);
  const current = Math.max(...games.map(game => game.season).filter(Number.isFinite)), means = V63.trainingMeans(joined, current), lines = lineMaps(options.pregameDir || PREGAME_DIR), ids = Confirm.nflEspnMap().byGame;
  const ridge = { total: ridgeModel(weights, prior, 'total'), spread: ridgeModel(weights, prior, 'spread') }, mlp = MLP.deserialize(weights.mlp), output = [];
  const firstLatest = new Map(lines.first);
  const previousQb = await Confirm.loadPreviousQbFeatures(games);
  const v62 = new Map(Paper62.paperCandidates('nfl', games, nflRows, firstLatest, previousQb).map(row => [String(row.gid), row]));
  for (const row of joined.filter(item => item.season === current && !item.game.completed && Date.parse(item.kickoff_utc) > Date.now())) {
    const gid = ids.get(row.game_id), first = gid && lines.first.get('nfl:' + gid); if (!first || Date.parse(first.t) >= Date.parse(row.kickoff_utc)) continue;
    const totalLine = V5.num(first.tot), spreadLine = V5.num(first.sp_h), safeTotal = Number.isFinite(totalLine) ? totalLine : V63.neutralLine(prior, 'total'), safeSpread = Number.isFinite(spreadLine) ? spreadLine : V63.neutralLine(prior, 'spread');
    const rawRidge = [V63.predictRidge(ridge.total, row, safeTotal, 'open', means, prior), V63.predictRidge(ridge.spread, row, safeSpread, 'open', means, prior)];
    const mlpPrediction = MLP.predict(mlp, V63.mlpVector(row, safeTotal, safeSpread, 'open', means, prior), rawRidge);
    for (const [index, market] of ['total', 'spread'].entries()) {
      // Totals are always logged as a shadow next to v6.2 (live: false until a challenger passes), so live CLV
      // evidence builds up either way; spreads only once they pass their own tests (Claude review, Dec 14).
      const live = !!weights.selected_model[market + '_live'];
      if (market === 'spread' && !live) continue;
      const line = market === 'total' ? totalLine : spreadLine; if (!Number.isFinite(line)) continue;
      const selected = weights.selected_model[market], correction = V63.clipCorrection(selected === 'mlp' ? mlpPrediction[index] : rawRidge[index], prior), bet = V63.chooseBet(market, correction, prior);
      // Every game is logged with its correction (side null = no bet), so the live slope of result-vs-correction
      // can be measured on all games, not only the few that clear 1.8 points (Claude, Dec 14).
      output.push({ t: new Date().toISOString(), sp: 'nfl', gid: String(gid), game_id: row.game_id, model: 'v6.3-' + selected, live, market, side: bet ? bet.side : null, line, price: prior.fixed_rules.price, model_p: bet ? probability(market, correction, line, prior) : null, c: correction, prior_sha: priorInfo.sha256 });
    }
    const champion = v62.get(String(gid));
    if (champion) output.push({ t: new Date().toISOString(), sp: 'nfl', gid: String(gid), game_id: row.game_id, model: 'v6.2', market: champion.market, side: champion.side, line: champion.line, price: champion.price, model_p: champion.model_p, c: champion.c, prior_sha: priorInfo.sha256 });
  }
  return output;
}

function gameMap(dir = C.DATA) { const ids = Confirm.nflEspnMap(dir).byGame, map = new Map(); for (const game of C.readGames(path.join(dir, 'clean', 'nfl', 'games.csv'))) if (ids.has(game.game_id)) map.set(ids.get(game.game_id), game); return map; }

function settledRows(log, lines, games) {
  const output = [];
  for (const bet of log) {
    const game = games.get(String(bet.gid)); if (!game || !game.completed) continue;
    if (!bet.side) { output.push({ ...bet, season: game.season, week: game.week, result: null, close_line: NaN, clv: NaN, actual: bet.market === 'total' ? game.total_points - bet.line : game.margin_home + bet.line }); continue; }
    const before = lines.rows.filter(row => String(row.gid) === String(bet.gid) && Date.parse(row.t) < Date.parse(game.kickoff_utc)), close = before[before.length - 1], closeLine = close && V5.num(bet.market === 'total' ? close.tot : close.sp_h);
    output.push({ ...bet, season: game.season, week: game.week, result: Confirm.settleAtLine(game, bet.side, bet.line), close_line: closeLine, clv: Confirm.clvPoints(bet.market, bet.side, bet.line, closeLine) });
  }
  return output;
}

function summary(rows, model, market) {
  const bets = rows.filter(row => row.side && row.model.startsWith(model) && row.market === market), wins = bets.filter(row => row.result === 'win').length, losses = bets.filter(row => row.result === 'loss').length, pushes = bets.filter(row => row.result === 'push').length;
  const roi = V63.blockBootstrap(bets, sample => sample.reduce((sum, row) => sum + V5.unitProfit(row.price, row.result), 0) / sample.length);
  const clvRows = bets.filter(row => Number.isFinite(row.clv)), clv = V63.blockBootstrap(clvRows, sample => sample.reduce((sum, row) => sum + row.clv, 0) / sample.length);
  return { model, market, bets: bets.length, wins, losses, pushes, roi, clv };
}

function f3(value) { return Number.isFinite(value) ? value.toFixed(3) : 'n/a'; }
function pct(value) { return Number.isFinite(value) ? (100 * value).toFixed(1) + '%' : 'n/a'; }
function report(logFile = LOG_FILE, pregameDir = PREGAME_DIR) {
  const settled = settledRows(readLog(logFile), lineMaps(pregameDir), gameMap()), reports = [];
  console.log('PRIOR SHA-256: ' + V63.loadPrior().sha256);
  console.log('PAPER ONLY: NFL v6.3 versus frozen v6.2. No real bets are placed or recommended.');
  for (const market of ['total', 'spread']) for (const model of ['v6.3', 'v6.2']) {
    const row = summary(settled, model, market); reports.push(row);
    console.log(model + ' ' + market + ': ' + row.bets + ' bets, ' + row.wins + '-' + row.losses + '-' + row.pushes + '; ROI ' + pct(row.roi.estimate) + ' (' + pct(row.roi.lo) + ' to ' + pct(row.roi.hi) + '); mean CLV ' + f3(row.clv.estimate) + ' (' + f3(row.clv.lo) + ' to ' + f3(row.clv.hi) + ').');
  }
  console.log('Judgement waits for a full season; a handful of games proves nothing.'); return reports;
}

async function main() {
  if (process.argv.includes('--report')) { report(); return; }
  const dryRun = process.argv.includes('--dry-run'), rows = await candidates(), added = appendUnique(LOG_FILE, rows, dryRun);
  console.log('PRIOR SHA-256: ' + V63.loadPrior().sha256);
  console.log('PAPER ONLY: ' + (dryRun ? 'would append ' : 'appended ') + added.length + ' NFL paper observation' + (added.length === 1 ? '' : 's') + (dryRun ? '' : ' to ' + LOG_FILE) + '.');
  for (const row of added.filter(item => !item.side)) console.log(row.model + ' ' + row.market + ' no bet, correction ' + row.c.toFixed(2) + ' at ' + row.line + ' for ' + row.gid);
  for (const row of added.filter(item => item.side)) console.log(row.model + ' ' + row.market + ' ' + row.side + ' ' + row.line + ' for ' + row.gid + ' (paper only)');
}

module.exports = { readLog, key, appendUnique, lineMaps, ridgeModel, probability, candidates, gameMap, settledRows, summary, report, LOG_FILE, PREGAME_DIR, WEIGHTS_FILE };
if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
