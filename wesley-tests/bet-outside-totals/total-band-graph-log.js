// Total band graph, LOG x axis: fraction of games landing within
// +/-x points of the closing total, integer x = 1..60.
// Same data/series as total-band-graph.js; only x scale differs.
// Run:
//   node wesley-tests/bet-outside-totals/total-band-graph-log.js
//   open wesley-tests/bet-outside-totals/total-band-graph-log.html
// x axis: logarithmic (log scale), x from 1 to 60, ticks
// 1,2,3,5,10,18,36,60. Note: +/-0 cannot be shown on a log axis
// (log(0) is undefined), so the graph starts at x=1.
// y axis: fraction 0..1 (decimal, not percent) within +/-x.
// Series: closing total 2023+ (open_lines.csv total_close, same-book,
// Betfair excluded), closing total all seasons (games.csv total_line, 2016+).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');
const OUT = path.join(__dirname, 'total-band-graph-log.html');
const XMIN = 1, XMAX = 60;
const TICKS = [1, 2, 3, 5, 10, 18, 36, 60];
const TABLE_X = TICKS;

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
  const tc = num(o.total_close);
  if (tc == null || tc < 150) continue;
  byGame.set(o.game_id, { tc });
}
const closeSampleDiffs = [];
for (const [id, o] of byGame) {
  const g = gameById.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points);
  if (tp == null) continue;
  closeSampleDiffs.push(tp - o.tc);
}
const closeAllDiffs = games
  .filter(g => g.completed === 'true')
  .map(g => {
    const tp = num(g.total_points), tl = num(g.total_line);
    return tp == null || tl == null ? null : tp - tl;
  })
  .filter(v => v != null);

const series = [
  { name: 'Closing total (2023+)', color: '#dc2626', diffs: closeSampleDiffs },
  { name: 'Closing total, all seasons (2016+)', color: '#16a34a', diffs: closeAllDiffs },
];
for (const s of series) {
  const abs = s.diffs.map(Math.abs).sort((a, b) => a - b);
  s.frac = [];
  let i = 0;
  for (let x = 0; x <= XMAX; x++) {
    while (i < abs.length && abs[i] <= x) i++;
    s.frac.push(abs.length ? i / abs.length : 0);
  }
}

// --- SVG, log x scale ---
const W = 960, H = 560, L = 70, R = 30, T = 50, B = 70;
const pw = W - L - R, ph = H - T - B;
const px = x => (L + Math.log(x / XMIN) / Math.log(XMAX / XMIN) * pw).toFixed(1);
const py = y => (T + (1 - y) * ph).toFixed(1);
let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif">`;
svg += `<rect width="${W}" height="${H}" fill="white"/>`;
svg += `<text x="${W / 2}" y="28" text-anchor="middle" font-size="19" font-weight="bold">Fraction of games within \u00b1x points of closing total (log x)</text>`;
for (let y = 0; y <= 1.0001; y += 0.1) {
  svg += `<line x1="${L}" y1="${py(y)}" x2="${L + pw}" y2="${py(y)}" stroke="#e5e7eb"/>`;
  svg += `<text x="${L - 8}" y="${+py(y) + 4}" text-anchor="end" font-size="12">${y.toFixed(1)}</text>`;
}
// Minor log gridlines at every integer 1..60, faint; labeled ticks stronger.
for (let x = XMIN; x <= XMAX; x++) {
  const major = TICKS.includes(x);
  svg += `<line x1="${px(x)}" y1="${T}" x2="${px(x)}" y2="${T + ph}" stroke="${major ? '#e5e7eb' : '#f9fafb'}"/>`;
  if (major) svg += `<text x="${px(x)}" y="${T + ph + 20}" text-anchor="middle" font-size="12">${x}</text>`;
}
svg += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#111"/>`;
svg += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#111"/>`;
svg += `<text x="${L + pw / 2}" y="${H - 12}" text-anchor="middle" font-size="14">\u00b1x points from closing total (x, log scale, 1\u201360)</text>`;
svg += `<text x="18" y="${T + ph / 2}" text-anchor="middle" font-size="14" transform="rotate(-90 18 ${T + ph / 2})">fraction within \u00b1x (0 to 1)</text>`;
for (const s of series) {
  const pts = [];
  for (let x = XMIN; x <= XMAX; x++) pts.push(`${px(x)},${py(s.frac[x])}`);
  svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`;
  for (const x of TABLE_X) {
    svg += `<circle cx="${px(x)}" cy="${py(s.frac[x])}" r="3.5" fill="${s.color}"/>`;
  }
}
series.forEach((s, i) => {
  const y = T + 18 + i * 22;
  svg += `<line x1="${L + pw - 330}" y1="${y - 4}" x2="${L + pw - 300}" y2="${y - 4}" stroke="${s.color}" stroke-width="3"/>`;
  svg += `<text x="${L + pw - 292}" y="${y}" font-size="13">${s.name} (n=${s.diffs.length})</text>`;
});
svg += '</svg>';

let table = '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:sans-serif">';
table += '<tr><th>\u00b1x points</th>' + series.map(s =>
  `<th style="color:${s.color}">${s.name}<br>n=${s.diffs.length}</th>`).join('') + '</tr>';
for (const x of TABLE_X) {
  table += `<tr><td style="text-align:center">${x}</td>` +
    series.map(s => `<td style="text-align:center">${s.frac[x].toFixed(3)}</td>`).join('') + '</tr>';
}
table += '</table>';

const html = `<!DOCTYPE html><html><head><meta charset="utf-8">` +
  `<title>Total band graph (log x)</title></head><body style="font-family:sans-serif">` +
  `<h2>How often does the actual total land within \u00b1x of the closing total? (log x axis)</h2>` +
  `<p>x = \u00b1 points from closing total, logarithmic scale from 1 to ${XMAX} ` +
  `(ticks ${TICKS.join(', ')}). \u00b10 cannot be shown on a log axis, so the graph starts at x=1. ` +
  `y = fraction of games historically within \u00b1x (decimal 0 to 1). ` +
  `Dots/table at x = ${TABLE_X.join(', ')}.</p>` +
  svg + '<h3>Values</h3>' + table +
  `<p>Closing total only, same data/series as total-band-graph.js. Closing 2023+: ` +
  `open_lines.csv total_close, same-book, Betfair excluded. ` +
  `Closing all seasons: games.csv total_line (2016+).</p></body></html>`;
fs.writeFileSync(OUT, html);
console.log('Wrote ' + OUT);
for (const s of series) {
  console.log(s.name + ' n=' + s.diffs.length + ' ' +
    TABLE_X.map(x => `\u00b1${x}=${s.frac[x].toFixed(3)}`).join(' '));
}
