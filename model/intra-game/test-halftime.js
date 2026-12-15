#!/usr/bin/env node
// Walk-forward backtest: bucket adj fitted on prior seasons only.
// MAE final total: projection vs naive 2*1H vs pregame total
// (joined from data/clean/nba/games.csv total_line/spread_home if present).
// Win% calibration buckets for homeWinProb.
// Run: node model/intra-game/test-halftime.js
'use strict';
const fs = require('fs'), path = require('path');
const { project, fitBuckets } = require('./halftime-projection.js');
const ROOT = path.join(__dirname, '..', '..');
function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
  const h = lines[0].split(',');
  return lines.slice(1).map(l => { const c = l.split(','); const o = {};
    h.forEach((k, i) => o[k] = c[i]); return o; });
}
const rows = readCsv(path.join(__dirname, 'quarters.csv')).map(r => ({
  game_id: r.game_id, season: +r.season, half_total: +r.half_total,
  half_margin_abs: +r.half_margin_abs, half_margin_home: +r.half_margin_home,
  second_half_total: +r.second_half_total, final_total: +r.final_total,
  home_final: +r.home_q1 + +r.home_q2 + +r.home_q3 + +r.home_q4,
  away_final: +r.away_q1 + +r.away_q2 + +r.away_q3 + +r.away_q4,
})).filter(r => isFinite(r.final_total) && r.season);
const pre = new Map();
try {
  for (const g of readCsv(path.join(ROOT, 'data/clean/nba/games.csv')))
    pre.set(g.game_id, { total: parseFloat(g.total_line), spread: parseFloat(g.spread_home) });
} catch (e) { console.log('games.csv join unavailable:', e.message); }
const seasons = [...new Set(rows.map(r => r.season))].sort((a, b) => a - b);
let n = 0, maeP = 0, maeN = 0, maePre = 0, nPre = 0, maePpre = 0;
const calib = {}; // prob bucket -> {n, wins, pSum}
for (const s of seasons) {
  const train = rows.filter(r => r.season < s);
  if (train.length < 500) continue;
  const adj = fitBuckets(train);
  for (const r of rows.filter(r => r.season === s)) {
    const g = pre.get(r.game_id) || {};
    const p = project({ halfTotal: r.half_total, halfMarginHome: r.half_margin_home,
      pregameTotal: isFinite(g.total) ? g.total : null,
      pregameSpreadHome: isFinite(g.spread) ? g.spread : null, adjOverride: adj });
    n++; maeP += Math.abs(p.predFinalTotal - r.final_total);
    maeN += Math.abs(p.naiveFinalTotal - r.final_total);
    if (isFinite(g.total)) { nPre++; maePre += Math.abs(g.total - r.final_total);
      maePpre += Math.abs(p.predFinalTotal - r.final_total); }
    const bk = Math.min(9, Math.floor(p.homeWinProb * 10)) * 10 + '-' +
      (Math.min(9, Math.floor(p.homeWinProb * 10)) * 10 + 10) + '%';
    const c = calib[bk] = calib[bk] || { n: 0, wins: 0, pSum: 0 };
    c.n++; c.pSum += p.homeWinProb; if (r.home_final > r.away_final) c.wins++;
  }
}
console.log(`Walk-forward test games: ${n} (seasons ${seasons.join(',')}, adj from prior seasons only)`);
console.log(`MAE final total  projection ${(maeP / n).toFixed(2)}  naive 2*1H ${(maeN / n).toFixed(2)}` +
  (nPre ? `  | with pregame line n=${nPre}: projection ${(maePpre / nPre).toFixed(2)} vs pregame total ${(maePre / nPre).toFixed(2)}` : '  | no pregame join'));
console.log('\nHome win% calibration: bucket | n | predicted | actual');
for (const k of Object.keys(calib).sort((a, b) => parseInt(a) - parseInt(b))) {
  const c = calib[k];
  console.log(`${k} | ${c.n} | ${(100 * c.pSum / c.n).toFixed(1)}% | ${(100 * c.wins / c.n).toFixed(1)}%`);
}
console.log('\nDescriptive/backtest only — live edge needs live-line CLV test, paper only.');
