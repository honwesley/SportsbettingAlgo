#!/usr/bin/env node
// Thorough pace-persistence test (Wesley runs this; Muse interprets output).
//
// Question: when scoring is faster/slower than expected early, does that
// scoring pace hold later, or does later scoring reset to expectation?
//
// Run:
//   cd ~/Documents/SportbettingAlgo
//   node model/intra-game/pace-persistence-thorough.js
//
// Data:
//   model/intra-game/quarters.csv
//   data/clean/nba/games.csv (closing total_line and spread_home)
//
// Important limitation: quarters.csv has points by quarter, not possessions.
// This tests scoring pace. It cannot by itself separate true possession pace
// from hot/cold shooting. A halftime live-line edge also needs recorder
// halftime prices; this script tests the scoring distribution only.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const QUARTERS = path.join(__dirname, 'quarters.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');

function parseLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function readCsv(file) {
  if (!fs.existsSync(file)) {
    console.error('Missing file: ' + file);
    process.exit(1);
  }
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const header = parseLine(lines[0]);
  const rows = lines.slice(1).filter(Boolean).map((line) => {
    const cols = parseLine(line);
    const row = {};
    header.forEach((h, i) => { row[h] = cols[i]; });
    return row;
  });
  return { header, rows };
}

function mean(xs) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
}

function sd(xs) {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) * (x - m), 0) / (xs.length - 1));
}

function quantile(xs, q) {
  if (!xs.length) return NaN;
  const sorted = [...xs].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function fmt(x, digits) {
  const d = digits == null ? 3 : digits;
  return Number.isFinite(x) ? x.toFixed(d) : 'n/a';
}

function signed(x, digits) {
  const d = digits == null ? 2 : digits;
  if (!Number.isFinite(x)) return 'n/a';
  return (x >= 0 ? '+' : '') + x.toFixed(d);
}

function pct(part, whole) {
  return whole ? 100 * part / whole : NaN;
}

function regress(xs, ys) {
  const n = xs.length;
  if (n < 3) return { n, slope: NaN, intercept: NaN, corr: NaN, r2: NaN, se: NaN, lo: NaN, hi: NaN };
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) * (xs[i] - mx);
    syy += (ys[i] - my) * (ys[i] - my);
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  const slope = sxx === 0 ? NaN : sxy / sxx;
  const intercept = my - slope * mx;
  const corr = sxx === 0 || syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy);
  let sse = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i];
    sse += (ys[i] - pred) * (ys[i] - pred);
  }
  const se = sxx === 0 ? NaN : Math.sqrt((sse / (n - 2)) / sxx);
  return {
    n,
    slope,
    intercept,
    corr,
    r2: corr * corr,
    se,
    lo: slope - 1.96 * se,
    hi: slope + 1.96 * se,
  };
}

function invertMatrix(a) {
  const n = a.length;
  const m = a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => i === j ? 1 : 0)]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    if (pivot !== col) [m[col], m[pivot]] = [m[pivot], m[col]];
    const div = m[col][col];
    for (let j = 0; j < 2 * n; j++) m[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      if (factor === 0) continue;
      for (let j = 0; j < 2 * n; j++) m[r][j] -= factor * m[col][j];
    }
  }
  return m.map((row) => row.slice(n));
}

function ols(X, y) {
  const n = X.length;
  const k = X[0].length;
  const xtx = Array.from({ length: k }, () => Array(k).fill(0));
  const xty = Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < k; a++) {
      xty[a] += X[i][a] * y[i];
      for (let b = 0; b < k; b++) xtx[a][b] += X[i][a] * X[i][b];
    }
  }
  const inv = invertMatrix(xtx);
  if (!inv) return null;
  const beta = inv.map((row) => row.reduce((sum, v, j) => sum + v * xty[j], 0));
  let sse = 0;
  let sst = 0;
  const my = mean(y);
  for (let i = 0; i < n; i++) {
    const pred = X[i].reduce((sum, v, j) => sum + v * beta[j], 0);
    sse += (y[i] - pred) * (y[i] - pred);
    sst += (y[i] - my) * (y[i] - my);
  }
  const sigma2 = sse / Math.max(1, n - k);
  const se = beta.map((_, j) => Math.sqrt(Math.max(0, sigma2 * inv[j][j])));
  return { n, beta, se, r2: sst === 0 ? NaN : 1 - sse / sst, rmse: Math.sqrt(sse / n) };
}

