#!/usr/bin/env node
// Paper tracking for the league v6.3 models (model/backtesting/league-v6.3.js). Never places or recommends a real bet.
// Logs EVERY upcoming game it can price, once per market, at the first line the recorder saw (PregameOdds/), with the
// model's correction. A bet is flagged only when that market passed the pre-registered go-live rule AND the correction
// clears the threshold; every other row is a shadow row, so live line-move evidence builds up either way.
//   cd ~/Documents/SportbettingAlgo
//   node tools/paper-league.js --league cfb            log upcoming college football games (bowls, playoff)
//   node tools/paper-league.js --league nhl            log upcoming NHL games (needs the NHL schedule refresh)
//   node tools/paper-league.js --league nhl --report   record, ROI, CLV and the live line-move slope
//   add --dry-run to print without writing
// Log: Logs/paper-<league>-v63.jsonl. Leagues without a live feed here: college basketball (hoopR parquet), MLB
// (no usable free lines; offseason), MMA (no edge).
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.resolve(__dirname, '..');
const C = require('../model/build/common.js');
const E = require('../model/backtesting/league-v6.3.js');
const Pregame = require('./pregame-lines.js');

function option(name, fallback) { const i = process.argv.indexOf('--' + name); return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback; }
function finite(v) { return typeof v === 'number' && isFinite(v); }
function num(v) { if (v == null || v === '') return NaN; const x = Number(v); return finite(x) ? x : NaN; }
function norm(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
const PREGAME_DIR = path.resolve(option('pregame-lines-dir', path.join(ROOT, 'PregameOdds')));
function logFile(league) { return path.resolve(option('file', path.join(ROOT, 'Logs', 'paper-' + league + '-v63.jsonl'))); }
function readLog(file) { try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(JSON.parse); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } }
function key(row) { return [row.league, row.gid, row.market].join(':'); }

// ---------- line rows ----------
function linesBySport(sp, dir = PREGAME_DIR) { const by = new Map(); for (const r of Pregame.readRows(dir).filter(r => r.sp === sp)) { if (!by.has(r.gid)) by.set(r.gid, []); by.get(r.gid).push(r); } return by; }
function matchLine(game, byGid, names) {
  const kick = Date.parse(game.kickoff), timed = [...byGid.values()].filter(rows => Math.abs(Date.parse(rows[0].kickoff) - kick) <= 3 * 3600e3);
  const named = timed.filter(rows => names(rows[0], game));
  return named.length === 1 ? named[0] : timed.length === 1 ? timed[0] : null;
}
function beforeKick(rows, kickoff) { return rows.filter(r => Date.parse(r.t) < Date.parse(kickoff)); }

// ---------- college football ----------
function cfbGames() {
  const CFB = require('../model/features/cfb-v63.js');
  const games = C.readGames(path.join(C.DATA, 'clean', 'cfb', 'games.csv')), feats = new Map(C.readCsv(path.join(C.DATA, 'features', 'cfb.csv')).map(r => [r.game_id, r]));
  return games.filter(g => (g.home_level === 'fbs' || g.away_level === 'fbs') && feats.has(g.game_id)).map(g => ({ id: g.game_id, kickoff: g.kickoff_utc, home: g.home_team, away: g.away_team, completed: g.completed, hs: g.home_score, as: g.away_score,
    row: o => CFB.rowFromGame({ ...g, spread_home: o.spread, total_line: o.total }, feats.get(g.game_id), o) }));
}
function cfbNames(line, g) { return norm(line.home) === norm(g.home) && norm(line.away) === norm(g.away); }
function cfbOpen(first) { return { spread: num(first.sp_h), total: num(first.tot) }; }

