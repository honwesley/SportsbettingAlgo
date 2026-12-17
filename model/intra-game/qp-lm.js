#!/usr/bin/env node
// Quarter Pace x Line Move (Wesley 2026-12-17): does what the Line Move model says about the total help predict how
// each quarter scores, and does a chained quarter-by-quarter model (Q2 depends on Q1, Q3 on Q1+Q2, Q4 on all three)
// beat the current Quarter Pace fair total at each break?
//
// Inputs per game: closing total, final total (OT included), Q1/Q2/Q3/Q4 totals, and two Line Move signals:
//   lm_score  = the Line Move model's factor score (pace, efficiency vs the close, back-to-backs, 3pt luck, O/U form,
//               FT rate, altitude, tanking) with its fitted weights. Known for every game since 2016.
//   lm_pred / lm_actual / lm_left = predicted open->close move (walk-forward by month), the move that actually happened,
//               and what was left over (predicted - actual: the market did not move as far as Line Move said).
//               Needs an opener: Feb 2024 onward only (~3,500 games).
//
// Part 1: how each quarter's pace (quarter total - close/4) and final - close relate to the Line Move signals.
// Part 2: three chained quarter models (+ Q4/OT) fit WITH and WITHOUT the Line Move signals, walk-forward by season;
//         at each break the fair total = points banked + the chain's expected remaining quarters.
// Part 3: the same on the opener sample with lm_pred / lm_left (walk-forward by month, it is short).
// Part 4: recorded live breaks vs the real live line.
//   node model/intra-game/qp-lm.js   -> results/qp-lm.md
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../combined/lib.js'), { ok, mean } = L;
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const LM = require('../combined/models/line-move.json');
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const f2 = (x, d = 2) => ok(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : '-', f = (x, d = 2) => ok(x) ? x.toFixed(d) : '-';

// ---------- data ----------
const G = L.loadGames({ betfairOpens: true }).filter(r => r.q && r.q.slice(0, 4).every(ok) && ok(r.close) && r.close > 150)
  .sort((a, b) => a.date.localeCompare(b.date));
const FE = LM.inputs.filter(k => k !== 'open_total');
for (const r of G) {
  r.lm_score = FE.reduce((s, k) => s + LM.weights[k] * (r.x[k] || 0), 0);
  r.reg = r.q[0] + r.q[1] + r.q[2] + r.q[3];
  r.q4ot = r.total - r.q[0] - r.q[1] - r.q[2];
  r.pace = [r.q[0], r.q[1], r.q[2], r.q4ot].map(x => x - r.close / 4);
}
// walk-forward Line Move prediction (same as model/combined/line-move.js) for games with an opener
const xOf = r => [...FE.map(k => k === 'eff_total_gap' ? r.x[k] + r.close - r.open : r.x[k]), r.open];
const OG = G.filter(r => ok(r.open) && ok(r.openClose));
for (const m of [...new Set(OG.map(r => r.date.slice(0, 7)))].sort()) {
  const tr = OG.filter(r => r.date.slice(0, 7) < m); if (tr.length < 500) continue;
  const fit = L.ridge(tr.map(xOf), tr.map(r => r.openClose - r.open), 30);
  for (const r of OG.filter(r => r.date.slice(0, 7) === m)) { r.lm_pred = fit.predict(xOf(r)); r.lm_actual = r.openClose - r.open; r.lm_left = r.lm_pred - r.lm_actual; }
}
const OP = OG.filter(r => ok(r.lm_pred));

// ---------- Part 1: descriptive ----------
const out = ['# Quarter Pace x Line Move', '', 'Generated ' + new Date().toISOString() + ' by model/intra-game/qp-lm.js. ' + G.length + ' games with quarters (2016–2026); ' + OP.length + ' with a walk-forward Line Move prediction (' + (OP[0] || {}).date?.slice(0, 10) + ' on).', '',
  'Pace = quarter total minus close/4 (Q4 includes overtime). Positive = scored more than the closing total implied.', ''];
function bucketTable(title, rows, key, cuts, labels) {
  out.push('### ' + title, '', '| ' + key + ' | games | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close | over % |', '|---|---|---|---|---|---|---|---|');
  for (let i = 0; i < labels.length; i++) {
    const b = rows.filter(r => r[key] > cuts[i] && r[key] <= cuts[i + 1]); if (!b.length) continue;
    const se = L.sd(b.map(r => r.total - r.close)) / Math.sqrt(b.length);
    out.push('| ' + labels[i] + ' | ' + b.length + ' | ' + [0, 1, 2, 3].map(j => f2(mean(b.map(r => r.pace[j])))).join(' | ') + ' | ' + f2(mean(b.map(r => r.total - r.close))) + ' ± ' + f(se, 2) + ' | ' + f(100 * mean(b.filter(r => r.total !== r.close).map(r => r.total > r.close ? 1 : 0)), 1) + '% |');
  }
  out.push('');
}
const qs = (rows, k) => { const v = rows.map(r => r[k]).sort((a, b) => a - b); return [0.1, 0.3, 0.7, 0.9].map(p => v[Math.floor(p * v.length)]); };
out.push('## Part 1: how each quarter relates to the close, by what Line Move says', '');
{ const c = qs(G, 'lm_score'); bucketTable('By Line Move factor score (all games; high = factors point to a higher total)', G, 'lm_score', [-Infinity, ...c, Infinity], ['bottom 10%', '10–30%', 'middle 40%', '70–90%', 'top 10%']); }
bucketTable('By Line Move predicted move (opener sample)', OP, 'lm_pred', [-Infinity, -1.5, -0.5, 0.5, 1.5, Infinity], ['≤ −1.5 (down)', '−1.5 to −0.5', 'flat', '+0.5 to +1.5', '≥ +1.5 (up)']);
bucketTable('By how far the market moved (opener sample)', OP, 'lm_actual', [-Infinity, -2.5, -0.5, 0.5, 2.5, Infinity], ['dropped 3+', 'dropped 1–2.5', 'no move', 'rose 1–2.5', 'rose 3+']);
bucketTable('By what was left over: predicted − actual move (opener sample; + = should have gone higher)', OP, 'lm_left', [-Infinity, -2, -0.75, 0.75, 2, Infinity], ['≤ −2', '−2 to −0.75', 'about right', '+0.75 to +2', '≥ +2']);
// correlations
const corr = (a, b) => { const ma = mean(a), mb = mean(b); let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += (a[i] - ma) * (b[i] - mb); x += (a[i] - ma) ** 2; y += (b[i] - mb) ** 2; } return s / Math.sqrt(x * y); };
out.push('### Correlations (|r| below ~' + f(2 / Math.sqrt(G.length), 3) + ' all games / ~' + f(2 / Math.sqrt(OP.length), 3) + ' opener sample is noise)', '', '| signal | sample | Q1 pace | Q2 pace | Q3 pace | Q4+OT pace | final − close |', '|---|---|---|---|---|---|---|');
for (const [k, rows] of [['lm_score', G], ['lm_score', OP], ['lm_pred', OP], ['lm_actual', OP], ['lm_left', OP]])
  out.push('| ' + k + ' | ' + (rows === G ? 'all' : 'opener') + ' | ' + [0, 1, 2, 3].map(j => f2(corr(rows.map(r => r[k]), rows.map(r => r.pace[j])), 3)).join(' | ') + ' | ' + f2(corr(rows.map(r => r[k]), rows.map(r => r.total - r.close)), 3) + ' |');