function marginBucket(margin) {
  if (margin <= 5) return '0-5';
  if (margin <= 10) return '6-10';
  if (margin <= 15) return '11-15';
  if (margin <= 20) return '16-20';
  return '21+';
}

function printRegression(label, rows, xKey, yKey) {
  const usable = rows.filter((r) => Number.isFinite(r[xKey]) && Number.isFinite(r[yKey]));
  const reg = regress(usable.map((r) => r[xKey]), usable.map((r) => r[yKey]));
  console.log('  ' + label.padEnd(34) +
    ' n=' + String(reg.n).padStart(5) +
    ' slope=' + fmt(reg.slope) +
    ' 95%CI[' + fmt(reg.lo) + ',' + fmt(reg.hi) + ']' +
    ' corr=' + fmt(reg.corr) +
    ' R2=' + fmt(reg.r2, 4));
  return reg;
}

const quartersCsv = readCsv(QUARTERS);
const gamesCsv = readCsv(GAMES);
const gameById = new Map();
for (const g of gamesCsv.rows) {
  if (g.game_id) gameById.set(g.game_id, g);
}

const rows = [];
let missingClosing = 0;
for (const q of quartersCsv.rows) {
  const g = gameById.get(q.game_id);
  const total = g ? parseFloat(g.total_line) : NaN;
  if (!Number.isFinite(total)) { missingClosing++; continue; }
  const half = parseFloat(q.half_total);
  const second = parseFloat(q.second_half_total);
  const finalTotal = parseFloat(q.final_total);
  const marginHome = parseFloat(q.half_margin_home);
  const marginAbs = parseFloat(q.half_margin_abs);
  const season = parseInt(q.season, 10);
  const q1 = parseFloat(q.q1_total);
  const q2 = parseFloat(q.q2_total);
  const q3 = parseFloat(q.q3_total);
  const q4 = parseFloat(q.q4_total);
  if (![half, second, finalTotal, marginHome, marginAbs, season, q1, q2, q3, q4].every(Number.isFinite)) continue;
  const spreadHome = parseFloat(g.spread_home);
  const finalMarginHome = parseFloat(g.margin_home);
  const starterMin = parseFloat(q.starter_min_mean);
  rows.push({
    gameId: q.game_id,
    season,
    seasonType: g.season_type || 'unknown',
    homeTeam: g.home_team || '',
    awayTeam: g.away_team || '',
    total,
    spreadHome,
    half,
    second,
    finalTotal,
    marginHome,
    marginAbs,
    finalMarginHome,
    starterMin,
    q1, q2, q3, q4,
    halfExcess: half - total / 2,
    secondExcess: second - total / 2,
    finalDiff: finalTotal - total,
    q1Excess: q1 - total / 4,
    q2Excess: q2 - total / 4,
    q3Excess: q3 - total / 4,
    q4Excess: q4 - total / 4,
    restAfterQ1Excess: (q2 + q3 + q4) - 3 * total / 4,
    secondHalfAfterQ1Excess: second - total / 2,
  });
}

if (!rows.length) {
  console.error('No joined games found.');
  process.exit(1);
}

const seasons = [...new Set(rows.map((r) => r.season))].sort((a, b) => a - b);
const seasonTypes = {};
rows.forEach((r) => { seasonTypes[r.seasonType] = (seasonTypes[r.seasonType] || 0) + 1; });

console.log('THOROUGH PACE PERSISTENCE TEST');
console.log('quarters columns: ' + quartersCsv.header.join(', '));
console.log('joined games: ' + rows.length + '  seasons: ' + seasons[0] + '-' + seasons[seasons.length - 1] +
  '  missing closing total: ' + missingClosing);
console.log('season types: ' + Object.entries(seasonTypes).map(([k, v]) => k + '=' + v).join('  '));
console.log('mean 1H excess: ' + signed(mean(rows.map((r) => r.halfExcess))) +
  '  mean 2H excess: ' + signed(mean(rows.map((r) => r.secondExcess))) +
  '  SD 2H excess: ' + fmt(sd(rows.map((r) => r.secondExcess)), 2));
console.log('');

