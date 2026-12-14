#!/usr/bin/env node
// v6.2 paper tracking. This records paper observations only; it never places or recommends a real bet.
// Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/ingest/nflverse.js --from 2026 && node model/build/nfl.js && node model/features/nfl.js
//   node model/ingest/cfbd.js --from 2026 --refresh --only games,lines,advanced,ppa && node model/build/cfb.js && node model/features/cfb.js
//   node tools/paper-v62.js
//   node tools/paper-v62.js --report
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const C = require('../model/build/common.js');
const V5 = require('../model/backtesting/v5-current-model.js');
const M61 = require('../model/backtesting/v6.1-market-plus.js');
const Confirm = require('../model/backtesting/v6.2-confirm.js');
const NFL = require('../model/features/nfl.js');
const CFB = require('../model/features/cfb.js');
const Pregame = require('./pregame-lines.js');

function option(name, fallback) {
  const index = process.argv.indexOf('--' + name);
  return index >= 0 && process.argv[index + 1] && !process.argv[index + 1].startsWith('--') ? process.argv[index + 1] : fallback;
}

const PREGAME_DIR = path.resolve(option('pregame-lines-dir', path.join(ROOT, 'PregameOdds')));
const LOG_FILE = path.resolve(option('file', path.join(ROOT, 'Logs', 'paper-v62.jsonl')));

function readLog(file = LOG_FILE) {
  try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(JSON.parse); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

function betKey(row) { return [row.sp, row.gid, row.market].join(':'); }

function appendUnique(file, rows) {
  const seen = new Set(readLog(file).map(betKey));
  const added = [];
  for (const row of rows) {
    const key = betKey(row);
    if (seen.has(key)) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify(row) + '\n');
    seen.add(key); added.push(row);
  }
  return added;
}

function featureObject(row, columns) {
  const features = {};
  for (const column of columns) features[column] = Number.isFinite(V5.num(row[column])) ? V5.num(row[column]) : 0;
  return features;
}

