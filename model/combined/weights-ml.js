#!/usr/bin/env node
// ML weight tuning for the hypothesis factors: lets the data set the weight of each factor,
// walk-forward by season (fit on earlier seasons only, grade the next one), then checks for bettable edges.
//   node model/combined/weights-ml.js          (under a minute; writes results/weights-ml.{md,json} and models/hypotheses-ml.json)
//
// Two markets, because the factors behave differently against each:
//   CLOSE  target = final total - closing total, all seasons 2016-17 on (graded 2018-19 on)
//   OPEN   target = final total - opening total, 2023-24 on (graded 2025-26 on), missing_sum left out (box-score leak)
// Models: ridge with lambda picked on the last training season, and a tiny neural net (6 tanh units).
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { ok, grade, summarize, pct, f2, mean } = L;
const G = L.loadGames();

const tierDummies = r => ['top', 'bottom'].flatMap(t => [r.tierH === t ? 1 : 0, r.tierA === t ? 1 : 0]);
const FEATS = {
  close: { names: [...L.FEATS9, 'alt_b2b', 'post', 'rest_sum', 'abs_spread', 'close_total', 'win_streak8', 'lose_streak8', 'topH', 'topA', 'botH', 'botA'],
    x: r => [...L.FEATS9.map(k => r.x[k]), r.x.alt_b2b, r.post, Math.min(r.restH, 3) + Math.min(r.restA, 3), Math.abs(r.spread || 0), r.close,
      +(r.streakH >= 8 || r.streakA >= 8), +(r.streakH <= -8 || r.streakA <= -8), ...tierDummies(r)] },
  open: { names: [...L.FEATS9.filter(k => k !== 'missing_sum'), 'alt_b2b', 'rest_sum', 'abs_spread', 'open_total'],
    x: r => [...L.FEATS9.filter(k => k !== 'missing_sum').map(k => k === 'eff_total_gap' ? r.x[k] + r.close - r.open : r.x[k]),
      r.x.alt_b2b, Math.min(r.restH, 3) + Math.min(r.restA, 3), Math.abs(ok(r.sOpen) ? r.sOpen : r.spread || 0), r.open] },
};
const MKT = {
  close: { rows: G.filter(r => ok(r.close)), line: r => r.close, firstTest: 2018 },
  open: { rows: G.filter(r => ok(r.open) && ok(r.openClose)), line: r => r.open, firstTest: 2025 },
};

function pickLambda(tr, F, line) { // inner validation: last training season
  const last = Math.max(...tr.map(r => r.season)), a = tr.filter(r => r.season < last), b = tr.filter(r => r.season === last);
  if (a.length < 300 || b.length < 100) return 30;
  let best = 30, bm = Infinity;
  for (const lam of [1, 10, 30, 100, 300, 1000]) { const m = L.ridge(a.map(F.x), a.map(r => r.total - line(r)), lam);
    const mae = mean(b.map(r => Math.abs(r.total - line(r) - m.predict(F.x(r))))); if (mae < bm) { bm = mae; best = lam; } }
  return best;
}
function walk(market, kind) {
  const M = MKT[market], F = FEATS[market], pred = new Map(), seasons = [...new Set(M.rows.map(r => r.season))].sort();
  for (const S of seasons.filter(s => s >= M.firstTest)) {
    const tr = M.rows.filter(r => r.season < S), te = M.rows.filter(r => r.season === S);
    let m;
    if (kind === 'ridge') m = L.ridge(tr.map(F.x), tr.map(r => r.total - M.line(r)), pickLambda(tr, F, M.line));
    else m = L.mlp(tr.map(F.x), tr.map(r => r.total - M.line(r)), { hidden: 6, l2: 3e-3, epochs: 300 });
    for (const r of te) pred.set(r.id, m.predict(F.x(r)));
  }
  return pred;
}
function score(market, pred) {
  const M = MKT[market], rows = M.rows.filter(r => pred.has(r.id)), out = { n: rows.length };
  out.maeModel = mean(rows.map(r => Math.abs(r.total - M.line(r) - pred.get(r.id))));
  out.maeLine = mean(rows.map(r => Math.abs(r.total - M.line(r))));
  const p = rows.map(r => pred.get(r.id)), y = rows.map(r => r.total - M.line(r)), pm = mean(p), ym = mean(y);
  out.corr = p.reduce((s, v, i) => s + (v - pm) * (y[i] - ym), 0) / Math.sqrt(p.reduce((s, v) => s + (v - pm) ** 2, 0) * y.reduce((s, v) => s + (v - ym) ** 2, 0));
  out.th = {};
  for (const th of [1, 2, 3, 4]) { const res = [], clv = [];
    for (const r of rows) { const c = pred.get(r.id); if (Math.abs(c) < th) continue; const w = grade(Math.sign(c), r.total, M.line(r)); if (w != null) res.push(w);
      if (market === 'open') clv.push(Math.sign(c) * (r.openClose - r.open)); }
    out.th[th] = summarize(res, { clv }); }
  return out;
}
const results = {}, lines = ['# ML factor weights: walk-forward results', '', `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/weights-ml.js\`.`, '',
  'Each season is predicted by a model fit only on earlier seasons. "Corr" is the out-of-sample correlation between the predicted and actual (total - line). Breakeven 52.4% (-110) / 52.0% (Robinhood 50c + fees).', ''];