console.log('1) Main persistence regressions');
const main = printRegression('1H excess -> 2H excess', rows, 'halfExcess', 'secondExcess');
printRegression('Q1 excess -> Q2 excess', rows, 'q1Excess', 'q2Excess');
printRegression('Q1 excess -> Q3 excess', rows, 'q1Excess', 'q3Excess');
printRegression('Q1 excess -> Q4 excess', rows, 'q1Excess', 'q4Excess');
printRegression('Q1 excess -> rest of game excess', rows, 'q1Excess', 'restAfterQ1Excess');
printRegression('1H excess -> Q3 excess', rows, 'halfExcess', 'q3Excess');
printRegression('1H excess -> Q4 excess', rows, 'halfExcess', 'q4Excess');
printRegression('Q3 excess -> Q4 excess', rows, 'q3Excess', 'q4Excess');
console.log('');

console.log('2) First-half excess buckets');
const bins = [[-Infinity, -20], [-20, -15], [-15, -10], [-10, -5], [-5, 0], [0, 5], [5, 10], [10, 15], [15, 20], [20, Infinity]];
for (const [lo, hi] of bins) {
  const rs = rows.filter((r) => r.halfExcess >= lo && r.halfExcess < hi);
  if (!rs.length) continue;
  const label = (lo === -Infinity ? '-inf' : signed(lo, 0)) + ' to ' + (hi === Infinity ? '+inf' : signed(hi, 0));
  console.log('  ' + label.padEnd(12) +
    ' n=' + String(rs.length).padStart(5) +
    ' 1H=' + signed(mean(rs.map((r) => r.halfExcess))) +
    ' 2H=' + signed(mean(rs.map((r) => r.secondExcess))) +
    ' SD2H=' + fmt(sd(rs.map((r) => r.secondExcess)), 1) +
    ' final-closing=' + signed(mean(rs.map((r) => r.finalDiff))) +
    ' over=' + fmt(pct(rs.filter((r) => r.finalDiff > 0).length, rs.length), 1) + '%');
}
console.log('');

console.log('3) Slope by subgroup');
for (const label of ['0-5', '6-10', '11-15', '16-20', '21+']) {
  printRegression('halftime margin ' + label, rows.filter((r) => marginBucket(r.marginAbs) === label), 'halfExcess', 'secondExcess');
}
const spreadBins = [[0, 3], [3, 6], [6, 10], [10, Infinity]];
for (const [lo, hi] of spreadBins) {
  const rs = rows.filter((r) => Number.isFinite(r.spreadHome) && Math.abs(r.spreadHome) >= lo && Math.abs(r.spreadHome) < hi);
  printRegression('abs spread ' + lo + '-' + (hi === Infinity ? 'inf' : hi), rs, 'halfExcess', 'secondExcess');
}
const sortedTotals = rows.map((r) => r.total).sort((a, b) => a - b);
const totalCuts = [0.2, 0.4, 0.6, 0.8].map((q) => quantile(sortedTotals, q));
for (let i = 0; i < 5; i++) {
  const lo = i === 0 ? -Infinity : totalCuts[i - 1];
  const hi = i === 4 ? Infinity : totalCuts[i];
  const rs = rows.filter((r) => r.total >= lo && r.total < hi);
  const range = (lo === -Infinity ? '-inf' : fmt(lo, 1)) + '-' + (hi === Infinity ? 'inf' : fmt(hi, 1));
  printRegression('closing total quintile ' + (i + 1) + ' (' + range + ')', rs, 'halfExcess', 'secondExcess');
}
for (const type of Object.keys(seasonTypes).sort()) {
  printRegression('season type ' + type, rows.filter((r) => r.seasonType === type), 'halfExcess', 'secondExcess');
}
printRegression('home leading at half', rows.filter((r) => r.marginHome > 0), 'halfExcess', 'secondExcess');
printRegression('away leading at half', rows.filter((r) => r.marginHome < 0), 'halfExcess', 'secondExcess');
printRegression('tied at half', rows.filter((r) => r.marginHome === 0), 'halfExcess', 'secondExcess');
function leaderIsFavorite(r) {
  if (!Number.isFinite(r.spreadHome) || r.marginHome === 0) return null;
  return r.marginHome > 0 ? r.spreadHome < 0 : r.spreadHome > 0;
}
printRegression('favorite leading at half', rows.filter((r) => leaderIsFavorite(r) === true), 'halfExcess', 'secondExcess');
printRegression('underdog leading at half', rows.filter((r) => leaderIsFavorite(r) === false), 'halfExcess', 'secondExcess');
console.log('');