out.push('', 'Quarter-to-quarter carry (does a hot quarter continue?):', '', '| | Q2 pace | Q3 pace | Q4+OT pace |', '|---|---|---|---|');
for (let i = 0; i < 3; i++) out.push('| Q' + (i + 1) + ' pace | ' + [1, 2, 3].map(j => j > i ? f2(corr(G.map(r => r.pace[i]), G.map(r => r.pace[j])), 3) : '').join(' | ') + ' |');
out.push('');

// ---------- Part 2/3: chained quarter models ----------
// quarter j (0..3) model: pace_j ~ earlier paces + |margin| entering it + |spread| + close + (Line Move signals)
const absMarg = (r, j) => j === 0 ? 0 : Math.abs(j === 1 ? r.qm.q1 : j === 2 ? r.qm.h : r.qm.q3);
const xq = (r, j, pace, lmKeys) => [r.close - 224, Math.abs(ok(r.spread) ? r.spread : 0), ...[0, 1, 2].map(i => i < j ? pace[i] : 0),
  Math.min(35, absMarg(r, j)), j === 3 && absMarg(r, j) <= 5 ? 1 : 0, ...lmKeys.filter(k => k !== 'EXT').map(k => r[k]),
  // EXT: nonlinear terms for extreme quarters (Wesley: a 79-point Q1 is unsustainable). Hinges past +/-10 and +/-18 on each
  // played quarter's pace and on the running total pace, so a crazy quarter can regress harder than a normal one.
  ...(lmKeys.includes('EXT') ? (() => { const run = pace.slice(0, j).reduce((a, b) => a + b, 0), h = []; for (const v of [...[0, 1, 2].map(i => i < j ? pace[i] : 0), run])
    h.push(Math.max(0, v - 10), Math.max(0, v - 18), Math.min(0, v + 10), Math.min(0, v + 18)); return h; })() : [])];
