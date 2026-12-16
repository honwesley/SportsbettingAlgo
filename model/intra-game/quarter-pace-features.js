#!/usr/bin/env node
// Quarter pace feature scan (Wesley runs this; Muse interprets output).
//
// Question: what in-game features affect later-quarter scoring pace/total?
// Examples: blowouts slowing Q4, very high halftime scores accelerating the
// final total while later pace slows, close-game Q4 fouling, leader/trailer
// scoring split, margin surprise vs spread, favorite/underdog leading.
//
// Run:
//   cd ~/Documents/SportbettingAlgo
//   node model/intra-game/quarter-pace-features.js
//
// Data: model/intra-game/quarters.csv + data/clean/nba/games.csv closing lines.
// Limitation: points by quarter only, no possessions, fouls, lineups, or live
// prices. This finds scoring-pace features; betting edge still needs live lines.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const QUARTERS = path.join(__dirname, 'quarters.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');

function parseLine(line) {
  const out = []; let cur = ''; let quoted = false;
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
  out.push(cur); return out;
}
function readCsv(file) {
  if (!fs.existsSync(file)) { console.error('Missing file: ' + file); process.exit(1); }
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const header = parseLine(lines[0]);
  const rows = lines.slice(1).filter(Boolean).map((line) => {
    const cols = parseLine(line); const row = {};
    header.forEach((h, i) => { row[h] = cols[i]; }); return row;
  });
  return { header, rows };
}
const mean = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
const sd = (xs) => xs.length < 2 ? NaN : Math.sqrt(xs.reduce((a, x) => a + (x - mean(xs)) ** 2, 0) / (xs.length - 1));
const fmt = (x, d = 3) => Number.isFinite(x) ? x.toFixed(d) : 'n/a';
const signed = (x, d = 2) => Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : 'n/a';
const pct = (a, b) => b ? 100 * a / b : NaN;

function regress(xs, ys) {
  const n = xs.length;
  if (n < 3) return { n, slope: NaN, intercept: NaN, corr: NaN, r2: NaN, se: NaN, lo: NaN, hi: NaN, t: NaN };
  const mx = mean(xs), my = mean(ys); let sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const slope = sxx ? sxy / sxx : NaN;
  const intercept = my - slope * mx;
  const corr = sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (ys[i] - (intercept + slope * xs[i])) ** 2;
  const se = sxx ? Math.sqrt((sse / (n - 2)) / sxx) : NaN;
  return { n, slope, intercept, corr, r2: corr * corr, se, lo: slope - 1.96 * se, hi: slope + 1.96 * se, t: se ? slope / se : NaN };
}
function invertMatrix(a) {
  const n = a.length;
  const m = a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => i === j ? 1 : 0)]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    if (pivot !== col) [m[col], m[pivot]] = [m[pivot], m[col]];
    const div = m[col][col];
    for (let j = 0; j < 2 * n; j++) m[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r][col]; if (!factor) continue;
      for (let j = 0; j < 2 * n; j++) m[r][j] -= factor * m[col][j];
    }
  }
  return m.map((row) => row.slice(n));
}
function ols(X, y) {
  const n = X.length, k = X[0].length;
  const xtx = Array.from({ length: k }, () => Array(k).fill(0));
  const xty = Array(k).fill(0);
  for (let i = 0; i < n; i++) for (let a = 0; a < k; a++) {
    xty[a] += X[i][a] * y[i];
    for (let b = 0; b < k; b++) xtx[a][b] += X[i][a] * X[i][b];
  }
  const inv = invertMatrix(xtx); if (!inv) return null;
  const beta = inv.map((row) => row.reduce((s, v, j) => s + v * xty[j], 0));
  let sse = 0, sst = 0; const my = mean(y);
  for (let i = 0; i < n; i++) {
    const pred = X[i].reduce((s, v, j) => s + v * beta[j], 0);
    sse += (y[i] - pred) ** 2; sst += (y[i] - my) ** 2;
  }
  const sigma2 = sse / Math.max(1, n - k);
  const se = beta.map((_, j) => Math.sqrt(Math.max(0, sigma2 * inv[j][j])));
  return { n, beta, se, r2: sst ? 1 - sse / sst : NaN, rmse: Math.sqrt(sse / n) };
}

const quartersCsv = readCsv(QUARTERS);
const gamesCsv = readCsv(GAMES);
const gameById = new Map();
for (const g of gamesCsv.rows) if (g.game_id) gameById.set(g.game_id, g);

