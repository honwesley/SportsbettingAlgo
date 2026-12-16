#!/usr/bin/env node
// Pace persistence check (Wesley runs this; Muse interprets the output).
// Question: if the first half scores faster than expected, does that pace
// hold in the second half, or does the second half reset to expectation?
//
// Data:
//   model/intra-game/quarters.csv  (half/second-half totals by game)
//   data/clean/nba/games.csv       (closing total_line by game)
//
// Run:
//   cd ~/Documents/SportbettingAlgo
//   node model/intra-game/pace-persistence.js
//
// Definitions:
//   halfExcess   = first-half total  - closing total / 2
//   secondExcess = second-half total - closing total / 2
//   slope        = extra second-half points per extra first-half point
//                  above expectation. Slope near 0 = pace does not hold.
//                  Slope near 1 = pace fully holds.
// Note: this is scoring pace (points), not true possession pace.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const QUARTERS = path.join(__dirname, 'quarters.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');

function readCsv(file) {
  if (!fs.existsSync(file)) {
    console.error('Missing file: ' + file);
    process.exit(1);
  }
  const text = fs.readFileSync(file, 'utf8').trim();
  const lines = text.split(/\r?\n/);
  const header = parseLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const cols = parseLine(line);
    const row = {};
    header.forEach((h, i) => { row[h] = cols[i]; });
    return row;
  });
}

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

function mean(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function slope(xs, ys) {
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) * (xs[i] - mx);
  }
  return den === 0 ? NaN : num / den;
}

function corr(xs, ys) {
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) * (xs[i] - mx);
    dy += (ys[i] - my) * (ys[i] - my);
  }
  return dx === 0 || dy === 0 ? NaN : num / Math.sqrt(dx * dy);
}

function fmt(x, digits) {
  const d = digits == null ? 2 : digits;
  return Number.isFinite(x) ? x.toFixed(d) : 'n/a';
}

function signed(x, digits) {
  const d = digits == null ? 1 : digits;
  if (!Number.isFinite(x)) return 'n/a';
  return (x >= 0 ? '+' : '') + x.toFixed(d);
}

function marginBucket(margin) {
  if (margin <= 5) return '0-5';
  if (margin <= 10) return '6-10';
  if (margin <= 15) return '11-15';
  if (margin <= 20) return '16-20';
  return '21+';
}

const closingTotal = new Map();
for (const g of readCsv(GAMES)) {
  const total = parseFloat(g.total_line);
  if (g.game_id && Number.isFinite(total)) closingTotal.set(g.game_id, total);
}

const rows = [];
for (const q of readCsv(QUARTERS)) {
  const total = closingTotal.get(q.game_id);
  const half = parseFloat(q.half_total);
  const second = parseFloat(q.second_half_total);
  const finalTotal = parseFloat(q.final_total);
  const margin = parseFloat(q.half_margin_abs);
  const season = parseInt(q.season, 10);
  if (![total, half, second, finalTotal, margin, season].every(Number.isFinite)) continue;
  rows.push({
    season,
    total,
    half,
    second,
    finalTotal,
    margin,
    halfExcess: half - total / 2,
    secondExcess: second - total / 2,
    finalDiff: finalTotal - total,
  });
}

if (!rows.length) {
  console.error('No joined games. Check quarters.csv game_id vs games.csv game_id.');
  process.exit(1);
}

const seasons = [...new Set(rows.map((r) => r.season))].sort((a, b) => a - b);
const overallSlope = slope(rows.map((r) => r.halfExcess), rows.map((r) => r.secondExcess));
const overallCorr = corr(rows.map((r) => r.halfExcess), rows.map((r) => r.secondExcess));

console.log('PACE PERSISTENCE CHECK');
console.log('joined games: ' + rows.length + '  seasons: ' + seasons[0] + '-' + seasons[seasons.length - 1]);
console.log('mean first-half excess vs closing/2:  ' + signed(mean(rows.map((r) => r.halfExcess)), 2));
console.log('mean second-half excess vs closing/2: ' + signed(mean(rows.map((r) => r.secondExcess)), 2));
console.log('overall slope (2H excess per 1H excess): ' + fmt(overallSlope, 3));
console.log('overall corr: ' + fmt(overallCorr, 3));
console.log('');

console.log('By halftime margin:');
for (const label of ['0-5', '6-10', '11-15', '16-20', '21+']) {
  const rs = rows.filter((r) => marginBucket(r.margin) === label);
  if (!rs.length) continue;
  const s = slope(rs.map((r) => r.halfExcess), rs.map((r) => r.secondExcess));
  console.log('  margin ' + label.padEnd(5) + ' n=' + String(rs.length).padStart(5) +
    '  slope=' + fmt(s, 3) +
    '  mean2HExcess=' + signed(mean(rs.map((r) => r.secondExcess)), 2));
}
console.log('');