console.log('4) Season slopes');
for (const season of seasons) {
  printRegression(String(season), rows.filter((r) => r.season === season), 'halfExcess', 'secondExcess');
}
console.log('');

console.log('5) Controlled regression: 2H excess');
const meanTotal = mean(rows.map((r) => r.total));
const starterRows = rows.filter((r) => Number.isFinite(r.starterMin) && Number.isFinite(r.spreadHome));
const meanStarter = mean(starterRows.map((r) => r.starterMin));
const controlNames = [
  'intercept',
  'halfExcess',
  'absMargin',
  'marginHome',
  'totalCentered',
  'spreadHome',
  'starterMinCentered',
  'halfExcess x absMargin/10',
  'halfExcess x totalCentered/10',
];
const X = starterRows.map((r) => [
  1,
  r.halfExcess,
  r.marginAbs,
  r.marginHome,
  r.total - meanTotal,
  r.spreadHome,
  r.starterMin - meanStarter,
  r.halfExcess * r.marginAbs / 10,
  r.halfExcess * (r.total - meanTotal) / 10,
]);
const y = starterRows.map((r) => r.secondExcess);
const fit = ols(X, y);
if (fit) {
  console.log('  n=' + fit.n + '  R2=' + fmt(fit.r2, 4) + '  RMSE=' + fmt(fit.rmse, 2));
  controlNames.forEach((name, i) => {
    const t = fit.se[i] ? fit.beta[i] / fit.se[i] : NaN;
    console.log('  ' + name.padEnd(32) + ' coef=' + signed(fit.beta[i], 4) +
      ' se=' + fmt(fit.se[i], 4) + ' t=' + signed(t, 2));
  });
} else {
  console.log('  controlled regression failed (singular matrix)');
}
console.log('');

console.log('6) Sensitivity checks');
printRegression('exclude 2026 partial', rows.filter((r) => r.season < 2026), 'halfExcess', 'secondExcess');
printRegression('exclude 2020-2021', rows.filter((r) => r.season !== 2020 && r.season !== 2021), 'halfExcess', 'secondExcess');
printRegression('regular season only', rows.filter((r) => r.seasonType === 'regular'), 'halfExcess', 'secondExcess');
printRegression('exclude close final margin <=5', rows.filter((r) => Number.isFinite(r.finalMarginHome) && Math.abs(r.finalMarginHome) > 5), 'halfExcess', 'secondExcess');
printRegression('close final margin <=5 only', rows.filter((r) => Number.isFinite(r.finalMarginHome) && Math.abs(r.finalMarginHome) <= 5), 'halfExcess', 'secondExcess');
printRegression('fast 1H only (>=+10)', rows.filter((r) => r.halfExcess >= 10), 'halfExcess', 'secondExcess');
printRegression('slow 1H only (<=-10)', rows.filter((r) => r.halfExcess <= -10), 'halfExcess', 'secondExcess');
console.log('');

console.log('7) Walk-forward halftime projection');
const persistenceGrid = [0, 0.05, 0.1, 0.2, 0.3, 0.5, 0.7];
const variantNames = [
  ...persistenceGrid.map((p) => Math.round(p * 100) + '% pace'),
  'train-slope pace',
  '0% + margin offset',
  'current 70% pace',
];
const errors = {};
const biases = {};
variantNames.forEach((v) => { errors[v] = []; biases[v] = []; });
const resetResiduals = [];
const bySeasonMae = [];
let wfN = 0;