const rows = [];
let missingClosing = 0;
for (const q of quartersCsv.rows) {
  const g = gameById.get(q.game_id);
  const total = g ? parseFloat(g.total_line) : NaN;
  if (!Number.isFinite(total)) { missingClosing++; continue; }
  const spreadHome = parseFloat(g.spread_home);
  const season = parseInt(q.season, 10);
  const h = [1, 2, 3, 4].map((i) => parseFloat(q['home_q' + i]));
  const a = [1, 2, 3, 4].map((i) => parseFloat(q['away_q' + i]));
  const qt = [1, 2, 3, 4].map((i) => parseFloat(q['q' + i + '_total']));
  if (![season, ...h, ...a, ...qt].every(Number.isFinite)) continue;
  const homeHalf = h[0] + h[1], awayHalf = a[0] + a[1];
  const home3 = homeHalf + h[2], away3 = awayHalf + a[2];
  const half = homeHalf + awayHalf, second = qt[2] + qt[3], finalTotal = half + second;
  const marginQ1 = h[0] - a[0], marginHalf = homeHalf - awayHalf, marginQ3 = home3 - away3;
  const expHomeTotal = Number.isFinite(spreadHome) ? (total - spreadHome) / 2 : total / 2;
  const expAwayTotal = Number.isFinite(spreadHome) ? (total + spreadHome) / 2 : total / 2;
  const favSign = Number.isFinite(spreadHome) && spreadHome !== 0 ? (spreadHome < 0 ? 1 : -1) : 0;
  const leaderHalfHome = marginHalf >= 0;
  const leaderQ3Home = marginQ3 >= 0;
  rows.push({
    season, seasonType: g.season_type || 'unknown', total, spreadHome,
    absSpread: Math.abs(spreadHome), totalCentered: total - 224,
    h, a, qt, homeHalf, awayHalf, home3, away3, half, second, finalTotal,
    marginQ1, marginHalf, marginQ3,
    absMarginQ1: Math.abs(marginQ1), absMarginHalf: Math.abs(marginHalf), absMarginQ3: Math.abs(marginQ3),
    q1Excess: qt[0] - total / 4, q2Excess: qt[1] - total / 4,
    q3Excess: qt[2] - total / 4, q4Excess: qt[3] - total / 4,
    halfExcess: half - total / 2, secondExcess: second - total / 2,
    paceQ1: qt[0] - total / 4, paceQ2: qt[1] - total / 4,
    paceQ3: qt[2] - total / 4, paceQ4: qt[3] - total / 4,
    pace1H: half - total / 2, pace2H: second - total / 2,
    paceThruQ3: (qt[0] + qt[1] + qt[2]) - 3 * total / 4,
    marginChangeQ2: marginHalf - marginQ1, marginChangeQ3: marginQ3 - marginHalf,
    restAfterQ1Excess: (qt[1] + qt[2] + qt[3]) - 3 * total / 4,
    finalDiff: finalTotal - total,
    q2MinusQ1: qt[1] - qt[0], q3MinusHalfPace: qt[2] - half / 2,
    homeHalfExcess: homeHalf - expHomeTotal / 2,
    awayHalfExcess: awayHalf - expAwayTotal / 2,
    leaderHalfExcess: leaderHalfHome ? homeHalf - expHomeTotal / 2 : awayHalf - expAwayTotal / 2,
    trailerHalfExcess: leaderHalfHome ? awayHalf - expAwayTotal / 2 : homeHalf - expHomeTotal / 2,
    leaderQ3Excess: leaderQ3Home ? home3 - expHomeTotal * 0.75 : away3 - expAwayTotal * 0.75,
    trailerQ3Excess: leaderQ3Home ? away3 - expAwayTotal * 0.75 : home3 - expHomeTotal * 0.75,
    favMarginHalf: favSign * marginHalf, favMarginQ3: favSign * marginQ3,
    marginSurpriseQ1: Number.isFinite(spreadHome) ? marginQ1 - (-spreadHome / 4) : NaN,
    marginSurpriseHalf: Number.isFinite(spreadHome) ? marginHalf - (-spreadHome / 2) : NaN,
    marginSurpriseQ3: Number.isFinite(spreadHome) ? marginQ3 - (-spreadHome * 0.75) : NaN,
    starterMin: parseFloat(q.starter_min_mean),
    leaderQ4: leaderQ3Home ? h[3] : a[3], trailerQ4: leaderQ3Home ? a[3] : h[3],
    finalMarginAbs: Math.abs((home3 + h[3]) - (away3 + a[3])),
  });
}
if (!rows.length) { console.error('No joined games found.'); process.exit(1); }
const seasons = [...new Set(rows.map((r) => r.season))].sort((a, b) => a - b);

