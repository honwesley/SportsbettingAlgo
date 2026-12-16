#!/usr/bin/env node
// Combined Net: ONE neural network that takes every hypothesis factor plus the Strength of Teams context as inputs
// and predicts final total - closing total. The individual models are untouched; this is an extra, separate model.
//   node model/combined/combined-net.js    (a few minutes; writes results/combined-net.{md,json} and models/combined-net.json)
//
// Inputs (all known before tip): the 8 hypothesis factors (pace, efficiency, back-to-backs, 3pt luck, O/U form,
// FT rate, altitude, tanking; missing_sum left out because it is a box-score leak and 0 for upcoming games),
// altitude + visitor B2B, playoffs, each team's rest, win %, rank and tier combo (Strength of Teams), win/lose
// streaks (H-NBA-108/109), spread and the total itself.
// Net: 8 tanh hidden units, L2, early stopping on the most recent training rows, an average of 5 seeds.
// Walk-forward by season (fit on earlier seasons, grade the next), compared with the individual models on the same games.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { ok, mean, grade, summarize, pct, f2 } = L;
const G = L.loadGames().filter(r => ok(r.close));
const { TIERS, NAMES, inputs } = require('./net-inputs.js');
const SEEDS = [7, 11, 23, 42, 99], OPT = { hidden: 8, l2: 1e-2, epochs: 300, lr: 0.01 };
const fitNet = (X, y) => { const nets = SEEDS.map(seed => L.mlp(X, y, { ...OPT, seed }));
  return { predict: x => mean(nets.map(n => n.predict(x))), json: () => nets.map(n => n.json()) }; };
const fitRidge = (X, y) => L.ridge(X, y, 30);
// the individual pregame models, refit the same walk-forward way, for a fair comparison
const tierDummies = r => TIERS.map(t => +((r.tierH || '') + '_' + (r.tierA || '') === t));
const SOT = r => [ok(r.wpH) && ok(r.wpA) ? r.wpH - r.wpA : 0, ok(r.rankH) && ok(r.rankA) ? r.rankH - r.rankA : 0, r.spread || 0, Math.abs(r.spread || 0), r.close,
  Math.min(r.restH, 3) - Math.min(r.restA, 3), ...tierDummies(r), r.tierH && r.tierA ? 0 : 1];
const HYP = r => [...L.FEATS9.map(k => r.x[k]), r.x.alt_b2b, r.post, Math.min(r.restH, 3) + Math.min(r.restA, 3), Math.abs(r.spread || 0), r.close,
  +(r.streakH >= 8 || r.streakA >= 8), +(r.streakH <= -8 || r.streakA <= -8)];

const seasons = [...new Set(G.map(r => r.season))].sort(), FIRST = 2017;
function walk(xf, fit) { const pred = new Map();
  for (const S of seasons.filter(s => s >= FIRST)) { const tr = G.filter(r => r.season < S), te = G.filter(r => r.season === S);
    const m = fit(tr.map(xf), tr.map(r => r.total - r.close)); for (const r of te) pred.set(r.id, m.predict(xf(r))); process.stdout.write('.'); }
  return pred; }
console.log('walk-forward ' + FIRST + '-' + seasons[seasons.length - 1] + ' (5 nets per season)');
const P = { 'Combined Net (all hypotheses, neural net)': walk(inputs, fitNet), 'Same inputs, linear (ridge)': walk(inputs, fitRidge),
  'Strength of Teams (individual)': walk(SOT, fitRidge), 'Hypotheses ML (individual)': walk(HYP, fitRidge) };
console.log('');
const T = G.filter(r => r.season >= FIRST), res = {};
const md = ['# Combined Net vs the individual models', '', `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/combined-net.js\`. ${T.length} games, seasons ${FIRST}-20 to ${seasons[seasons.length - 1]}-${String(seasons[seasons.length - 1] + 1).slice(2)}, each season predicted by models fit only on earlier seasons. Graded against the closing total; a bet = lean of N+ points. Breakeven 52.0% (50c Robinhood Gold + fees).`, '',
  '| Model | MAE | Corr | Lean 1+: bets, win %, ROI | Lean 2+: bets, win %, ROI | Lean 3+: bets, win %, ROI | Seasons above 52% at 2+ |', '|---|---|---|---|---|---|---|'];