function fitChain(train, lmKeys) {
  const ms = [0, 1, 2, 3].map(j => L.ridge(train.map(r => xq(r, j, r.pace, lmKeys)), train.map(r => r.pace[j]), 30));
  const m = { ms, lmKeys, sd: [1, 1, 1, 1] };
  m.sd = [0, 1, 2, 3].map(k => L.sd(train.map(r => r.total - chainPredict(m, r, k).fair)));
  return m;
}
// fair total after k quarters (k = 0 pregame .. 3): observed paces for done quarters, predicted for the rest, chained
function chainFair(ms, r, k, lmKeys) {
  const p = r.pace.slice(0, k);
  for (let j = k; j < 4; j++) p.push(ms[j].predict(xq(r, j, p, lmKeys)));
  // margin entering an unplayed quarter is unknown: xq uses the last known margin (absMarg reads real data only for j <= k)
  return r.close + p.reduce((a, b) => a + b, 0);
}
function chainPredict(m, r, k) {
  // only margins known at stage k may be used: mask later margins
  const rr = { ...r, qm: { q1: k >= 1 ? r.qm.q1 : 0, h: k >= 2 ? r.qm.h : k >= 1 ? r.qm.q1 : 0, q3: k >= 3 ? r.qm.q3 : k >= 2 ? r.qm.h : k >= 1 ? r.qm.q1 : 0 } };
  return { fair: chainFair(m.ms, rr, k, m.lmKeys), sd: m.sd[k] };
}
function currentPredict(r, k) {
  if (k === 0) return { fair: r.close, sd: 18 };
  const c = fairLiveTotal({ closingTotal: r.close, q1Total: r.q[0], q2Total: k > 1 ? r.q[1] : undefined, q3Total: k > 2 ? r.q[2] : undefined, margin: absMarg(r, k), spreadHome: r.spread });
  return { fair: c.fairTotal, sd: c.residualSd };
}
function evaluate(title, rows, splits, variants) {
  // splits: [{test, train}], variants: {name: lmKeys | 'current'}
  const acc = {}; for (const k of [0, 1, 2, 3]) { acc[k] = {}; for (const v in variants) acc[k][v] = { ae: [], ll: [], split: {} }; }
  for (const sp of splits) {
    const fits = {}; for (const [v, keys] of Object.entries(variants)) if (keys !== 'current') fits[v] = fitChain(sp.train, keys);
    for (const r of sp.test) for (const k of [0, 1, 2, 3]) {
      const banked = r.q.slice(0, k).reduce((a, b) => a + b, 0), line = Math.round(k === 0 ? r.close - 0.5 : banked + r.close * (4 - k) / 4) + 0.5;
      if (r.total === line) continue; const over = r.total > line ? 1 : 0;
      for (const v in variants) {
        const p = variants[v] === 'current' ? currentPredict(r, k) : chainPredict(fits[v], r, k);
        const po = Math.min(1 - 1e-4, Math.max(1e-4, Phi((p.fair - line) / p.sd))), ll = -Math.log(over ? po : 1 - po);
        const a = acc[k][v]; a.ae.push(Math.abs(r.total - p.fair)); a.ll.push(ll); (a.split[sp.label] ??= []).push(ll);
      }
    }
  }
  const names = Object.keys(variants), base = names[0];
  out.push('### ' + title, '', '| stage | ' + names.map(n => n + ' MAE | ' + n + ' log loss').join(' | ') + ' | ' + names.slice(1).map(n => n + ' beats ' + base + ' (splits)').join(' | ') + ' |',
    '|' + '---|'.repeat(1 + 2 * names.length + names.length - 1));
  for (const k of [0, 1, 2, 3]) {
    const labels = Object.keys(acc[k][base].split);
    out.push('| ' + ['pregame', 'after Q1', 'halftime', 'after Q3'][k] + ' | ' + names.map(n => f(mean(acc[k][n].ae)) + ' | ' + f(mean(acc[k][n].ll), 4)).join(' | ') + ' | ' +
      names.slice(1).map(n => labels.filter(l => mean(acc[k][n].split[l]) < mean(acc[k][base].split[l])).length + '/' + labels.length).join(' | ') + ' |');
  }
  out.push('');
  return acc;
}
out.push('## Part 2: chained quarter models, all games (walk-forward by season, 2019–2026)', '',
  'chain = Q1 model, then Q2 given Q1, Q3 given Q1+Q2, Q4/OT given all three (each quarter its own weights; unplayed quarters are fed the chain\'s own predictions). "current" = the live Quarter Pace model; at pregame it is just the closing total.', '');
