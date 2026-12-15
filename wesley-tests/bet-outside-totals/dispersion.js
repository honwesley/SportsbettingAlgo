// Opening vs closing total dispersion (robust, same sample 2023+).
// Question: opening SD > closing SD — is that real wider spread, or outliers?
// Run: node wesley-tests/bet-outside-totals/dispersion.js
// Same games, same book row: diff_open = actual - total_open,
// diff_close = actual - total_close (open_lines.csv, Betfair excluded).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');

function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map(l => {
    const c = l.split(','), o = {};
    head.forEach((h, i) => { o[h] = c[i]; });
    return o;
  });
}
const num = v => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };

const games = readCsv(GAMES);
const gameById = new Map(games.map(g => [g.game_id, g]));
const byGame = new Map();
for (const o of readCsv(OPEN)) {
  if (/betfair/i.test(o.book || '')) continue;
  const to = num(o.total_open), tc = num(o.total_close);
  if (to == null || tc == null || to < 150 || tc < 150) continue;
  byGame.set(o.game_id, { to, tc }); // same book row for both
}
const openDiffs = [], closeDiffs = [];
for (const [id, o] of byGame) {
  const g = gameById.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points);
  if (tp == null) continue;
  openDiffs.push(tp - o.to);
  closeDiffs.push(tp - o.tc);
}

const sorted = a => [...a].sort((x, y) => x - y);
function pct(sortedA, p) { // linear interpolation, p in 0..1
  if (!sortedA.length) return NaN;
  const i = p * (sortedA.length - 1), lo = Math.floor(i), hi = Math.ceil(i);
  return sortedA[lo] + (sortedA[hi] - sortedA[lo]) * (i - lo);
}
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
function sd(a) {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}

function stats(diffs) {
  const s = sorted(diffs), abs = sorted(diffs.map(Math.abs));
  const med = pct(s, 0.5);
  const mad = pct(sorted(diffs.map(v => Math.abs(v - med))), 0.5);
  const q1 = pct(s, 0.25), q3 = pct(s, 0.75);
  // Trimmed SD: drop top 1% by |diff|, SD of the rest.
  const keep = diffs.filter((_, i) => Math.abs(diffs[i]) <= pct(abs, 0.99));
  const outside = x => 100 * diffs.filter(v => Math.abs(v) > x).length / diffs.length;
  return {
    n: diffs.length, mean: mean(diffs), sd: sd(diffs), median: med,
    mad, madScaled: 1.4826 * mad, q1, q3, iqr: q3 - q1,
    abs50: pct(abs, 0.50), abs90: pct(abs, 0.90),
    abs95: pct(abs, 0.95), abs99: pct(abs, 0.99), absMax: abs[abs.length - 1],
    trimmedSd: sd(keep), trimmedN: keep.length,
    out10: outside(10), out18: outside(18), out36: outside(36),
  };
}
const O = stats(openDiffs), C = stats(closeDiffs);
const f = (v, d = 2) => v.toFixed(d);
const row = (label, a, b, d = 2) =>
  console.log(label.padEnd(34) + f(a, d).padStart(10) + f(b, d).padStart(10) +
    ('  diff ' + (a - b >= 0 ? '+' : '') + f(a - b, d)));

console.log('Opening vs closing total dispersion, same sample 2023+ (n=' + O.n + ')');
console.log('diff = actual total - listed total. Robust rows resist outliers.');
console.log(''.padEnd(34) + 'OPEN'.padStart(10) + 'CLOSE'.padStart(10));
row('mean diff', O.mean, C.mean);
row('SD (outlier-sensitive)', O.sd, C.sd);
row('median diff', O.median, C.median);
row('MAD (median |diff-median|)', O.mad, C.mad);
row('scaled MAD (1.4826*MAD ~ SD)', O.madScaled, C.madScaled);
row('Q1', O.q1, C.q1);
row('Q3', O.q3, C.q3);
row('IQR (Q3-Q1)', O.iqr, C.iqr);
row('|diff| median (p50)', O.abs50, C.abs50);
row('|diff| p90', O.abs90, C.abs90);
row('|diff| p95', O.abs95, C.abs95);
row('|diff| p99', O.abs99, C.abs99);
row('|diff| max', O.absMax, C.absMax, 1);
row('trimmed SD (drop top 1% |diff|)', O.trimmedSd, C.trimmedSd);
console.log('  trimmed n: open=' + O.trimmedN + ' close=' + C.trimmedN);
row('% outside +/-10', O.out10, C.out10, 1);
row('% outside +/-18 (~1 SD)', O.out18, C.out18, 1);
row('% outside +/-36 (~2 SD)', O.out36, C.out36, 1);

const openWider = openDiffs.filter((v, i) => Math.abs(v) > Math.abs(closeDiffs[i])).length;
const closeWider = openDiffs.filter((v, i) => Math.abs(v) < Math.abs(closeDiffs[i])).length;
console.log('\nPaired per game: |open diff| larger in ' + openWider +
  ' games, |close diff| larger in ' + closeWider +
  ', equal ' + (O.n - openWider - closeWider) + '.');

console.log('\nRead: if MAD/IQR/p90 are ~equal but SD/p99/max differ,');
console.log('the SD gap is outliers. If MAD/IQR/trimmed SD also differ,');
console.log('opening is genuinely more dispersed in the bulk too.');