function bucketTable(title, bins, getValue, targets) {
  console.log(title);
  for (const [label, lo, hi] of bins) {
    const rs = rows.filter((r) => { const v = getValue(r); return Number.isFinite(v) && v >= lo && v < hi; });
    if (!rs.length) continue;
    let line = '  ' + label.padEnd(18) + ' n=' + String(rs.length).padStart(5);
    for (const [tLabel, key] of targets) {
      const ys = rs.map((r) => r[key]).filter(Number.isFinite);
      const se = sd(ys) / Math.sqrt(ys.length);
      line += ' ' + tLabel + '=' + signed(mean(ys)) + '±' + fmt(1.96 * se, 2);
    }
    console.log(line);
  }
  console.log('');
}
function printOls(title, featureDefs, targetKey, filterFn) {
  const usable = rows.filter((r) => (!filterFn || filterFn(r)) && Number.isFinite(r[targetKey]) &&
    featureDefs.every((f) => Number.isFinite(f.get(r))));
  const stats = featureDefs.map((f) => {
    const xs = usable.map((r) => f.get(r));
    return { mean: mean(xs), sd: sd(xs) || 1 };
  });
  const X = usable.map((r) => [1, ...featureDefs.map((f, i) => (f.get(r) - stats[i].mean) / stats[i].sd)]);
  const y = usable.map((r) => r[targetKey]);
  const fit = ols(X, y);
  console.log(title + '  n=' + usable.length + (fit ? ' R2=' + fmt(fit.r2, 4) + ' RMSE=' + fmt(fit.rmse, 2) : ' FAILED'));
  if (!fit) return null;
  console.log('  intercept'.padEnd(34) + ' coef=' + signed(fit.beta[0], 3) + ' t=' + signed(fit.beta[0] / fit.se[0], 2));
  featureDefs.forEach((f, i) => {
    const coef = fit.beta[i + 1], t = coef / fit.se[i + 1];
    console.log('  ' + f.label.padEnd(32) + ' perSD=' + signed(coef, 3) + ' t=' + signed(t, 2) +
      (Math.abs(t) >= 3 ? '  <-- candidate' : ''));
  });
  console.log('');
  return fit;
}

console.log('QUARTER PACE FEATURE SCAN');
console.log('joined games: ' + rows.length + ' seasons: ' + seasons[0] + '-' + seasons[seasons.length - 1] +
  ' missing closing total: ' + missingClosing);
console.log('games columns: ' + gamesCsv.header.join(', '));
console.log('targets are excess points vs closing total share (quarter=total/4, half=total/2).');
console.log('mean excess Q1=' + signed(mean(rows.map((r) => r.q1Excess))) +
  ' Q2=' + signed(mean(rows.map((r) => r.q2Excess))) +
  ' Q3=' + signed(mean(rows.map((r) => r.q3Excess))) +
  ' Q4=' + signed(mean(rows.map((r) => r.q4Excess))) +
  ' 2H=' + signed(mean(rows.map((r) => r.secondExcess))));
console.log('');
console.log('0) Pace variables: quarter pace is primary, half pace is aggregate only');
console.log('  pace_q1=q1_total-total/4  pace_q2=q2_total-total/4  pace_q3=q3_total-total/4  pace_q4=q4_total-total/4');
console.log('  pace_1h=pace_q1+pace_q2  pace_2h=pace_q3+pace_q4  (never put aggregate and components in same model)');
for (const [label, key] of [['pace_q1','paceQ1'],['pace_q2','paceQ2'],['pace_q3','paceQ3'],['pace_q4','paceQ4'],['pace_1h','pace1H'],['pace_2h','pace2H']]) {
  const xs = rows.map((r) => r[key]);
  console.log('  ' + label.padEnd(8) + ' mean=' + signed(mean(xs)) + ' sd=' + fmt(sd(xs), 2));
}
for (const [aLabel, aKey, bLabel, bKey] of [
  ['pace_q1','paceQ1','pace_q2','paceQ2'], ['pace_q1','paceQ1','pace_q3','paceQ3'],
  ['pace_q1','paceQ1','pace_q4','paceQ4'], ['pace_q2','paceQ2','pace_q3','paceQ3'],
  ['pace_q2','paceQ2','pace_q4','paceQ4'], ['pace_q3','paceQ3','pace_q4','paceQ4'],
  ['pace_1h','pace1H','pace_q3','paceQ3'], ['pace_1h','pace1H','pace_q4','paceQ4'],
  ['pace_1h','pace1H','pace_2h','pace2H'],
]) {
  const reg = regress(rows.map((r) => r[aKey]), rows.map((r) => r[bKey]));
  console.log('  ' + (aLabel + ' -> ' + bLabel).padEnd(22) + ' slope=' + signed(reg.slope, 4) +
    ' corr=' + signed(reg.corr) + ' R2=' + fmt(reg.r2, 4) + ' t=' + signed(reg.t, 1));
}
console.log('');

const marginBins = [['0-5', 0, 6], ['6-10', 6, 11], ['11-15', 11, 16], ['16-20', 16, 21], ['21-25', 21, 26], ['26+', 26, Infinity]];
bucketTable('1) Halftime margin -> later scoring (blowout slowdown?)', marginBins,
  (r) => r.absMarginHalf, [['Q3', 'q3Excess'], ['Q4', 'q4Excess'], ['2H', 'secondExcess'], ['finalDiff', 'finalDiff']]);