console.log('By first-half excess bucket (vs closing total / 2):');
const bins = [[-Infinity, -15], [-15, -10], [-10, -5], [-5, 0], [0, 5], [5, 10], [10, 15], [15, Infinity]];
for (const [lo, hi] of bins) {
  const rs = rows.filter((r) => r.halfExcess >= lo && r.halfExcess < hi);
  if (!rs.length) continue;
  const loLabel = lo === -Infinity ? '-inf' : signed(lo, 0);
  const hiLabel = hi === Infinity ? '+inf' : signed(hi, 0);
  const overPct = 100 * rs.filter((r) => r.finalDiff > 0).length / rs.length;
  console.log('  ' + (loLabel + ' to ' + hiLabel).padEnd(12) +
    ' n=' + String(rs.length).padStart(5) +
    '  1HExcess=' + signed(mean(rs.map((r) => r.halfExcess))) +
    '  2HExcess=' + signed(mean(rs.map((r) => r.secondExcess))) +
    '  final-closing=' + signed(mean(rs.map((r) => r.finalDiff))) +
    '  over=' + fmt(overPct, 1) + '%');
}
console.log('');

console.log('Season slopes:');
for (const season of seasons) {
  const rs = rows.filter((r) => r.season === season);
  const s = slope(rs.map((r) => r.halfExcess), rs.map((r) => r.secondExcess));
  console.log('  ' + season + ' n=' + String(rs.length).padStart(5) + '  slope=' + fmt(s, 3));
}
console.log('');

// Walk-forward halftime projection comparison.
// Offsets are fitted on prior seasons only, then applied to the next season.
const variants = [
  'current 70% pace',
  '50% pace',
  '30% pace',
  '10% pace',
  '0% pace reset',
  '0% + margin offset',
];
const absErr = {};
variants.forEach((v) => { absErr[v] = []; });
let wfN = 0;

for (const season of seasons) {
  const train = rows.filter((r) => r.season < season);
  const test = rows.filter((r) => r.season === season);
  if (train.length < 500 || !test.length) continue;

  const secondOffset = mean(train.map((r) => r.second - r.total / 2));
  const halfOffset = mean(train.map((r) => r.half - r.total / 2));
  const bucketSecondOffset = {};
  const bucketAdj = {};
  for (const label of ['0-5', '6-10', '11-15', '16-20', '21+']) {
    const br = train.filter((r) => marginBucket(r.margin) === label);
    bucketSecondOffset[label] = br.length ? mean(br.map((r) => r.second - r.total / 2)) : secondOffset;
    bucketAdj[label] = br.length ? mean(br.map((r) => r.second - r.half)) : -2.6;
  }

  for (const r of test) {
    wfN++;
    const excess = r.half - (r.total / 2 + halfOffset);
    const label = marginBucket(r.margin);
    const preds = {
      'current 70% pace': r.half + 0.7 * (r.half + bucketAdj[label]) + 0.3 * (r.total / 2),
      '50% pace': r.half + r.total / 2 + secondOffset + 0.5 * excess,
      '30% pace': r.half + r.total / 2 + secondOffset + 0.3 * excess,
      '10% pace': r.half + r.total / 2 + secondOffset + 0.1 * excess,
      '0% pace reset': r.half + r.total / 2 + secondOffset,
      '0% + margin offset': r.half + r.total / 2 + bucketSecondOffset[label],
    };
    for (const v of variants) absErr[v].push(Math.abs(preds[v] - r.finalTotal));
  }
}

console.log('Walk-forward halftime projection MAE (n=' + wfN + ', lower is better):');
const mae = {};
for (const v of variants) {
  mae[v] = absErr[v].length ? mean(absErr[v]) : NaN;
  console.log('  ' + v.padEnd(20) + ' MAE=' + fmt(mae[v], 3));
}
console.log('');

const pacePersists = overallSlope >= 0.1 ? 1 : 0;
console.log('PACE_SLOPE=' + fmt(overallSlope, 3));
console.log('CURRENT_MAE=' + fmt(mae['current 70% pace'], 3));
console.log('RESET_MAE=' + fmt(mae['0% pace reset'], 3));
console.log('PACE_PERSISTS=' + pacePersists);
console.log('Plain read: slope near 0 means a fast first half is mostly banked points, not a faster second half.');
