// Total band graph: fraction of games landing within +/-x points of the
// listed total, for integer x = 0..60. Run:
//   node wesley-tests/total-band-graph.js
//   open wesley-tests/total-band-graph.html
// x axis: +/-x points from listed total (integer). y axis: fraction 0..1
// (decimal, not percent) historically within +/-x.
// Series: opening total 2023+ (features.csv target), closing total same
// open/close sample 2023+ (open_lines.csv, same-book, Betfair excluded),
// closing total all seasons (games.csv total_line, 2016+).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FEATURES = path.join(ROOT, 'model', 'nn-aspects', 'features.csv');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');
const OUT = path.join(__dirname, 'total-band-graph.html');
const XMAX = 60;
const TABLE_X = [0, 1, 2, 3, 5, 10, 18, 36];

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

// Opening diffs (actual - opening total), 2023+.
const openDiffs = readCsv(FEATURES)
  .map(r => num(r.target)).filter(v => v != null);

// Closing diffs, same open/close sample (same filters as total-band.js).
const games = readCsv(GAMES);
const gameById = new Map(games.map(g => [g.game_id, g]));
const byGame = new Map();
for (const o of readCsv(OPEN)) {
  if (/betfair/i.test(o.book || '')) continue;
  const to = num(o.total_open), tc = num(o.total_close);
  if (to == null || tc == null || Math.abs(to - tc) > 10 || to < 150) continue;
  byGame.set(o.game_id, { to, tc });
}
const closeSampleDiffs = [];
for (const [id, o] of byGame) {
  const g = gameById.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points);
  if (tp == null) continue;
  closeSampleDiffs.push(tp - o.tc);
}

// Closing diffs, all seasons (games.csv total_line).
const closeAllDiffs = games
  .filter(g => g.completed === 'true')
  .map(g => {
    const tp = num(g.total_points), tl = num(g.total_line);
    return tp == null || tl == null ? null : tp - tl;
  })
  .filter(v => v != null);

const series = [
  { name: 'Opening total (2023+)', color: '#2563eb', diffs: openDiffs },
  { name: 'Closing total, same sample (2023+)', color: '#dc2626', diffs: closeSampleDiffs },
  { name: 'Closing total, all seasons (2016+)', color: '#16a34a', diffs: closeAllDiffs },
];
// Cumulative fraction within +/-x for each integer x.
for (const s of series) {
  const abs = s.diffs.map(Math.abs).sort((a, b) => a - b);
  s.frac = [];
  let i = 0;
  for (let x = 0; x <= XMAX; x++) {
    while (i < abs.length && abs[i] <= x) i++;
    s.frac.push(abs.length ? i / abs.length : 0);
  }
}

// --- SVG line graph ---
const W = 960, H = 560, L = 70, R = 30, T = 50, B = 70;
const pw = W - L - R, ph = H - T - B;
const px = x => (L + x / XMAX * pw).toFixed(1);
const py = y => (T + (1 - y) * ph).toFixed(1);
let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif">`;
svg += `<rect width="${W}" height="${H}" fill="white"/>`;
svg += `<text x="${W / 2}" y="28" text-anchor="middle" font-size="19" font-weight="bold">Fraction of games within \u00b1x points of listed total</text>`;
// Gridlines + y labels 0..1 step 0.1
for (let y = 0; y <= 1.0001; y += 0.1) {
  svg += `<line x1="${L}" y1="${py(y)}" x2="${L + pw}" y2="${py(y)}" stroke="#e5e7eb"/>`;
  svg += `<text x="${L - 8}" y="${+py(y) + 4}" text-anchor="end" font-size="12">${y.toFixed(1)}</text>`;
}
// x labels every 5
for (let x = 0; x <= XMAX; x += 5) {
  svg += `<line x1="${px(x)}" y1="${T}" x2="${px(x)}" y2="${T + ph}" stroke="#f3f4f6"/>`;
  svg += `<text x="${px(x)}" y="${T + ph + 20}" text-anchor="middle" font-size="12">${x}</text>`;
}
svg += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#111"/>`;
svg += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#111"/>`;
svg += `<text x="${L + pw / 2}" y="${H - 12}" text-anchor="middle" font-size="14">\u00b1x points from listed total (x, integer)</text>`;
svg += `<text x="18" y="${T + ph / 2}" text-anchor="middle" font-size="14" transform="rotate(-90 18 ${T + ph / 2})">fraction within \u00b1x (0 to 1)</text>`;
for (const s of series) {
  const pts = s.frac.map((y, x) => `${px(x)},${py(y)}`).join(' ');
  svg += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`;
  for (const x of TABLE_X) {
    svg += `<circle cx="${px(x)}" cy="${py(s.frac[x])}" r="3.5" fill="${s.color}"/>`;
  }
}
// Legend
series.forEach((s, i) => {
  const y = T + 18 + i * 22;
  svg += `<line x1="${L + pw - 330}" y1="${y - 4}" x2="${L + pw - 300}" y2="${y - 4}" stroke="${s.color}" stroke-width="3"/>`;
  svg += `<text x="${L + pw - 292}" y="${y}" font-size="13">${s.name} (n=${s.diffs.length})</text>`;
});
svg += '</svg>';

// --- Table ---
let table = '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:sans-serif">';
table += '<tr><th>\u00b1x points</th>' + series.map(s =>
  `<th style="color:${s.color}">${s.name}<br>n=${s.diffs.length}</th>`).join('') + '</tr>';
for (const x of TABLE_X) {
  table += `<tr><td style="text-align:center">${x}</td>` +
    series.map(s => `<td style="text-align:center">${s.frac[x].toFixed(3)}</td>`).join('') + '</tr>';
}
table += '</table>';

const html = `<!DOCTYPE html><html><head><meta charset="utf-8">` +
  `<title>Total band graph</title></head><body style="font-family:sans-serif">` +
  `<h2>How often does the actual total land within \u00b1x of the listed total?</h2>` +
  `<p>x = \u00b1 points from listed total (integer 0\u2013${XMAX}). ` +
  `y = fraction of games historically within \u00b1x (decimal 0 to 1). ` +
  `Dots/table at x = ${TABLE_X.join(', ')}.</p>` +
  svg + '<h3>Values</h3>' + table +
  `<p>Opening: features.csv target (actual \u2212 opening total, 2023+). ` +
  `Closing same sample: open_lines.csv same-book, Betfair excluded. ` +
  `Closing all seasons: games.csv total_line (2016+).</p></body></html>`;
fs.writeFileSync(OUT, html);
console.log('Wrote ' + OUT);
for (const s of series) {
  console.log(s.name + ' n=' + s.diffs.length + ' ' +
    TABLE_X.map(x => `±${x}=${s.frac[x].toFixed(3)}`).join(' '));
}
