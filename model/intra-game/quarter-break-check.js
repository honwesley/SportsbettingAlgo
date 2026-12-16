#!/usr/bin/env node
// Verify quarter breaks from recorder LiveOdds archive and log Quarter Pace snapshots.
// Usage:
//   node model/intra-game/quarter-break-check.js          one check
//   node model/intra-game/quarter-break-check.js --watch  poll every 30s, log each break once
// Reads LiveOdds/YYYY-MM-DD.jsonl written by tools/record-picks.js. Paper only.
'use strict';
const fs = require('fs');
const path = require('path');
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const ROOT = path.join(__dirname, '..', '..');
const WATCH = process.argv.includes('--watch');
const TEAMS = [
  { key: 'SA@CLE', away: /Spurs|San Antonio/i, home: /Cavaliers|Cleveland/i, closing: 225.5 },
  { key: 'DEN@POR', away: /Nuggets|Denver/i, home: /Trail Blazers|Portland/i, closing: 231.5 },
];
function ptDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function readRows(date) {
  const file = path.join(ROOT, 'LiveOdds', date + '.jsonl');
  if (!fs.existsSync(file)) return { file, rows: [] };
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch (_) {}
  }
  return { file, rows };
}
function americanToPct(x) {
  const v = Number(x);
  if (!Number.isFinite(v) || v === 0) return NaN;
  return v < 0 ? 100 * (-v) / ((-v) + 100) : 100 * 100 / (v + 100);
}
const fmt = (x, d = 2) => Number.isFinite(Number(x)) ? Number(x).toFixed(d) : 'n/a';
const signed = (x, d = 2) => Number.isFinite(Number(x)) ? (Number(x) >= 0 ? '+' : '') + Number(x).toFixed(d) : 'n/a';
function statePath(date) { return path.join(__dirname, '.quarter-pace-watch-' + date + '.json'); }
function loadState(date) { try { return JSON.parse(fs.readFileSync(statePath(date), 'utf8')); } catch (_) { return {}; } }
function saveState(date, s) { fs.writeFileSync(statePath(date), JSON.stringify(s, null, 2) + '\n'); }
function appendLog(date, text) {
  fs.appendFileSync(path.join(__dirname, 'forward-log-' + date + '.md'), text);
}
function analyzeGame(spec, rows) {
  const gameRows = spec.rows || rows.filter(r => r.sp === 'nba' && spec.away.test(r.away || '') && spec.home.test(r.home || ''));
  if (!gameRows.length) return { spec, found: false };
  const first = gameRows[0];
  const latest = gameRows[gameRows.length - 1];
  const closing = Number(first.pre && first.pre.tot) || spec.closing;
  const spread = Number(first.pre && first.pre.sp_h);
  const breaks = [];
  const firstAtPeriod = p => gameRows.find(r => Number(r.per) >= p);
  const halftime = gameRows.find(r => /halftime/i.test(r.clk || '')) || firstAtPeriod(3);
  const candidates = [
    { stage: 'endQ1', row: firstAtPeriod(2), threshold: 7 },
    { stage: 'halftime', row: halftime, threshold: 5 },
    { stage: 'endQ3', row: firstAtPeriod(4), threshold: 4 },
  ];
  let prevCum = 0;
  const quarterTotals = [];
  for (const c of candidates) {
    if (!c.row) { breaks.push({ ...c, reached: false }); continue; }
    const cum = Number(c.row.as) + Number(c.row.hs);
    const qTotal = cum - prevCum;
    quarterTotals.push(qTotal);
    prevCum = cum;
    const live = Number(c.row.tot);
    let calc = null;
    if (Number.isFinite(live)) {
      calc = fairLiveTotal({
        closingTotal: closing,
        q1Total: quarterTotals[0], q2Total: quarterTotals[1], q3Total: quarterTotals[2],
        margin: Math.abs(Number(c.row.hs) - Number(c.row.as)),
        spreadHome: spread, liveTotal: live,
      });
    }
    breaks.push({ ...c, reached: true, cum, qTotal, quarterTotals: quarterTotals.slice(), live, calc });
  }
  return { spec, found: true, first, latest, closing, spread, breaks };
}
function render(date, result, state) {
  const out = [];
  out.push('QUARTER BREAK CHECK ' + date + ' ' + new Date().toISOString());
  if (!result.found) { out.push(result.spec.key + ': not found in LiveOdds yet'); return out.join('\n'); }
  const l = result.latest;
  out.push(result.spec.key + ' latest: per=' + l.per + ' clk=' + (l.clk || '') + ' score=' + l.as + '-' + l.hs +
    ' liveTot=' + (l.tot || 'n/a') + ' ov=' + (l.ov || 'n/a') + ' un=' + (l.un || 'n/a') +
    ' closing=' + fmt(result.closing, 1) + ' spreadHome=' + fmt(result.spread, 1));
  for (const b of result.breaks) {
    if (!b.reached) { out.push('  ' + b.stage + ': not reached yet'); continue; }
    const r = b.row;
    out.push('  ' + b.stage + ': reached score=' + r.as + '-' + r.hs + ' cum=' + b.cum +
      ' quarterTotals=' + b.quarterTotals.join('/') + ' liveTot=' + fmt(b.live, 1) +
      ' ovPct=' + fmt(americanToPct(r.ov), 1) + ' unPct=' + fmt(americanToPct(r.un), 1));
    if (b.calc) {
      const side = b.calc.edgePoints >= b.threshold ? 'OVER' : b.calc.edgePoints <= -b.threshold ? 'UNDER' : 'PASS';
      out.push('    fair=' + fmt(b.calc.fairTotal) + ' edge=' + signed(b.calc.edgePoints) +
        ' overProb=' + fmt(100 * b.calc.overProb, 1) + '% underProb=' + fmt(100 * b.calc.underProb, 1) + '% verdict=' + side);
      const key = result.spec.key + ':' + b.stage;
      if (WATCH && !state[key]) {
        appendLog(date, '\n### Auto-logged ' + new Date().toISOString() + ' — ' + result.spec.key + ' ' + b.stage + '\n' +
          '- Score: ' + r.as + '-' + r.hs + '  Quarter totals: ' + b.quarterTotals.join('/') + '\n' +
          '- Closing total: ' + fmt(result.closing, 1) + '  Live total: ' + fmt(b.live, 1) + '\n' +
          '- Over/Under American: ' + (r.ov || 'n/a') + ' / ' + (r.un || 'n/a') + '\n' +
          '- Fair total: ' + fmt(b.calc.fairTotal) + '  Edge points: ' + signed(b.calc.edgePoints) + '\n' +
          '- Over prob: ' + fmt(100 * b.calc.overProb, 1) + '%  Under prob: ' + fmt(100 * b.calc.underProb, 1) + '%\n' +
          '- Verdict: ' + side + ' (paper only; Robinhood price still needed)\n');
        state[key] = true;
        out.push('    logged to forward-log-' + date + '.md');
      }
    }
  }
  return out.join('\n');
}
function checkOnce() {
  const date = ptDate();
  const { file, rows } = readRows(date);
  const state = loadState(date);
  console.log('LiveOdds file: ' + file + ' rows=' + rows.length);
  if (process.argv.includes('--tonight')) {
    for (const spec of TEAMS) console.log(render(date, analyzeGame(spec, rows), state));
  } else {
    const byGame = new Map();
    for (const r of rows.filter(x => x.sp === 'nba' && x.away && x.home)) {
      const k = r.gid || (r.away + '@' + r.home);
      if (!byGame.has(k)) byGame.set(k, []);
      byGame.get(k).push(r);
    }
    if (!byGame.size) console.log('No NBA games in LiveOdds yet');
    for (const gameRows of byGame.values()) {
      const first = gameRows[0];
      const spec = { key: first.away + ' @ ' + first.home, rows: gameRows, closing: Number(first.pre && first.pre.tot) };
      console.log(render(date, analyzeGame(spec, rows), state));
    }
  }
  if (WATCH) saveState(date, state);
}
checkOnce();
if (WATCH) {
  console.log('\nWatching every 30s. Ctrl+C stops. Recorder must stay running in its own Terminal.');
  setInterval(checkOnce, 30000);
}