for (const [name, pred] of Object.entries(P)) {
  const rows = T.filter(r => pred.has(r.id)), p = rows.map(r => pred.get(r.id)), y = rows.map(r => r.total - r.close), pm = mean(p), ym = mean(y);
  const corr = p.reduce((s, v, i) => s + (v - pm) * (y[i] - ym), 0) / Math.sqrt(p.reduce((s, v) => s + (v - pm) ** 2, 0) * y.reduce((s, v) => s + (v - ym) ** 2, 0));
  const mae = mean(rows.map(r => Math.abs(r.total - r.close - pred.get(r.id))));
  const lean = th => { const b = [], by = {}; for (const r of rows) { const e = pred.get(r.id); if (Math.abs(e) < th) continue; const w = grade(Math.sign(e), r.total, r.close);
    if (w == null) continue; b.push(w); (by[r.season] = by[r.season] || []).push(w); } return { ...summarize(b), bySeason: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, [a.length, +mean(a).toFixed(3)]])), up: Object.values(by).filter(a => a.length >= 10 && mean(a) > 0.52).length + '/' + Object.values(by).filter(a => a.length >= 10).length }; };
  const l = [1, 2, 3].map(lean); res[name] = { mae, corr, lean1: l[0], lean2: l[1], lean3: l[2] };
  const cell = q => `${q.n}, ${pct(q.win)}, ${pct(q.roiRH)}`;
  md.push(`| ${name} | ${mae.toFixed(3)} | ${corr.toFixed(3)} | ${cell(l[0])} | ${cell(l[1])} | ${cell(l[2])} | ${l[1].up} |`);
  console.log(name.padEnd(44), 'MAE', mae.toFixed(3), 'corr', corr.toFixed(3), [1, 2, 3].map((t, i) => `${t}+: ${l[i].n} ${pct(l[i].win)}`).join('  '));
}
// agreement check: does the net help when it agrees with Strength of Teams?
{ const a = P['Combined Net (all hypotheses, neural net)'], b = P['Strength of Teams (individual)'], both = [];
  for (const r of T) { const x = a.get(r.id), y = b.get(r.id); if (!(Math.abs(x) >= 2 && Math.abs(y) >= 2 && Math.sign(x) === Math.sign(y))) continue; const w = grade(Math.sign(x), r.total, r.close); if (w != null) both.push(w); }
  const s = summarize(both); res.agree = s; md.push('', `When the Combined Net and Strength of Teams both lean 2+ points the same way: ${s.n} bets, ${pct(s.win)} (95% CI ${pct(s.lo)}-${pct(s.hi)}), ROI ${pct(s.roiRH)}.`); }
// final net on every game, for daily picks
console.log('fitting final net on all games...');
const all = fitNet(G.map(inputs), G.map(r => r.total - r.close));
const C = res['Combined Net (all hypotheses, neural net)'];
const model = { built: new Date().toISOString(), paperOnly: true, target: 'final total - closing total (points)', inputs: NAMES, options: OPT, seeds: SEEDS, nets: all.json(),
  rule: 'lean = average of the 5 nets; Over if lean >= 2, Under if lean <= -2', backtest: { lean2: { n: C.lean2.n, win: +C.lean2.win.toFixed(3), roi: +C.lean2.roiRH.toFixed(3) }, lean3: { n: C.lean3.n, win: +C.lean3.win.toFixed(3), roi: +C.lean3.roiRH.toFixed(3) } } };
const dir = path.join(__dirname, 'results'), mdir = path.join(__dirname, 'models');
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(mdir, { recursive: true });
fs.writeFileSync(path.join(dir, 'combined-net.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'combined-net.json'), JSON.stringify(res, null, 1));
fs.writeFileSync(path.join(mdir, 'combined-net.json'), JSON.stringify(model));
md.push('', '## Season by season (lean 2+ points vs the close: bets, win %)', '', '| Season | ' + Object.keys(P).join(' | ') + ' |', '|---|' + Object.keys(P).map(() => '---').join('|') + '|');
for (const S of seasons.filter(s => s >= FIRST)) md.push(`| ${S}-${String(S + 1).slice(2)} | ` + Object.keys(P).map(k => { const v = res[k].lean2.bySeason[S]; return v ? v[0] + ', ' + pct(v[1]) : '-'; }).join(' | ') + ' |');
fs.writeFileSync(path.join(dir, 'combined-net.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'combined-net.json'), JSON.stringify(res, null, 1));
console.log(md.slice(-14).join('\n')); console.log('wrote results/combined-net.md and models/combined-net.json');
