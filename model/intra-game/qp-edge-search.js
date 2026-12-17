#!/usr/bin/env node
// Quarter-break edge search (Wesley 2026-12-17: "find something off of what I told you": extreme quarters, Line Move,
// chained quarters). There are NO historical live lines, so every slice is graded against a PROXY live line:
//   proxy = points banked + closing total x (quarters left / 4), rounded to the nearest .5
// On the 39 recorded breaks the real DraftKings live line sat on average 0.5-2.4 points BELOW this proxy with a
// 2.8-4.0 point spread, so the proxy is rough. Every slice is also graded with the line moved 1.5 points against you.
//
// Honest protocol: discover on seasons 2016-2022, confirm on 2023-2026 (never looked at while searching).
// Every slice x side tested is counted; with N tests at p < 0.005 you expect N x 0.005 false finds by luck.
// Paper bet cost 52c all-in (Robinhood Gold), so a side must win > 52% to make money.
//   node model/intra-game/qp-edge-search.js   -> results/qp-edge-search.md
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../combined/lib.js'), { ok, mean } = L;
const LM = require('../combined/models/line-move.json');
const FE = LM.inputs.filter(k => k !== 'open_total');
const G = L.loadGames({}).filter(r => r.q && r.q.slice(0, 4).every(ok) && ok(r.close) && r.close > 150 && ok(r.total));
const scores = G.map(r => FE.reduce((s, k) => s + LM.weights[k] * (r.x[k] || 0), 0)).sort((a, b) => a - b);
const lmCut = [0.2, 0.4, 0.6, 0.8].map(p => scores[Math.floor(p * scores.length)]);
const COST = 0.52;
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const PROXY = process.argv.includes('--smart') ? 'smart' : 'naive';