bucketTable('2) Margin entering Q4 -> Q4 scoring (garbage time / fouling?)',
  [['0-3', 0, 4], ['4-5', 4, 6], ['6-8', 6, 9], ['9-12', 9, 13], ['13-20', 13, 21], ['21-30', 21, 31], ['31+', 31, Infinity]],
  (r) => r.absMarginQ3, [['Q4', 'q4Excess'], ['leaderQ4', 'leaderQ4'], ['trailerQ4', 'trailerQ4']]);
bucketTable('3) Halftime scoring excess -> later scoring (hot half acceleration or reset?)',
  [['<=-15', -Infinity, -14.999], ['-15..-10', -15, -10], ['-10..-5', -10, -5], ['-5..0', -5, 0],
   ['0..5', 0, 5], ['5..10', 5, 10], ['10..15', 10, 15], ['15..20', 15, 20], ['>=20', 20, Infinity]],
  (r) => r.halfExcess, [['Q3', 'q3Excess'], ['Q4', 'q4Excess'], ['2H', 'secondExcess'], ['finalDiff', 'finalDiff']]);

console.log('4) High/low halftime score split by margin (interaction)');
for (const [scoreLabel, scoreFn] of [
  ['halfExcess <=-10', (r) => r.halfExcess <= -10],
  ['halfExcess -5..5', (r) => r.halfExcess > -5 && r.halfExcess < 5],
  ['halfExcess >=10', (r) => r.halfExcess >= 10],
  ['halfExcess >=15', (r) => r.halfExcess >= 15],
]) {
  for (const [marginLabel, marginFn] of [
    ['close 0-5', (r) => r.absMarginHalf <= 5],
    ['mid 6-15', (r) => r.absMarginHalf >= 6 && r.absMarginHalf <= 15],
    ['blowout 16+', (r) => r.absMarginHalf >= 16],
  ]) {
    const rs = rows.filter((r) => scoreFn(r) && marginFn(r));
    if (!rs.length) continue;
    console.log('  ' + (scoreLabel + ' + ' + marginLabel).padEnd(34) + ' n=' + String(rs.length).padStart(5) +
      ' Q3=' + signed(mean(rs.map((r) => r.q3Excess))) +
      ' Q4=' + signed(mean(rs.map((r) => r.q4Excess))) +
      ' 2H=' + signed(mean(rs.map((r) => r.secondExcess))) +
      ' finalDiff=' + signed(mean(rs.map((r) => r.finalDiff))));
  }
}
console.log('');

console.log('5) Q4 fouling / favorite-trailing splits (margin entering Q4)');
for (const [label, fn] of [
  ['close 0-5, favorite trailing', (r) => r.absMarginQ3 <= 5 && r.favMarginQ3 < 0],
  ['close 0-5, favorite leading', (r) => r.absMarginQ3 <= 5 && r.favMarginQ3 > 0],
  ['close 0-5, underdog trailing', (r) => r.absMarginQ3 <= 5 && r.favMarginQ3 > 0],
  ['margin 6-10, favorite trailing', (r) => r.absMarginQ3 >= 6 && r.absMarginQ3 <= 10 && r.favMarginQ3 < 0],
  ['margin 6-10, favorite leading', (r) => r.absMarginQ3 >= 6 && r.absMarginQ3 <= 10 && r.favMarginQ3 > 0],
  ['blowout 21+, favorite leading', (r) => r.absMarginQ3 >= 21 && r.favMarginQ3 > 0],
  ['blowout 21+, underdog leading', (r) => r.absMarginQ3 >= 21 && r.favMarginQ3 < 0],
]) {
  const rs = rows.filter(fn);
  if (!rs.length) continue;
  console.log('  ' + label.padEnd(34) + ' n=' + String(rs.length).padStart(5) +
    ' Q4=' + signed(mean(rs.map((r) => r.q4Excess))) +
    ' leaderQ4=' + fmt(mean(rs.map((r) => r.leaderQ4)), 1) +
    ' trailerQ4=' + fmt(mean(rs.map((r) => r.trailerQ4)), 1));
}
console.log('');