for (const market of ['close', 'open']) for (const kind of ['ridge', 'mlp']) {
  const s = score(market, walk(market, kind)); results[market + '_' + kind] = s;
  lines.push(`## ${market.toUpperCase()} line, ${kind}: ${s.n} games graded, corr ${s.corr.toFixed(3)}, MAE model ${s.maeModel.toFixed(2)} vs line ${s.maeLine.toFixed(2)}`, '',
    '| Threshold (pts) | Bets | Win % (95% CI) | ROI -110 | ROI RH 50c | CLV pts |', '|---|---|---|---|---|---|');
  for (const [th, t] of Object.entries(s.th)) lines.push(`| ${th} | ${t.n} | ${pct(t.win)} (${pct(t.lo)}-${pct(t.hi)}) | ${pct(t.roi110)} | ${pct(t.roiRH)} | ${t.clvN ? f2(t.clv) : '-'} |`);
  lines.push('');
  console.log(market, kind, 'corr', s.corr.toFixed(3), 'MAE', s.maeModel.toFixed(2), 'vs', s.maeLine.toFixed(2), Object.entries(s.th).map(([k, t]) => `|c|>=${k}: ${t.n} ${pct(t.win)} RH ${pct(t.roiRH)}${t.clvN ? ' CLV ' + f2(t.clv) : ''}`).join('  '));
}
// final weights on all data, for use as a pregame model (paper only)
const models = {};
for (const market of ['close', 'open']) { const M = MKT[market], F = FEATS[market], lam = pickLambda(M.rows, F, M.line);
  const m = L.ridge(M.rows.map(F.x), M.rows.map(r => r.total - M.line(r)), lam);
  models[market] = { target: 'final total - ' + market + ' total', lambda: lam, n: M.rows.length, intercept: +m.b0.toFixed(4),
    weights: Object.fromEntries(F.names.map((k, i) => [k, +m.w[i].toFixed(4)])), residualSd: 18.0 };
  lines.push(`## Final ${market} weights (all ${M.rows.length} games, lambda ${lam})`, '', '| Factor | Weight (pts per unit) |', '|---|---|',
    ...F.names.map((k, i) => `| ${k} | ${m.w[i].toFixed(3)} |`), `| intercept | ${m.b0.toFixed(3)} |`, ''); }
const dir = path.join(__dirname, 'results'), mdir = path.join(__dirname, 'models');
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(mdir, { recursive: true });
fs.writeFileSync(path.join(dir, 'weights-ml.md'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'weights-ml.json'), JSON.stringify(results, null, 1));
fs.writeFileSync(path.join(mdir, 'hypotheses-ml.json'), JSON.stringify({ built: new Date().toISOString(), paperOnly: true, features: { close: FEATS.close.names, open: FEATS.open.names }, models }, null, 1));
console.log('wrote results/weights-ml.md and models/hypotheses-ml.json');