// one row per game per break
const B = [];
for (const r of G) {
  const lmS = FE.reduce((s, k) => s + LM.weights[k] * (r.x[k] || 0), 0);
  for (const k of [1, 2, 3]) {
    const banked = r.q.slice(0, k).reduce((a, b) => a + b, 0), reset = banked + r.close * (4 - k) / 4;
    const hm = k === 1 ? r.qm.q1 : k === 2 ? r.qm.h : r.qm.q3, S = ok(r.spread) ? r.spread : 0;
    const fair = fairLiveTotal({ closingTotal: r.close, q1Total: r.q[0], q2Total: k > 1 ? r.q[1] : undefined, q3Total: k > 2 ? r.q[2] : undefined, margin: Math.abs(hm), spreadHome: r.spread }).fairTotal;
    B.push({ season: r.season, k, F: r.total, center: PROXY === 'smart' ? fair : reset, run: banked - r.close * k / 4, last: r.q[k - 1] - r.close / 4,
      am: Math.abs(hm), surprise: hm + S * k / 4, favLead: S === 0 ? 0 : Math.sign(hm) === Math.sign(-S) ? 1 : -1, close: r.close, lm: lmS, absS: Math.abs(S) });
  }
}
// a real book knows the base rates (e.g. the final total sits BELOW the straight closing pace after Q3: overtime is
// rare, garbage time and fouling shape the end). Shift the proxy by the discovery-season median miss per stage so the
// proxy is a 50/50 line on average; a slice must beat THAT, not a line every book already shades.
const SHIFT = {};
for (const k of [1, 2, 3]) { const d = B.filter(r => r.k === k && r.season <= 2022).map(r => r.F - r.center).sort((a, b) => a - b); SHIFT[k] = d[Math.floor(d.length / 2)]; }
for (const r of B) r.line = Math.round(r.center + SHIFT[r.k] - 0.5) + 0.5;
const bin = (v, cuts, labels) => { for (let i = 0; i < cuts.length; i++) if (v <= cuts[i]) return labels[i]; return labels[labels.length - 1]; };
const DIMS = {
  run: r => bin(r.run, [-20, -12, -6, 6, 12, 20], ['run<=-20', 'run-20..-12', 'run-12..-6', 'run-6..6', 'run6..12', 'run12..20', 'run>20']),
  last: r => bin(r.last, [-15, -8, 8, 15], ['lastQ<=-15', 'lastQ-15..-8', 'lastQ-8..8', 'lastQ8..15', 'lastQ>15']),
  margin: r => bin(r.am, [5, 12, 19], ['|m|0-5', '|m|6-12', '|m|13-19', '|m|20+']),
  surprise: r => bin(r.surprise, [-12, -5, 5, 12], ['homeVsSpread<=-12', 'homeVsSpread-12..-5', 'homeVsSpread-5..5', 'homeVsSpread5..12', 'homeVsSpread>12']),
  fav: r => r.favLead > 0 ? 'favLeads' : r.favLead < 0 ? 'dogLeads' : 'pk',
  close: r => bin(r.close, [215, 225, 235], ['close<215', 'close215-225', 'close225-235', 'close>235']),
  lm: r => bin(r.lm, lmCut, ['LM q1(low)', 'LM q2', 'LM q3', 'LM q4', 'LM q5(high)']),
  spread: r => bin(r.absS, [3, 7, 11], ['|spr|0-3', '|spr|3.5-7', '|spr|7.5-11', '|spr|11.5+'])
};
const dimNames = Object.keys(DIMS), slices = [];
for (const k of [1, 2, 3]) {
  slices.push({ k, keys: [], name: 'all' });
  for (const a of dimNames) slices.push({ k, keys: [a] });
  for (let i = 0; i < dimNames.length; i++) for (let j = i + 1; j < dimNames.length; j++) slices.push({ k, keys: [dimNames[i], dimNames[j]] });
}
function grade(rows, side, shift) { // shift > 0 moves the line against you
  let w = 0, n = 0; for (const r of rows) { const line = side > 0 ? r.line + shift : r.line - shift; if (r.F === line) continue; n++; if (side > 0 ? r.F > line : r.F < line) w++; }
  return { n, w, pct: n ? w / n : NaN, z: n ? (w - n / 2) / Math.sqrt(n / 4) : 0, roi: n ? (w - n * COST) / (n * COST) : NaN };
}
const disc = B.filter(r => r.season <= 2022), conf = B.filter(r => r.season >= 2023);
let tests = 0; const finds = [];
for (const sl of slices) {
  const groups = new Map();
  for (const r of disc.filter(r => r.k === sl.k)) { const key = sl.keys.map(d => DIMS[d](r)).join(' & ') || 'all'; (groups.get(key) || groups.set(key, []).get(key)).push(r); }
  for (const [key, rows] of groups) for (const side of [1, -1]) {
    if (rows.length < 80) continue; tests++;
    const g = grade(rows, side, 0);
    if (g.z >= 2.58) finds.push({ k: sl.k, key, keys: sl.keys, side, d: g });
  }
}
// confirmation on held-out seasons
for (const f of finds) {
  const rows = conf.filter(r => r.k === f.k && (f.keys.map(d => DIMS[d](r)).join(' & ') || 'all') === f.key);
  f.c = grade(rows, f.side, 0); f.c15 = grade(rows, f.side, 1.5); f.d15 = grade(B.filter(r => r.season <= 2022 && r.k === f.k && (f.keys.map(d => DIMS[d](r)).join(' & ') || 'all') === f.key), f.side, 1.5);
}
finds.sort((a, b) => b.d.z - a.d.z);
const stage = k => ['', 'after Q1', 'halftime', 'after Q3'][k], pc = x => ok(x) ? (100 * x).toFixed(1) + '%' : '-';
const out = ['# Quarter-break edge search', '', 'Generated ' + new Date().toISOString() + ' by model/intra-game/qp-edge-search.js. ' + G.length + ' games, ' + B.length + ' breaks. Discovery 2016–2022 (' + disc.length + ' breaks), confirmation 2023–2026 (' + conf.length + ' breaks, untouched while searching).', '',
  'Proxy line (' + PROXY + '): ' + (PROXY === 'smart' ? 'the current Quarter Pace fair total' : 'banked + close x quarters left / 4') + ', shifted by the discovery-season median miss (after Q1 ' + SHIFT[1].toFixed(1) + ', halftime ' + SHIFT[2].toFixed(1) + ', after Q3 ' + SHIFT[3].toFixed(1) + ' points) so it is a 50/50 line overall. Breakeven 52.0% (52c all-in).', '',
  '**' + tests + ' slice/side tests** with 80+ discovery games. At p < 0.005 (z ≥ 2.58) luck alone gives about ' + (tests * 0.005).toFixed(1) + ' finds. Found: **' + finds.length + '**.', '',
  '| stage | slice | side | discovery n | disc win % | disc win % (line 1.5 worse) | held-out n | held-out win % | held-out (line 1.5 worse) | held-out ROI | survives? |', '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const f of finds) {
  f.surv = f.c.n >= 40 && f.c.pct > 0.52 && f.c.z >= 1.64 && f.c15.pct > 0.52;
  if (!f.surv && !process.argv.includes('--all')) continue;
  const surv = f.c.n >= 40 && f.c.pct > 0.52 && f.c.z >= 1.64 && f.c15.pct > 0.52;
  f.surv = surv;
  out.push('| ' + stage(f.k) + ' | ' + f.key + ' | ' + (f.side > 0 ? 'Over' : 'Under') + ' | ' + f.d.n + ' | ' + pc(f.d.pct) + ' | ' + pc(f.d15.pct) + ' | ' + f.c.n + ' | ' + pc(f.c.pct) + ' | ' + pc(f.c15.pct) + ' | ' + (ok(f.c.roi) ? (100 * f.c.roi).toFixed(1) + '%' : '-') + ' | ' + (surv ? '**yes**' : 'no') + ' |');
}
out.push('', 'Survives = held-out win % above 52% with z ≥ 1.64 on 40+ games AND still above 52% with the line 1.5 points worse.', '');
// baseline rates (structure of the proxy)
out.push('## Base rates vs the proxy line (all seasons)', '', '| stage | n | Under win % | Over win % |', '|---|---|---|---|');
for (const k of [1, 2, 3]) { const rows = B.filter(r => r.k === k); out.push('| ' + stage(k) + ' | ' + rows.length + ' | ' + pc(grade(rows, -1, 0).pct) + ' | ' + pc(grade(rows, 1, 0).pct) + ' |'); }
out.push('');
fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
out.push('Showing ' + (process.argv.includes('--all') ? 'all finds' : 'only finds that survive the held-out test (' + finds.filter(f => f.surv).length + ' of ' + finds.length + '); --all lists every find') + '.', '');
fs.writeFileSync(path.join(__dirname, 'results', 'qp-edge-search' + (PROXY === 'smart' ? '-smart' : '') + '.md'), out.join('\n') + '\n');
console.log(out.join('\n'));
fs.writeFileSync(path.join(__dirname, 'results', 'qp-edge-search' + (PROXY === 'smart' ? '-smart' : '') + '.json'), JSON.stringify({ tests, finds: finds.map(f => ({ stage: f.k, slice: f.key, side: f.side > 0 ? 'over' : 'under', disc: f.d, held: f.c, held15: f.c15, survives: f.surv })) }, null, 1));