const featureDefs = [
  ['q1Excess', 'Q1 scoring excess', (r) => r.q1Excess],
  ['absMarginQ1', 'abs margin after Q1', (r) => r.absMarginQ1],
  ['marginSurpriseQ1', 'margin surprise after Q1', (r) => r.marginSurpriseQ1],
  ['halfExcess', 'halftime scoring excess', (r) => r.halfExcess],
  ['absHalfExcess', 'abs halftime scoring excess', (r) => Math.abs(r.halfExcess)],
  ['absMarginHalf', 'abs halftime margin', (r) => r.absMarginHalf],
  ['marginSurpriseHalf', 'halftime margin surprise', (r) => r.marginSurpriseHalf],
  ['favMarginHalf', 'favorite margin at half', (r) => r.favMarginHalf],
  ['leaderHalfExcess', 'leader scoring excess at half', (r) => r.leaderHalfExcess],
  ['trailerHalfExcess', 'trailer scoring excess at half', (r) => r.trailerHalfExcess],
  ['q2MinusQ1', 'Q2 minus Q1 total', (r) => r.q2MinusQ1],
  ['q3Excess', 'Q3 scoring excess', (r) => r.q3Excess],
  ['absMarginQ3', 'abs margin entering Q4', (r) => r.absMarginQ3],
  ['marginSurpriseQ3', 'margin surprise entering Q4', (r) => r.marginSurpriseQ3],
  ['favMarginQ3', 'favorite margin entering Q4', (r) => r.favMarginQ3],
  ['leaderQ3Excess', 'leader scoring excess thru Q3', (r) => r.leaderQ3Excess],
  ['trailerQ3Excess', 'trailer scoring excess thru Q3', (r) => r.trailerQ3Excess],
  ['totalCentered', 'closing total centered', (r) => r.totalCentered],
  ['absSpread', 'abs closing spread', (r) => r.absSpread],
  ['halfExcessXMargin', 'halfExcess x absMargin/10', (r) => r.halfExcess * r.absMarginHalf / 10],
  ['q3ExcessXMargin', 'q3Excess x absMarginQ3/10', (r) => r.q3Excess * r.absMarginQ3 / 10],
];
const targets = [
  ['q2Excess', 'Q2 excess'], ['q3Excess', 'Q3 excess'], ['q4Excess', 'Q4 excess'],
  ['secondExcess', '2H excess'], ['restAfterQ1Excess', 'rest after Q1 excess'],
];
console.log('6) Univariate feature scan, top 30 by |t| (discovery only)');
const scan = [];
for (const [fKey, fLabel, get] of featureDefs) {
  for (const [tKey, tLabel] of targets) {
    // Skip leakage / same-period pairs. Rest-after-Q1 is only a valid target
    // for features known after Q1; halftime/Q3 features are inside that target.
    if (fKey === tKey) continue;
    const afterQ1 = ['q1Excess', 'absMarginQ1', 'marginSurpriseQ1', 'totalCentered', 'absSpread'];
    const halftime = ['q1Excess', 'absMarginQ1', 'marginSurpriseQ1', 'halfExcess', 'absHalfExcess',
      'absMarginHalf', 'marginSurpriseHalf', 'favMarginHalf', 'leaderHalfExcess', 'trailerHalfExcess',
      'q2MinusQ1', 'totalCentered', 'absSpread', 'halfExcessXMargin'];
    if (tKey === 'q2Excess' && !afterQ1.includes(fKey)) continue;
    if (tKey === 'restAfterQ1Excess' && !afterQ1.includes(fKey)) continue;
    if ((tKey === 'q3Excess' || tKey === 'secondExcess') && !halftime.includes(fKey)) continue;
    const usable = rows.filter((r) => Number.isFinite(get(r)) && Number.isFinite(r[tKey]));
    const reg = regress(usable.map(get), usable.map((r) => r[tKey]));
    scan.push({ fLabel, tLabel, ...reg });
  }
}
scan.sort((a, b) => Math.abs(b.t) - Math.abs(a.t));
for (const s of scan.slice(0, 30)) {
  console.log('  ' + (s.fLabel + ' -> ' + s.tLabel).padEnd(58) +
    ' slope=' + signed(s.slope, 4) + ' corr=' + signed(s.corr) + ' R2=' + fmt(s.r2, 4) + ' t=' + signed(s.t, 1));
}
console.log('');

