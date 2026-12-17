#!/usr/bin/env node
// Quarter Pace reset-line curve (Wesley 2026-12-17: "include that discrepancy in the model").
// RESET LINE at a break = points banked + closing total x quarters left / 4, shifted by the typical miss so it is a
// 50/50 line (the final lands a bit under the straight closing pace: overtime is rare, garbage time slows the end).
// GAP = live line - reset line. If the book sits ABOVE the reset (extrapolating a hot quarter), the Under wins more often.
// This script measures, per break, P(final < reset + gap) for gaps -15..+15 from history, checks that a curve fit
// on 2016-22 holds on 2023-26, and saves it to models/reset-curve.json for the watcher.
//   node model/intra-game/qp-reset-curve.js   -> results/qp-reset-curve.md, models/reset-curve.json
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../combined/lib.js'), { ok, mean } = L;
const G = L.loadGames({}).filter(r => r.q && r.q.slice(0, 4).every(ok) && ok(r.close) && r.close > 150 && ok(r.total));
const STAGES = { endQ1: 1, halftime: 2, endQ3: 3 };
const GAPS = []; for (let g = -15; g <= 15; g += 0.5) GAPS.push(g);
const miss = (rows, k) => rows.map(r => r.total - (r.q.slice(0, k).reduce((a, b) => a + b, 0) + r.close * (4 - k) / 4)).sort((a, b) => a - b);
const median = a => a[Math.floor(a.length / 2)];
// P(final < reset + gap) with half credit for exact landings (integers vs .5 lines)
const pUnder = (m, shift, gap) => { let u = 0; for (const x of m) { const d = x - shift; if (d < gap) u++; else if (d === gap) u += 0.5; } return u / m.length; };
function curve(rows, k) { const m = miss(rows, k), shift = median(m); return { shift, n: m.length, sd: L.sd(m), iqrSd: (m[Math.floor(0.75 * m.length)] - m[Math.floor(0.25 * m.length)]) / 1.349,
  under: GAPS.map(g => +pUnder(m, shift, g).toFixed(4)) }; }
const out = ['# Quarter Pace reset-line curve', '', 'Generated ' + new Date().toISOString() + ' by model/intra-game/qp-reset-curve.js. ' + G.length + ' games.', '',
  'Reset line = banked + close x quarters left / 4 + typical miss. Gap = live line − reset line. Table: how often the final finished UNDER the live line.', ''];
const model = { built: new Date().toISOString(), games: G.length, gaps: GAPS, stages: {} };
for (const [stage, k] of Object.entries(STAGES)) {
  const disc = curve(G.filter(r => r.season <= 2022), k), all = curve(G, k), held = G.filter(r => r.season >= 2023), hm = miss(held, k);
  out.push('## ' + stage + ' (typical miss ' + all.shift.toFixed(1) + ' pts; spread sd ' + all.sd.toFixed(1) + ')', '', '| live line vs reset | Under win % (fit 2016–22) | Under win % held out 2023–26 (n=' + held.length + ') | all seasons |', '|---|---|---|---|');
  for (const g of [-9, -6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6, 9]) {
    const i = GAPS.indexOf(g);
    out.push('| ' + (g > 0 ? '+' : '') + g + ' | ' + (100 * disc.under[i]).toFixed(1) + '% | ' + (100 * pUnder(hm, disc.shift, g)).toFixed(1) + '% | ' + (100 * all.under[i]).toFixed(1) + '% |');
  }
  out.push('');
  model.stages[stage] = { shift: +all.shift.toFixed(2), sd: +all.sd.toFixed(2), iqrSd: +all.iqrSd.toFixed(2), under: all.under };
}
out.push('Caveat: this assumes the live book\'s gap from the reset is noise. A real book moves off the reset for reasons (injuries, foul trouble, rotations), so on real lines the curve overstates the edge until recorded breaks confirm it.', '');
fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true }); fs.mkdirSync(path.join(__dirname, 'models'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'results', 'qp-reset-curve.md'), out.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'models', 'reset-curve.json'), JSON.stringify(model) + '\n');
console.log(out.join('\n'));
