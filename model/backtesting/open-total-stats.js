// Opening-total error stats: actual total - opening total.
// Run: node model/backtesting/open-total-stats.js [path/to/features.csv]
// Source: model/nn-aspects/features.csv, target = total_points - total_open
// (completed games, same-book opening total, Betfair excluded; see
// model/nn-aspects/build-features.js). Also reports residuals after the
// H-NBA-115 fitted correction, so SD/MAE shrink = what the model explains.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const FILE = process.argv[2] || path.join(ROOT, 'model', 'nn-aspects', 'features.csv');

// H-NBA-115 fitted weights (correction to opening total, points).
// ftr uses features.csv ftr_diff (proxy: ftr_sum_z); altitude = altitude_b2b.
const W = {
  pace_dev: 0.214, eff_total_gap: 0.176, b2b_count: -0.051,
  luck3_sum: -0.102, ou10_sum: 0.072, ftr_diff: -0.106,
  altitude_b2b: 0.160, missing_sum: -0.676, tank_sum: 0.529,
};

function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map(l => {
    const c = l.split(','), o = {};
    head.forEach((h, i) => { o[h] = c[i] === '' || c[i] == null ? null : Number(c[i]); });
    return o;
  });
}

function stats(xs) {
  const n = xs.length;
  if (!n) return null;
  const mean = xs.reduce((a, x) => a + x, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  const s = [...xs].sort((a, b) => a - b);
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const mae = xs.reduce((a, x) => a + Math.abs(x), 0) / n;
  const rmse = Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / n);
  const over = xs.filter(x => x > 0).length / n * 100;
  const se = sd / Math.sqrt(n);
  return { n, mean, sd, median, mae, rmse, over, se };
}

const f2 = v => (v >= 0 ? '+' : '') + v.toFixed(2);
function row(label, st) {
  if (!st) return `${label}: no rows`;
  return `${label.padEnd(28)} n=${String(st.n).padStart(5)}  mean=${f2(st.mean)}  SD=${st.sd.toFixed(2)}` +
    `  median=${f2(st.median)}  MAE=${st.mae.toFixed(2)}  RMSE=${st.rmse.toFixed(2)}` +
    `  over=${st.over.toFixed(1)}%  mean95%CI=[${f2(st.mean - 1.96 * st.se)}, ${f2(st.mean + 1.96 * st.se)}]`;
}

const rows = readCsv(FILE).filter(r => r.target != null && isFinite(r.target));
for (const r of rows) {
  r.correction = Object.entries(W).reduce((a, [k, w]) => a + w * (r[k] || 0), 0);
  r.residual = r.target - r.correction;
}
const seasons = [...new Set(rows.map(r => r.season))].sort((a, b) => a - b);

console.log('Actual total - opening total (points), ' + FILE);
console.log('Positive mean = games go over the opening total on average. SD = sample SD.\n');
console.log(row('OVERALL raw diff', stats(rows.map(r => r.target))));
for (const s of seasons)
  console.log(row('  season ' + s, stats(rows.filter(r => r.season === s).map(r => r.target))));

console.log('\nAfter H-NBA-115 correction (residual = diff - correction):');
console.log(row('OVERALL residual', stats(rows.map(r => r.residual))));
for (const s of seasons)
  console.log(row('  season ' + s, stats(rows.filter(r => r.season === s).map(r => r.residual))));

const raw = stats(rows.map(r => r.target)), res = stats(rows.map(r => r.residual));
console.log(`\nModel explains: SD ${raw.sd.toFixed(2)} -> ${res.sd.toFixed(2)}, ` +
  `MAE ${raw.mae.toFixed(2)} -> ${res.mae.toFixed(2)}, ` +
  `variance explained ${((1 - res.sd ** 2 / raw.sd ** 2) * 100).toFixed(1)}% (in-sample weights, descriptive).`);

for (const thr of [1.5, 2, 2.5]) {
  const bets = rows.filter(r => Math.abs(r.correction) >= thr);
  const wins = bets.filter(r => Math.sign(r.target) === Math.sign(r.correction)).length;
  const decided = bets.filter(r => r.target !== 0).length;
  console.log(`|correction|>=${thr}: n=${bets.length}, directional win vs open ` +
    `${decided ? (wins / decided * 100).toFixed(1) : 'n/a'}% (pushes excluded)`);
}