// ---------- NHL ----------
function nhlSchedule(dir = C.DATA) {
  const base = path.join(dir, 'raw', 'nhl', 'nhl'), byId = new Map();
  for (const season of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const sdir = path.join(base, season, 'schedule'); if (!fs.existsSync(sdir)) continue;
    for (const name of fs.readdirSync(sdir)) {
      let j; try { const b = fs.readFileSync(path.join(sdir, name)); j = JSON.parse((name.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString()); } catch (_) { continue; }
      for (const day of j.gameWeek || []) for (const g of day.games || []) if (g.gameType === 2 || g.gameType === 3) byId.set(g.id, { g, date: day.date });
    }
  }
  const UTAH = { UTA: 'ARI' }; // Utah took over the Coyotes' roster in 2024: one franchise history
  return [...byId.values()].map(({ g, date }) => {
    const done = /^(OFF|FINAL)$/.test(g.gameState || '') && finite(g.homeTeam.score) && finite(g.awayTeam.score);
    return { id: 'nhl:' + g.id, season: Number(String(g.season).slice(0, 4)), date, kickoff: g.startTimeUTC, home: UTAH[g.homeTeam.abbrev] || g.homeTeam.abbrev, away: UTAH[g.awayTeam.abbrev] || g.awayTeam.abbrev,
      homeNames: [g.homeTeam.commonName && g.homeTeam.commonName.default, g.homeTeam.placeName && g.homeTeam.placeName.default], awayNames: [g.awayTeam.commonName && g.awayTeam.commonName.default, g.awayTeam.placeName && g.awayTeam.placeName.default],
      hs: done ? g.homeTeam.score : NaN, as: done ? g.awayTeam.score : NaN, completed: done };
  }).sort((a, b) => a.date.localeCompare(b.date) || String(a.kickoff).localeCompare(String(b.kickoff)));
}
function nhlGames() {
  const S = require('../model/features/sbr-v63.js'), sched = nhlSchedule(), { rows } = S.buildRows(sched.map(g => ({ ...g, ml: {}, total: {} })), 'nhl'), byId = new Map(rows.map(r => [r.id, r]));
  return sched.filter(g => byId.has(g.id)).map(g => ({ ...g, row: o => { const base = byId.get(g.id), m = S.marketsFor({ ...g, ml: { close_home: o.ml_h, close_away: o.ml_a, open_home: o.ml_h, open_away: o.ml_a }, total: { close: o.total, open: o.total } }); return { ...base, markets: m }; } }));
}
function nhlNames(line, g) { const has = (text, list) => list.filter(Boolean).some(n => norm(text).includes(norm(n))); return has(line.home, g.homeNames) && has(line.away, g.awayNames); }
function nhlOpen(first) { return { ml_h: num(first.ml_h), ml_a: num(first.ml_a), total: num(first.tot) }; }

const LEAGUES = { cfb: { sp: 'cfb', games: cfbGames, names: cfbNames, open: cfbOpen }, nhl: { sp: 'nhl', games: nhlGames, names: nhlNames, open: nhlOpen } };

function lineOf(market, type, row) { const m = row.markets[market]; return type === 'ml' ? m.open_p : m.open; }
function logUpcoming(league, opts = {}) {
  const L = LEAGUES[league], { prior } = E.loadPrior(), cfg = E.leagueConfig(prior, league), sha = E.leagueSha(prior, league);
  const weights = JSON.parse(fs.readFileSync(E.weightsFile(league), 'utf8'));
  if (weights.prior_sha256 !== sha) throw new Error(league + ' weights use a different prior SHA-256; run model/backtesting/league-v6.3.js --league ' + league + ' first.');
  const now = opts.now || Date.now(), file = logFile(league), seen = new Set(readLog(file).map(key)), byGid = linesBySport(L.sp), added = [];
  for (const g of L.games().filter(x => !x.completed && Date.parse(x.kickoff) > now)) {
    const rows = matchLine(g, byGid, L.names); if (!rows) continue;
    const pre = beforeKick(rows, g.kickoff); if (!pre.length) continue;
    const first = pre[0], row = g.row(L.open(first));
    for (const market of Object.keys(cfg.markets)) {
      const type = cfg.markets[market].type, line = lineOf(market, type, row); if (!finite(line)) continue;
      const k = [league, first.gid, market].join(':'); if (seen.has(k)) continue;
      const c = E.liveCorrection(weights, row, market, 'open', cfg), sel = weights.selected[market] || {}, side = sel.live && finite(c) && Math.abs(c) >= cfg.markets[market].threshold ? (c > 0 ? 'home' : 'away') : null;
      const price = type === 'ml' ? (side === 'home' ? num(first.ml_h) : side === 'away' ? num(first.ml_a) : NaN) : type === 'total' ? (side === 'home' ? num(first.ov) : side === 'away' ? num(first.un) : NaN) : (side === 'home' ? num(first.sp_ho) : side === 'away' ? num(first.sp_ao) : NaN);
      const entry = { t: new Date(now).toISOString(), league, sp: L.sp, gid: first.gid, game_id: g.id, kickoff: g.kickoff, home: first.home, away: first.away, market, type, line: +line.toFixed(4), line_seen: first.t,
        correction: finite(c) ? +c.toFixed(4) : null, model: sel.model || 'ridge', live: !!sel.live, side, price: finite(price) ? price : side ? cfg.default_price : null, threshold: cfg.markets[market].threshold, prior_sha256: sha };
      if (!opts.dryRun) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, JSON.stringify(entry) + '\n'); }
      seen.add(k); added.push(entry);
    }
  }
  for (const e of added) console.log((opts.dryRun ? '[dry] ' : '') + e.league + ' ' + e.away + ' @ ' + e.home + ' ' + e.market + ' line ' + e.line + ' correction ' + e.correction + (e.side ? ' -> PAPER BET ' + e.side : e.live ? ' (under threshold)' : ' (shadow)'));
  console.log(league + ' v6.3 paper: ' + added.length + ' new rows' + (opts.dryRun ? ' (dry run)' : ' in ' + file));
  return added;
}