const F = (label, get) => ({ label, get });
printOls('7a) Controlled halftime features -> 2H excess', [
  F('halftime scoring excess', (r) => r.halfExcess),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('abs margin squared /100', (r) => r.absMarginHalf * r.absMarginHalf / 100),
  F('blowout 16+ at half', (r) => r.absMarginHalf >= 16 ? 1 : 0),
  F('close 0-5 at half', (r) => r.absMarginHalf <= 5 ? 1 : 0),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('margin surprise at half', (r) => r.marginSurpriseHalf),
  F('Q2 minus Q1', (r) => r.q2MinusQ1),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('halfExcess x absMargin/10', (r) => r.halfExcess * r.absMarginHalf / 10),
  F('postseason', (r) => r.seasonType === 'postseason' ? 1 : 0),
], 'secondExcess');
printOls('7b) Controlled halftime features -> Q4 excess', [
  F('halftime scoring excess', (r) => r.halfExcess),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('blowout 16+ at half', (r) => r.absMarginHalf >= 16 ? 1 : 0),
  F('close 0-5 at half', (r) => r.absMarginHalf <= 5 ? 1 : 0),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('halfExcess x absMargin/10', (r) => r.halfExcess * r.absMarginHalf / 10),
], 'q4Excess');
printOls('7b2) Leader/trailer split at half -> 2H excess', [
  F('leader scoring excess', (r) => r.leaderHalfExcess),
  F('trailer scoring excess', (r) => r.trailerHalfExcess),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'secondExcess');
printOls('7b3) Leader/trailer split at half -> Q4 excess', [
  F('leader scoring excess', (r) => r.leaderHalfExcess),
  F('trailer scoring excess', (r) => r.trailerHalfExcess),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'q4Excess');
printOls('7c) Controlled entering-Q4 features -> Q4 excess', [
  F('Q3 scoring excess', (r) => r.q3Excess),
  F('halftime scoring excess', (r) => r.halfExcess),
  F('abs margin entering Q4', (r) => r.absMarginQ3),
  F('abs margin Q3 squared /100', (r) => r.absMarginQ3 * r.absMarginQ3 / 100),
  F('close 0-5 entering Q4', (r) => r.absMarginQ3 <= 5 ? 1 : 0),
  F('blowout 21+ entering Q4', (r) => r.absMarginQ3 >= 21 ? 1 : 0),
  F('favorite margin entering Q4', (r) => r.favMarginQ3),
  F('favorite trailing close Q4', (r) => r.absMarginQ3 <= 8 && r.favMarginQ3 < 0 ? 1 : 0),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('q3Excess x absMarginQ3/10', (r) => r.q3Excess * r.absMarginQ3 / 10),
  F('postseason', (r) => r.seasonType === 'postseason' ? 1 : 0),
], 'q4Excess');
printOls('7c2) Leader/trailer split thru Q3 -> Q4 excess', [
  F('leader scoring excess thru Q3', (r) => r.leaderQ3Excess),
  F('trailer scoring excess thru Q3', (r) => r.trailerQ3Excess),
  F('abs margin entering Q4', (r) => r.absMarginQ3),
  F('close 0-5 entering Q4', (r) => r.absMarginQ3 <= 5 ? 1 : 0),
  F('blowout 21+ entering Q4', (r) => r.absMarginQ3 >= 21 ? 1 : 0),
  F('favorite margin entering Q4', (r) => r.favMarginQ3),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'q4Excess');
printOls('7d) Controlled after-Q1 features -> rest of game excess', [
  F('Q1 scoring excess', (r) => r.q1Excess),
  F('abs margin after Q1', (r) => r.absMarginQ1),
  F('margin surprise after Q1', (r) => r.marginSurpriseQ1),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('q1Excess x absMarginQ1/10', (r) => r.q1Excess * r.absMarginQ1 / 10),
], 'restAfterQ1Excess');

printOls('7e) Quarter pace model entering Q2 -> pace_q2', [
  F('pace_q1', (r) => r.paceQ1),
  F('abs margin after Q1', (r) => r.absMarginQ1),
  F('margin surprise after Q1', (r) => r.marginSurpriseQ1),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('pace_q1 x absMarginQ1/10', (r) => r.paceQ1 * r.absMarginQ1 / 10),
], 'paceQ2');
printOls('7f) Quarter pace model entering Q3 -> pace_q3 (pace_q1 + pace_q2 separate)', [
  F('pace_q1', (r) => r.paceQ1),
  F('pace_q2', (r) => r.paceQ2),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('margin change in Q2', (r) => r.marginChangeQ2),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('pace_q2 x absMarginHalf/10', (r) => r.paceQ2 * r.absMarginHalf / 10),
], 'paceQ3');
printOls('7f2) Half pace aggregate entering Q3 -> pace_q3 (pace_1h only)', [
  F('pace_1h', (r) => r.pace1H),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'paceQ3');
printOls('7g) Quarter pace model entering Q4 -> pace_q4 (pace_q1+q2+q3 separate)', [
  F('pace_q1', (r) => r.paceQ1),
  F('pace_q2', (r) => r.paceQ2),
  F('pace_q3', (r) => r.paceQ3),
  F('abs margin entering Q4', (r) => r.absMarginQ3),
  F('favorite margin entering Q4', (r) => r.favMarginQ3),
  F('margin change in Q3', (r) => r.marginChangeQ3),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
  F('pace_q3 x absMarginQ3/10', (r) => r.paceQ3 * r.absMarginQ3 / 10),
], 'paceQ4');
printOls('7g2) Half+quarter aggregate entering Q4 -> pace_q4 (pace_1h + pace_q3)', [
  F('pace_1h', (r) => r.pace1H),
  F('pace_q3', (r) => r.paceQ3),
  F('abs margin entering Q4', (r) => r.absMarginQ3),
  F('favorite margin entering Q4', (r) => r.favMarginQ3),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'paceQ4');
printOls('7h) Quarter pace model at halftime -> pace_2h (pace_q1 + pace_q2 separate)', [
  F('pace_q1', (r) => r.paceQ1),
  F('pace_q2', (r) => r.paceQ2),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'pace2H');
printOls('7h2) Half pace aggregate at halftime -> pace_2h (pace_1h only)', [
  F('pace_1h', (r) => r.pace1H),
  F('abs halftime margin', (r) => r.absMarginHalf),
  F('favorite margin at half', (r) => r.favMarginHalf),
  F('closing total centered', (r) => r.totalCentered),
  F('abs spread', (r) => r.absSpread),
], 'pace2H');

function walkForward(label, targetKey, models) {
  console.log(label);
  const errors = {}; const biases = {};
  models.forEach((m) => { errors[m.name] = []; biases[m.name] = []; });
  let n = 0;
  for (const season of seasons) {
    const train = rows.filter((r) => r.season < season);
    const test = rows.filter((r) => r.season === season);
    if (train.length < 500 || !test.length) continue;
    const fitted = models.map((m) => {
      const usable = train.filter((r) => Number.isFinite(r[targetKey]) && m.features.every((f) => Number.isFinite(f.get(r))));
      const stats = m.features.map((f) => { const xs = usable.map((r) => f.get(r)); return { mean: mean(xs), sd: sd(xs) || 1 }; });
      const X = usable.map((r) => [1, ...m.features.map((f, i) => (f.get(r) - stats[i].mean) / stats[i].sd)]);
      const fit = ols(X, usable.map((r) => r[targetKey]));
      return { ...m, stats, beta: fit ? fit.beta : null };
    });
    for (const r of test) {
      if (!Number.isFinite(r[targetKey])) continue;
      n++;
      for (const m of fitted) {
        if (!m.beta || !m.features.every((f) => Number.isFinite(f.get(r)))) continue;
        const pred = m.beta[0] + m.features.reduce((s, f, i) => s + m.beta[i + 1] * (f.get(r) - m.stats[i].mean) / m.stats[i].sd, 0);
        errors[m.name].push(Math.abs(pred - r[targetKey]));
        biases[m.name].push(pred - r[targetKey]);
      }
    }
  }
  const baseMae = mean(errors[models[0].name]);
  console.log('  walk-forward n=' + n);
  for (const m of models) {
    const mae = mean(errors[m.name]);
    console.log('  ' + m.name.padEnd(28) + ' MAE=' + fmt(mae) + ' bias=' + signed(mean(biases[m.name])) +
      ' vs baseline ' + signed(baseMae - mae) + ' MAE');
  }
  console.log('');
}
walkForward('8a) Walk-forward after Q1 -> rest of game excess', 'restAfterQ1Excess', [
  { name: 'reset baseline', features: [] },
  { name: 'pace only', features: [F('q1Excess', (r) => r.q1Excess)] },
  { name: 'margin only', features: [F('absMarginQ1', (r) => r.absMarginQ1), F('marginSurpriseQ1', (r) => r.marginSurpriseQ1)] },
  { name: 'pace+margin+market', features: [
    F('q1Excess', (r) => r.q1Excess), F('absMarginQ1', (r) => r.absMarginQ1),
    F('marginSurpriseQ1', (r) => r.marginSurpriseQ1), F('totalCentered', (r) => r.totalCentered),
    F('absSpread', (r) => r.absSpread), F('interaction', (r) => r.q1Excess * r.absMarginQ1 / 10)] },
]);
walkForward('8b) Walk-forward halftime -> 2H excess', 'secondExcess', [
  { name: 'reset baseline', features: [] },
  { name: 'pace only', features: [F('halfExcess', (r) => r.halfExcess)] },
  { name: 'margin only', features: [
    F('absMarginHalf', (r) => r.absMarginHalf), F('blowout16', (r) => r.absMarginHalf >= 16 ? 1 : 0),
    F('close5', (r) => r.absMarginHalf <= 5 ? 1 : 0), F('favMarginHalf', (r) => r.favMarginHalf)] },
  { name: 'full halftime features', features: [
    F('halfExcess', (r) => r.halfExcess), F('absMarginHalf', (r) => r.absMarginHalf),
    F('blowout16', (r) => r.absMarginHalf >= 16 ? 1 : 0), F('close5', (r) => r.absMarginHalf <= 5 ? 1 : 0),
    F('favMarginHalf', (r) => r.favMarginHalf), F('q2MinusQ1', (r) => r.q2MinusQ1),
    F('totalCentered', (r) => r.totalCentered), F('absSpread', (r) => r.absSpread),
    F('interaction', (r) => r.halfExcess * r.absMarginHalf / 10)] },
]);
walkForward('8c) Walk-forward entering Q4 -> Q4 excess', 'q4Excess', [
  { name: 'reset baseline', features: [] },
  { name: 'Q3 pace only', features: [F('q3Excess', (r) => r.q3Excess)] },
  { name: 'margin only', features: [
    F('absMarginQ3', (r) => r.absMarginQ3), F('close5', (r) => r.absMarginQ3 <= 5 ? 1 : 0),
    F('blowout21', (r) => r.absMarginQ3 >= 21 ? 1 : 0), F('favMarginQ3', (r) => r.favMarginQ3)] },
  { name: 'full entering-Q4 features', features: [
    F('q3Excess', (r) => r.q3Excess), F('halfExcess', (r) => r.halfExcess),
    F('absMarginQ3', (r) => r.absMarginQ3), F('close5', (r) => r.absMarginQ3 <= 5 ? 1 : 0),
    F('blowout21', (r) => r.absMarginQ3 >= 21 ? 1 : 0), F('favMarginQ3', (r) => r.favMarginQ3),
    F('favTrailingClose', (r) => r.absMarginQ3 <= 8 && r.favMarginQ3 < 0 ? 1 : 0),
    F('totalCentered', (r) => r.totalCentered), F('absSpread', (r) => r.absSpread),
    F('interaction', (r) => r.q3Excess * r.absMarginQ3 / 10)] },
]);

walkForward('8d) Walk-forward entering Q3 -> pace_q3: quarter pace vs half pace', 'paceQ3', [
  { name: 'reset baseline', features: [] },
  { name: 'pace_1h aggregate', features: [F('pace1H', (r) => r.pace1H)] },
  { name: 'pace_q2 only', features: [F('paceQ2', (r) => r.paceQ2)] },
  { name: 'pace_q1+pace_q2 separate', features: [F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2)] },
  { name: 'quarter pace + margin/market', features: [
    F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2),
    F('absMarginHalf', (r) => r.absMarginHalf), F('favMarginHalf', (r) => r.favMarginHalf),
    F('marginChangeQ2', (r) => r.marginChangeQ2), F('totalCentered', (r) => r.totalCentered),
    F('absSpread', (r) => r.absSpread)] },
]);
walkForward('8e) Walk-forward entering Q4 -> pace_q4: quarter pace vs half pace', 'paceQ4', [
  { name: 'reset baseline', features: [] },
  { name: 'pace_q3 only', features: [F('paceQ3', (r) => r.paceQ3)] },
  { name: 'pace_1h+pace_q3', features: [F('pace1H', (r) => r.pace1H), F('paceQ3', (r) => r.paceQ3)] },
  { name: 'pace_q1+q2+q3 separate', features: [
    F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2), F('paceQ3', (r) => r.paceQ3)] },
  { name: 'quarter pace + margin/market', features: [
    F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2), F('paceQ3', (r) => r.paceQ3),
    F('absMarginQ3', (r) => r.absMarginQ3), F('favMarginQ3', (r) => r.favMarginQ3),
    F('marginChangeQ3', (r) => r.marginChangeQ3), F('totalCentered', (r) => r.totalCentered),
    F('absSpread', (r) => r.absSpread)] },
]);
walkForward('8f) Walk-forward halftime -> pace_2h: quarter pace vs half pace', 'pace2H', [
  { name: 'reset baseline', features: [] },
  { name: 'pace_1h aggregate', features: [F('pace1H', (r) => r.pace1H)] },
  { name: 'pace_q1+pace_q2 separate', features: [F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2)] },
  { name: 'quarter pace + margin/market', features: [
    F('paceQ1', (r) => r.paceQ1), F('paceQ2', (r) => r.paceQ2),
    F('absMarginHalf', (r) => r.absMarginHalf), F('favMarginHalf', (r) => r.favMarginHalf),
    F('totalCentered', (r) => r.totalCentered), F('absSpread', (r) => r.absSpread)] },
]);

console.log('9) Starter minutes descriptive only (full-game minutes, leakage if used live)');
for (const [label, lo, hi] of marginBins) {
  const rs = rows.filter((r) => r.absMarginHalf >= lo && r.absMarginHalf < hi && Number.isFinite(r.starterMin));
  if (rs.length) console.log('  halftime margin ' + label.padEnd(8) + ' n=' + String(rs.length).padStart(5) +
    ' starterMin=' + fmt(mean(rs.map((r) => r.starterMin)), 1) +
    ' 2H=' + signed(mean(rs.map((r) => r.secondExcess))) +
    ' Q4=' + signed(mean(rs.map((r) => r.q4Excess))));
}
console.log('');
console.log('Plain read: candidate features need |t| large in controlled models AND walk-forward MAE improvement.');
console.log('Bucket gaps alone are discovery. Live betting edge still needs recorder quarter/halftime prices.');