function normalizedTeam(value) { return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

function cfbLineForGame(game, rows) {
  const kickoff = Date.parse(game.kickoff_utc), home = normalizedTeam(game.home_team), away = normalizedTeam(game.away_team);
  const timed = rows.filter(row => row.sp === 'cfb' && Math.abs(Date.parse(row.kickoff) - kickoff) <= 3 * 60 * 60 * 1000);
  const named = timed.filter(row => normalizedTeam(row.home) === home && normalizedTeam(row.away) === away);
  return named.length === 1 ? named[0] : timed.length === 1 ? timed[0] : null;
}

function cfbGameForLine(row, games) {
  const kickoff = Date.parse(row.kickoff), home = normalizedTeam(row.home), away = normalizedTeam(row.away);
  const timed = games.filter(game => Math.abs(Date.parse(game.kickoff_utc) - kickoff) <= 3 * 60 * 60 * 1000);
  const named = timed.filter(game => normalizedTeam(game.home_team) === home && normalizedTeam(game.away_team) === away);
  return named.length === 1 ? named[0] : timed.length === 1 ? timed[0] : null;
}

function paperCandidates(sport, games, featureRows, latest, previousQb = new Map()) {
  const columns = sport === 'nfl' ? NFL.FEATURE_COLUMNS : CFB.FEATURE_COLUMNS;
  const market = sport === 'nfl' ? 'total' : 'spread';
  const config = M61.CONFIG[sport], current = Math.max(...games.map(game => game.season).filter(Number.isFinite));
  const completed = M61.joinFeatures(games, featureRows, sport);
  const transformed = Confirm.atOpenRows(completed, sport, current, previousQb);
  const fit = M61.fitSeason(transformed, columns, current, config, Confirm.PREREG.model.ridge_lambda);
  if (!fit) return [];
  const model = market === 'total' ? fit.total : fit.spread, sd = market === 'total' ? fit.sdTotal : fit.sd;
  if (!model || !Number.isFinite(sd)) return [];
  const featuresById = new Map(featureRows.map(row => [row.game_id, row]));
  const idMap = sport === 'nfl' ? Confirm.nflEspnMap().byGame : null;
  const currentLines = [...latest.values()];
  const trainingMeans = Confirm.columnMeans(completed.filter(row => row.season < current),
    sport === 'nfl' ? [...NFL.GROUPS.injuries, 'ctx_wind15', 'ctx_cold32'] : []);
  const candidates = [];
  for (const game of games.filter(game => game.season === current && !game.completed)) {
    if (!Number.isFinite(Date.parse(game.kickoff_utc)) || Date.parse(game.kickoff_utc) <= Date.now()) continue;
    if (sport === 'cfb' && game.home_level !== 'fbs' && game.away_level !== 'fbs') continue;
    const lineRow = sport === 'nfl' ? latest.get('nfl:' + idMap.get(game.game_id)) : cfbLineForGame(game, currentLines);
    const espnId = lineRow && lineRow.gid, source = featuresById.get(game.game_id);
    if (!lineRow || !espnId || !source || Date.parse(lineRow.t) >= Date.parse(game.kickoff_utc)) continue;
    let row = { game_id: game.game_id, features: featureObject(source, columns) };
    if (sport === 'nfl') row = Confirm.atOpenFeatures(row, trainingMeans, sport, previousQb.get(game.game_id));
    const correction = M61.clip(M61.predictRidge(model, row.features));
    const line = V5.num(market === 'total' ? lineRow.tot : lineRow.sp_h);
    if (!Number.isFinite(line)) continue;
    const pick = Confirm.chooseFixedBet(market, correction, sd, line);
    if (pick) candidates.push({
      t: new Date().toISOString(), sp: sport, gid: String(espnId), market, side: pick.side,
      line, price: -110, model_p: pick.probability, c: correction, prereg_sha: Confirm.preregHash()
    });
  }
  return candidates;
}

function settlePaperBet(bet, game) { return Confirm.settleAtLine(game, bet.side, V5.num(bet.line)); }

function gameMaps(dir = C.DATA, lineRows = []) {
  const maps = { nfl: new Map(), cfb: new Map() };
  for (const sport of ['nfl', 'cfb']) {
    const file = path.join(dir, 'clean', sport, 'games.csv');
    if (!fs.existsSync(file)) continue;
    const games = C.readGames(file);
    if (sport === 'nfl') {
      const ids = Confirm.nflEspnMap(dir).byGame;
      for (const game of games) if (ids.has(game.game_id)) maps.nfl.set(ids.get(game.game_id), game);
    } else for (const row of lineRows.filter(item => item.sp === 'cfb')) {
      const game = cfbGameForLine(row, games);
      if (game) maps.cfb.set(String(row.gid), game);
    }
  }
  return maps;
}

function reportMarket(id, bets, games, lineRows) {
  const settled = [];
  for (const bet of bets) {
    const game = games.get(String(bet.gid));
    if (!game || !game.completed) continue;
    const beforeKickoff = lineRows.filter(row => row.sp === bet.sp && String(row.gid) === String(bet.gid) && Date.parse(row.t) < Date.parse(game.kickoff_utc));
    const close = beforeKickoff[beforeKickoff.length - 1];
    const closeLine = close && V5.num(bet.market === 'total' ? close.tot : close.sp_h);
    const result = settlePaperBet(bet, game);
    settled.push(Object.assign({}, bet, { result, close_line: closeLine, clv: Confirm.clvPoints(bet.market, bet.side, V5.num(bet.line), closeLine) }));
  }
  const wins = settled.filter(row => row.result === 'win').length;
  const losses = settled.filter(row => row.result === 'loss').length;
  const pushes = settled.filter(row => row.result === 'push').length;
  const stats = V5.betStats(settled.map(row => ({ odds: -110, result: row.result })));
  const clv = Confirm.bootstrapMean(settled.map(row => row.clv));
  return { id, bets: settled.length, wins, losses, pushes, roi: stats.roi, clv, verdict: Confirm.verdict(clv) };
}

function f3(value) { return Number.isFinite(value) ? value.toFixed(3) : 'n/a'; }
function percent(value) { return Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : 'n/a'; }

function printPaperReport(logFile = LOG_FILE, pregameDir = PREGAME_DIR, dir = C.DATA) {
  const bets = readLog(logFile), lines = Pregame.readRows(pregameDir), games = gameMaps(dir, lines);
  const reports = [
    reportMarket('nfl-totals', bets.filter(row => row.sp === 'nfl' && row.market === 'total'), games.nfl, lines),
    reportMarket('cfb-spreads', bets.filter(row => row.sp === 'cfb' && row.market === 'spread'), games.cfb, lines)
  ];
  console.log('PAPER ONLY: no real bets are placed or recommended. This measures whether the frozen model beats the line it recorded.');
  console.log('No result counts as proven live performance until the paper log has positive CLV over a full season.');
  for (const row of reports) {
    console.log(row.id + ': ' + row.bets + ' bets, ' + row.wins + '-' + row.losses + '-' + row.pushes + '; ROI ' + percent(row.roi) + '; mean CLV ' + f3(row.clv.mean) + ' pts (' + f3(row.clv.lo) + ' to ' + f3(row.clv.hi) + '); ' + row.verdict);
    console.log('PAPER ' + row.id + ': ' + row.verdict + '; mean CLV ' + f3(row.clv.mean) + ' pts (' + f3(row.clv.lo) + ' to ' + f3(row.clv.hi) + '), ' + row.bets + ' bets');
  }
  return reports;
}

async function main() {
  if (process.argv.includes('--report')) { printPaperReport(); return; }
  console.log('PAPER ONLY: this writes observations and never places or recommends a real bet.');
  console.log('PREREG SHA-256: ' + Confirm.preregHash());
  const latest = Pregame.latestLines(PREGAME_DIR), candidates = [];
  for (const sport of ['nfl', 'cfb']) {
    const gameFile = path.join(C.DATA, 'clean', sport, 'games.csv'), featureFile = path.join(C.DATA, 'features', sport + '.csv');
    if (!fs.existsSync(gameFile) || !fs.existsSync(featureFile)) continue;
    const games = C.readGames(gameFile), features = M61.parseFeatureCsv(featureFile);
    const previousQb = sport === 'nfl' ? await Confirm.loadPreviousQbFeatures(games) : new Map();
    candidates.push(...paperCandidates(sport, games, features, latest, previousQb));
  }
  const added = appendUnique(LOG_FILE, candidates);
  console.log('Appended ' + added.length + ' frozen-rule paper bet' + (added.length === 1 ? '' : 's') + ' to ' + LOG_FILE + '.');
  console.log('CLV is the primary endpoint because short-run ROI is mostly noise. Paper tracking is not proven live performance.');
}

module.exports = {
  readLog, betKey, appendUnique, featureObject, normalizedTeam, cfbLineForGame, cfbGameForLine,
  paperCandidates, settlePaperBet,
  gameMaps, reportMarket, printPaperReport, PREGAME_DIR, LOG_FILE
};

if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
