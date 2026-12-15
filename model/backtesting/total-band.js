// Total band: how often does actual total land near the line, and can we
// tell which side? Run: node model/backtesting/total-band.js
// Opening + H-NBA-115 correction: model/nn-aspects/features.csv
//   target = total_points - total_open (same-book open, Betfair excluded)
// Closing + line move: data/clean/nba/open_lines.csv joined to games.csv
//   (same filters as open-close-diff.js; closing band also shown for all
//   seasons in games.csv via total_line, 2016+)
// diff > 0 = over, diff < 0 = under. Pushes (diff == 0) excluded from
// side-accuracy denominators, counted in band %.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const FEATURES = path.join(ROOT, 'model', 'nn-aspects', 'features.csv');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');
const BANDS = [1, 2, 3, 5, 10];

// H-NBA-115 fitted weights (same as open-total-stats.js).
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
    head.forEach((h, i) => { o[h] = c[i]; });
    return o;
  });
}
const num = v => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };
const pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : 'n/a';

// --- opening sample + correction ---
const feat = readCsv(FEATURES)
  .map(r => {
    const target = num(r.target);
    if (target == null) return null;
    const correction = Object.entries(W)
      .reduce((a, [k, w]) => a + w * (num(r[k]) || 0), 0);
    return { season: num(r.season), diffOpen: target, correction };
  })
  .filter(Boolean);

// --- closing / line-move sample (same-book, Betfair excluded) ---
const games = readCsv(GAMES);
const gameById = new Map(games.map(g => [g.game_id, g]));
const byGame = new Map();
for (const o of readCsv(OPEN)) {
  if (/betfair/i.test(o.book || '')) continue;
  const to = num(o.total_open), tc = num(o.total_close);
  if (to == null || tc == null || Math.abs(to - tc) > 10 || to < 150) continue;
  byGame.set(o.game_id, { season: num(o.season), to, tc });
}
const closeSample = [];
for (const [id, o] of byGame) {
  const g = gameById.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points);
  if (tp == null) continue;
  closeSample.push({
    season: o.season,
    diffOpen: tp - o.to,
    diffClose: tp - o.tc,
    move: o.tc - o.to,
  });
}
// All-season closing diff from games.csv total_line.
const closeAll = games
  .filter(g => g.completed === 'true')
  .map(g => {
    const tp = num(g.total_points), tl = num(g.total_line);
    return tp == null || tl == null ? null : { season: num(g.season), diffClose: tp - tl };
  })
  .filter(Boolean);

function bandTable(label, diffs) {
  console.log(`\n${label}  n=${diffs.length}`);
  console.log(' band    within   over-outside  under-outside  push');
  for (const b of BANDS) {
    const within = diffs.filter(d => Math.abs(d) <= b).length;
    const over = diffs.filter(d => d > b).length;
    const under = diffs.filter(d => d < -b).length;
    const push = diffs.filter(d => d === 0).length;
    console.log(
      ` ±${String(b).padEnd(4)} ${pct(within, diffs.length).padStart(7)}` +
      `  ${pct(over, diffs.length).padStart(12)}  ${pct(under, diffs.length).padStart(13)}` +
      `  ${pct(push, diffs.length).padStart(5)}`);
  }
  const over = diffs.filter(d => d > 0).length;
  const under = diffs.filter(d => d < 0).length;
  console.log(` side split overall: over ${pct(over, diffs.length)}, under ${pct(under, diffs.length)}`);
}

console.log('Actual total vs line: band rates + which side?');
console.log('diff = actual - line. Within ±3 = landed close to the number.');
bandTable('OPENING total (2023+, features.csv)', feat.map(r => r.diffOpen));
bandTable('CLOSING total, same open/close sample (2023+)', closeSample.map(r => r.diffClose));
bandTable('CLOSING total, all seasons (games.csv total_line)', closeAll.map(r => r.diffClose));

// --- side prediction: correction sign / thresholds ---
console.log('\nSide prediction vs OPENING total (pushes excluded):');
console.log('H-NBA-115 correction sign (corr>0 predicts over):');
for (const thr of [0, 0.5, 1, 1.5, 2, 2.5, 3]) {
  const bets = feat.filter(r => Math.abs(r.correction) >= thr && r.correction !== 0 && r.diffOpen !== 0);
  const wins = bets.filter(r => Math.sign(r.diffOpen) === Math.sign(r.correction)).length;
  console.log(` |correction|>=${thr}: n=${String(bets.length).padStart(5)}  correct side ${pct(wins, bets.length)}` +
    `  (over picks ${bets.filter(r => r.correction > 0).length}, under picks ${bets.filter(r => r.correction < 0).length})`);
}

// --- side prediction: line-move sign / thresholds ---
console.log('\nLine-move sign (move>0 predicts over the OPEN; descriptive, known only at close):');
for (const thr of [0, 0.5, 1, 2, 3]) {
  const bets = closeSample.filter(r => Math.abs(r.move) >= thr && r.move !== 0 && r.diffOpen !== 0);
  const wins = bets.filter(r => Math.sign(r.diffOpen) === Math.sign(r.move)).length;
  // Also: does move direction beat the closing number itself?
  const vsClose = bets.filter(r => r.diffClose !== 0);
  const winsClose = vsClose.filter(r => Math.sign(r.diffClose) === Math.sign(r.move)).length;
  console.log(` |move|>=${thr}: n=${String(bets.length).padStart(5)}  correct vs open ${pct(wins, bets.length)}` +
    `  correct vs close ${pct(winsClose, vsClose.length)}`);
}

console.log('\nRead: band % = how close the line usually is; side % >52.5% at a');
console.log('threshold = a usable tell. Correction is pregame; line move is not');
console.log('known until close, so it benchmarks CLV, not a bet you can still place.');