for (const season of seasons) {
  const train = rows.filter((r) => r.season < season);
  const test = rows.filter((r) => r.season === season);
  if (train.length < 500 || !test.length) continue;
  const secondOffset = mean(train.map((r) => r.second - r.total / 2));
  const halfOffset = mean(train.map((r) => r.half - r.total / 2));
  const trainSlope = regress(train.map((r) => r.halfExcess), train.map((r) => r.secondExcess)).slope;
  const bucketSecondOffset = {};
  const bucketAdj = {};
  for (const label of ['0-5', '6-10', '11-15', '16-20', '21+']) {
    const br = train.filter((r) => marginBucket(r.marginAbs) === label);
    bucketSecondOffset[label] = br.length ? mean(br.map((r) => r.second - r.total / 2)) : secondOffset;
    bucketAdj[label] = br.length ? mean(br.map((r) => r.second - r.half)) : -2.6;
  }
  const seasonErr = { current: [], reset: [] };
  for (const r of test) {
    wfN++;
    const excess = r.half - (r.total / 2 + halfOffset);
    const label = marginBucket(r.marginAbs);
    const preds = {};
    persistenceGrid.forEach((p) => {
      preds[Math.round(p * 100) + '% pace'] = r.half + r.total / 2 + secondOffset + p * excess;
    });
    preds['train-slope pace'] = r.half + r.total / 2 + secondOffset + trainSlope * excess;
    preds['0% + margin offset'] = r.half + r.total / 2 + bucketSecondOffset[label];
    preds['current 70% pace'] = r.half + 0.7 * (r.half + bucketAdj[label]) + 0.3 * (r.total / 2);
    for (const v of variantNames) {
      errors[v].push(Math.abs(preds[v] - r.finalTotal));
      biases[v].push(preds[v] - r.finalTotal);
    }
    resetResiduals.push(r.finalTotal - preds['0% pace']);
    seasonErr.current.push(Math.abs(preds['current 70% pace'] - r.finalTotal));
    seasonErr.reset.push(Math.abs(preds['0% pace'] - r.finalTotal));
  }
  bySeasonMae.push({ season, n: test.length, current: mean(seasonErr.current), reset: mean(seasonErr.reset), trainSlope });
}

console.log('  walk-forward n=' + wfN);
const mae = {};
for (const v of variantNames) {
  mae[v] = mean(errors[v]);
  const rmse = Math.sqrt(mean(errors[v].map((e) => e * e)));
  console.log('  ' + v.padEnd(20) + ' MAE=' + fmt(mae[v]) + ' RMSE=' + fmt(rmse) + ' bias=' + signed(mean(biases[v])));
}
console.log('  by season: season n trainSlope currentMAE resetMAE');
for (const s of bySeasonMae) {
  console.log('    ' + s.season + ' n=' + String(s.n).padStart(5) +
    ' trainSlope=' + fmt(s.trainSlope) +
    ' currentMAE=' + fmt(s.current) +
    ' resetMAE=' + fmt(s.reset));
}
console.log('');

console.log('8) Reset fair-total distribution (walk-forward residuals: actual - reset prediction)');
console.log('  mean=' + signed(mean(resetResiduals)) + ' SD=' + fmt(sd(resetResiduals), 2) +
  ' p10=' + signed(quantile(resetResiduals, 0.1), 1) +
  ' p25=' + signed(quantile(resetResiduals, 0.25), 1) +
  ' median=' + signed(quantile(resetResiduals, 0.5), 1) +
  ' p75=' + signed(quantile(resetResiduals, 0.75), 1) +
  ' p90=' + signed(quantile(resetResiduals, 0.9), 1));
for (const offset of [-10, -5, -2, 0, 2, 5, 10]) {
  const over = pct(resetResiduals.filter((x) => x > offset).length, resetResiduals.length);
  console.log('  if halftime line = reset fair ' + signed(offset, 0) + ', actual Over rate=' + fmt(over, 1) + '%');
}
console.log('');

const pacePersists = main.slope >= 0.1 && main.lo > 0 ? 1 : 0;
console.log('PACE_SLOPE=' + fmt(main.slope));
console.log('PACE_SLOPE_CI95=[' + fmt(main.lo) + ',' + fmt(main.hi) + ']');
console.log('CURRENT_MAE=' + fmt(mae['current 70% pace']));
console.log('RESET_MAE=' + fmt(mae['0% pace']));
console.log('MARGIN_OFFSET_MAE=' + fmt(mae['0% + margin offset']));
console.log('PACE_PERSISTS=' + pacePersists);
console.log('Plain read: slope near 0 means early scoring is mostly banked points/deficit, not later pace.');
console.log('Next proof needed for betting: compare reset fair total to actual halftime live lines from recorder archive.');