const seasons = [...new Set(G.map(r => r.season))].sort().filter(s => s >= 2019);
const accA = evaluate('Does adding the Line Move factor score help? (n=' + G.filter(r => r.season >= 2019).length + ' test games)', G,
  seasons.map(s => ({ label: String(s), test: G.filter(r => r.season === s), train: G.filter(r => r.season < s) })),
  { 'chain': [], 'chain+LM': ['lm_score'], 'chain+extreme': ['EXT'], current: 'current' });
const months = [...new Set(OP.map(r => r.date.slice(0, 7)))].sort();
const splitsB = []; for (const m of months) { const tr = OP.filter(r => r.date.slice(0, 7) < m), te = OP.filter(r => r.date.slice(0, 7) === m); if (tr.length >= 800 && te.length) splitsB.push({ label: m, test: te }); }
out.push('## Part 3: opener sample, with the predicted move and the leftover move (walk-forward by month)', '');
const accB = evaluate('Line Move prediction / leftover (test months ' + (splitsB[0] || {}).label + ' to ' + (splitsB[splitsB.length - 1] || {}).label + ', n=' + splitsB.reduce((s, x) => s + x.test.length, 0) + ')', OP,
  splitsB.map(s => ({ ...s, train: OP.filter(r => r.date.slice(0, 7) < s.label) })),
  { 'chain': [], 'chain+LM pred': ['lm_pred'], 'chain+LM pred+left': ['lm_pred', 'lm_left', 'lm_score'], current: 'current' });

// ---------- Part 4: recorded live breaks ----------
const byGid = new Map(G.map(r => [r.id.replace('nba:', ''), r]));
const qpd = path.join(__dirname, 'quarter-pace-data'), live = [];
for (const fn of fs.existsSync(qpd) ? fs.readdirSync(qpd).filter(n => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)) : []) {
  const lines = fs.readFileSync(path.join(qpd, fn), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  for (const b of lines) { if (b.type !== 'break' || !b.clean || !ok(b.live_total)) continue; const g = byGid.get(b.gid); if (!g || g.total === b.live_total) continue; live.push({ b, g }); }
}
out.push('## Part 4: recorded live breaks vs the real live line', '');
if (live.length) {
  const first = live.map(x => x.g.date).sort()[0].slice(0, 10), tr = G.filter(r => r.date.slice(0, 10) < first);
  const fits = { chain: fitChain(tr, []), 'chain+LM': fitChain(tr, ['lm_score']) };
  const res = { current: [], chain: [], 'chain+LM': [] };
  for (const { b, g } of live) { const k = { endQ1: 1, halftime: 2, endQ3: 3 }[b.stage], over = g.total > b.live_total ? 1 : 0;
    for (const v in res) { const p = v === 'current' ? currentPredict(g, k) : chainPredict(fits[v], g, k); res[v].push((Phi((p.fair - b.live_total) / p.sd) - over) ** 2); } }
  out.push(live.length + ' clean breaks whose game is in games.csv. Brier (coin = 0.250): ' + Object.entries(res).map(([v, a]) => v + ' ' + f(mean(a), 3)).join(', ') + '. Too few to separate the models.', '');
} else out.push('No recorded breaks matched games.csv yet (the newest games may not be in the cleaned data).', '');

fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'results', 'qp-lm.md'), out.join('\n') + '\n');
console.log(out.join('\n'));