function report(league) {
  const L = LEAGUES[league], { prior } = E.loadPrior(), cfg = E.leagueConfig(prior, league), log = readLog(logFile(league)), byGid = linesBySport(L.sp), games = new Map(L.games().map(g => [g.id, g]));
  const out = { league, rows: log.length, settled: 0, bets: 0, w: 0, l: 0, p: 0, profit: 0, clv: [], moves: [] };
  for (const e of log) {
    const g = games.get(e.game_id), rows = byGid.get(e.gid) || [], pre = beforeKick(rows, e.kickoff), last = pre[pre.length - 1];
    let move = NaN;
    if (last) { const lastLine = e.type === 'ml' ? E.noVig(num(last.ml_h), num(last.ml_a)) : num(e.type === 'total' ? last.tot : last.sp_h); if (finite(lastLine)) move = e.type === 'ml' ? 100 * (lastLine - e.line) : e.type === 'total' ? lastLine - e.line : e.line - lastLine; }
    if (finite(move) && finite(e.correction)) out.moves.push([e.correction, move]);
    if (e.side && finite(move)) out.clv.push(e.side === 'home' ? move : -move);
    if (!g || !g.completed) continue; out.settled++;
    if (!e.side) continue; out.bets++;
    let result;
    if (e.type === 'ml') result = (g.hs > g.as) === (e.side === 'home') ? 'win' : 'loss';
    else { const d = e.type === 'total' ? g.hs + g.as - e.line : g.hs - g.as + e.line; result = d === 0 ? 'push' : (e.side === 'home' ? d > 0 : d < 0) ? 'win' : 'loss'; }
    out[result[0]]++; out.profit += E.unitProfit(e.price, result);
  }
  const slope = out.moves.length > 2 ? E.slope(out.moves.map(([x, y]) => ({ x, y })), 'x', 'y') : NaN, mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
  console.log('=== ' + league.toUpperCase() + ' v6.3 paper report ===');
  console.log('logged rows ' + out.rows + ', settled ' + out.settled + ', paper bets ' + out.bets + ' (' + out.w + '-' + out.l + '-' + out.p + '), profit ' + out.profit.toFixed(2) + ' units' + (out.bets ? ', ROI ' + (100 * out.profit / out.bets).toFixed(1) + '%' : ''));
  console.log('bet CLV (first line seen vs last line before start): ' + (out.clv.length ? mean(out.clv).toFixed(3) + ' over ' + out.clv.length + ' bets' : 'n/a'));
  console.log('live line-move slope on the correction (all rows; > 0 = the market moved the model\'s way): ' + (finite(slope) ? slope.toFixed(3) + ' over ' + out.moves.length + ' rows' : 'n/a'));
  return out;
}

function main() {
  const league = option('league', null); if (!LEAGUES[league]) throw new Error('Pass --league cfb or --league nhl');
  if (process.argv.includes('--report')) report(league); else logUpcoming(league, { dryRun: process.argv.includes('--dry-run') });
}
module.exports = { LEAGUES, logUpcoming, report, nhlSchedule, matchLine };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
