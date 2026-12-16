#!/usr/bin/env node
// The three models, and whether combining them helps.
//   node model/combined/combine.js        (1-3 minutes; writes results/combine.{md,json} and models/combined.json)
//
// Base models, each fit walk-forward by season (fit on earlier seasons, predict the next):
//   PACE  Quarter Pace: final total from points banked + quarter pace + margin + |spread| + closing total, at end Q1 / half / end Q3
//   HYP   Hypotheses ML: pregame factor weights (weights-ml.js "close" features) -> final total - closing total
//   SOT   Strength of Teams: pregame win %, rank, tier combo, spread, rest -> final total - closing total
// Combiners, fit walk-forward on the base models' out-of-fold predictions (never on in-sample ones):
//   STACK linear ridge on [PACE, HYP, SOT, closing total];  NN  6-unit tanh net on the same inputs
// Graded on the same seasons for everyone (2019-20 on): MAE of the final total, and Over/Under win % vs the
// closing total when the model leans 3+ points (pregame). Live lines are not in the historical data, so live
// stages are graded on MAE; the bettable live check is the LiveOdds forward test at the bottom.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const L = require('./lib.js'), { ok, mean, grade, summarize, pct, f2 } = L;
const QP = require(path.join(L.ROOT, 'js/core/quarter-pace.js'));
const G = L.loadGames().filter(r => ok(r.close));
const seasons = [...new Set(G.map(r => r.season))].sort();
const FIRST_BASE = 2018, FIRST_STACK = 2019;

// ---------- base model features ----------
const tierDummies = r => ['top', 'middle', 'bottom'].flatMap(a => ['top', 'middle', 'bottom'].map(b => r.tierH === a && r.tierA === b ? 1 : 0));
const HYP = r => [...L.FEATS9.map(k => r.x[k]), r.x.alt_b2b, r.post, Math.min(r.restH, 3) + Math.min(r.restA, 3), Math.abs(r.spread || 0), r.close,
  +(r.streakH >= 8 || r.streakA >= 8), +(r.streakH <= -8 || r.streakA <= -8)];
const SOT = r => [ok(r.wpH) && ok(r.wpA) ? r.wpH - r.wpA : 0, ok(r.rankH) && ok(r.rankA) ? r.rankH - r.rankA : 0, r.spread || 0, Math.abs(r.spread || 0), r.close,
  Math.min(r.restH, 3) - Math.min(r.restA, 3), ...tierDummies(r), r.tierH && r.tierA ? 0 : 1];
const STAGES = { q1: 1, half: 2, q3: 3 };
const banked = (r, k) => r.q.slice(0, k).reduce((s, v) => s + v, 0);
const absM = (r, k) => Math.abs(k === 1 ? r.qm.q1 : k === 2 ? r.qm.h : r.qm.q3);
const PACE = k => r => [...r.q.slice(0, k).map(v => v - r.close / 4), absM(r, k), Math.min(absM(r, k), 25) ** 2 / 25, Math.abs(r.spread || 0), r.close];
const resetFair = (r, k) => banked(r, k) + r.close * (4 - k) / 4; // "pace resets" baseline
const hasQ = r => r.q && r.q.slice(0, 4).every(ok) && r.qm && ok(r.qm.q3);

function walkForward(rows, xf, yf, first, fit = (X, y) => L.ridge(X, y, 30)) {
  const pred = new Map();
  for (const S of seasons.filter(s => s >= first)) { const tr = rows.filter(r => r.season < S && (r._ok ?? true)), te = rows.filter(r => r.season === S);
    if (tr.length < 300) continue; const m = fit(tr.map(xf), tr.map(yf)); for (const r of te) pred.set(r.id, m.predict(xf(r))); }
  return pred;
}
console.log('base models, walk-forward...');
const pHyp = walkForward(G, HYP, r => r.total - r.close, FIRST_BASE);
const pSot = walkForward(G, SOT, r => r.total - r.close, FIRST_BASE);
const GQ = G.filter(hasQ), pPace = {};
for (const [st, k] of Object.entries(STAGES)) pPace[st] = walkForward(GQ, PACE(k), r => r.total - resetFair(r, k), FIRST_BASE);

// ---------- graded set: seasons >= FIRST_STACK with every base prediction ----------
const E = GQ.filter(r => r.season >= FIRST_BASE && pHyp.has(r.id) && pSot.has(r.id) && pPace.q1.has(r.id));
const base = (r, st) => { const k = STAGES[st]; return {
  close: r.close, hyp: r.close + pHyp.get(r.id), sot: r.close + pSot.get(r.id),
  pace: k ? resetFair(r, k) + pPace[st].get(r.id) : r.close,
  current: k ? QP.fairLiveTotal({ closingTotal: r.close, q1Total: r.q[0], q2Total: k >= 2 ? r.q[1] : NaN, q3Total: k >= 3 ? r.q[2] : NaN,
    margin: absM(r, k), spreadHome: r.spread }).fairTotal : r.close,
  reset: k ? resetFair(r, k) : r.close }; };
const stackX = (r, st) => { const b = base(r, st); return [b.pace - b.close, b.hyp - b.close, b.sot - b.close, b.close]; };
const report = { stages: {} }, md = ['# The three models, and the combined one', '', `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/combine.js\`. Graded seasons ${FIRST_STACK}-20 to 2026-27, every model fit only on earlier seasons.`, ''];
let finalStack = {};
for (const st of ['pre', 'q1', 'half', 'q3']) {
  const rows = E.map(r => ({ ...r })), y = r => r.total;
  const lin = walkForward(rows, r => stackX(r, st), r => y(r) - r.close, FIRST_STACK, (X, Y) => L.ridge(X, Y, 10));
  const nn = walkForward(rows, r => stackX(r, st), r => y(r) - r.close, FIRST_STACK, (X, Y) => L.mlp(X, Y, { hidden: 6, l2: 3e-3, epochs: 300 }));
  const T = rows.filter(r => r.season >= FIRST_STACK && lin.has(r.id));
  const preds = { 'closing total': r => base(r, st).close, 'pace resets (banked + close share)': r => base(r, st).reset, 'Quarter Pace now (js/core)': r => base(r, st).current,
    'PACE refit': r => base(r, st).pace, 'HYP (hypotheses ML)': r => base(r, st).hyp, 'SOT (Strength of Teams)': r => base(r, st).sot,
    'STACK (linear)': r => r.close + lin.get(r.id), 'NN (6-unit net)': r => r.close + nn.get(r.id) };
  if (st === 'pre') for (const k of ['pace resets (banked + close share)', 'Quarter Pace now (js/core)', 'PACE refit']) delete preds[k];
  const label = { pre: 'Pregame (tip-off)', q1: 'End of Q1', half: 'Halftime', q3: 'End of Q3' }[st];
  md.push(`## ${label}: ${T.length} games`, '', '| Model | MAE final total | Leans 2+ pts: bets, win %, ROI RH 50c | Leans 3+ pts: bets, win %, ROI RH 50c |', '|---|---|---|---|');
  report.stages[st] = {};
  for (const [name, f] of Object.entries(preds)) {
    const mae = mean(T.map(r => Math.abs(y(r) - f(r))));
    const lean = th => { const b = []; if (st === 'pre') for (const r of T) { const e = f(r) - r.close; if (Math.abs(e) >= th) { const w = grade(Math.sign(e), r.total, r.close); if (w != null) b.push(w); } } return summarize(b); };
    const s2 = lean(2), s = lean(3), cell = q => st === 'pre' ? `${q.n}, ${pct(q.win)}, ${pct(q.roiRH)}` : 'n/a (no historical live lines)';
    report.stages[st][name] = { mae, lean2: s2, lean3: s };
    md.push(`| ${name} | ${mae.toFixed(3)} | ${cell(s2)} | ${cell(s)} |`);
    console.log(label.padEnd(18), name.padEnd(36), 'MAE', mae.toFixed(3), st === 'pre' ? `2+: ${s2.n} ${pct(s2.win)} | 3+: ${s.n} ${pct(s.win)} RH ${pct(s.roiRH)}` : '');
  }
  md.push('');
  const m = L.ridge(T.map(r => stackX(r, st)), T.map(r => y(r) - r.close), 10);
  finalStack[st] = { inputs: ['pace_minus_close', 'hyp_minus_close', 'sot_minus_close', 'close'], intercept: +m.b0.toFixed(4), weights: m.w.map(v => +v.toFixed(4)) };
  md.push(`Linear stack weights on all graded games (${label}): pace ${m.w[0].toFixed(3)}, hyp ${m.w[1].toFixed(3)}, sot ${m.w[2].toFixed(3)}, close ${m.w[3].toFixed(4)}, intercept ${m.b0.toFixed(2)}`, '');
}

// ---------- forward test on the recorder's live lines ----------
// reads model/intra-game/quarter-pace-data/*.jsonl (built by quarter-break-check.js --watch / --backfill)
function liveBreaks() {
  const dir = path.join(L.ROOT, 'model/intra-game/quarter-pace-data'), out = [], finals = new Map(), byId = new Map(G.map(r => [r.id, r]));
  if (!fs.existsSync(dir)) return out;
  const rows = fs.readdirSync(dir).filter(n => n.endsWith('.jsonl')).sort().flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean)
    .map(l => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean));
  for (const r of rows) if (r.type === 'final') finals.set(r.gid, r.total);
  for (const r of rows) if (r.type === 'break') { const g = byId.get('nba:' + r.gid); out.push({ ...r, finalTotal: finals.has(r.gid) ? finals.get(r.gid) : g ? g.total : NaN }); }
  return out;
}
const fwd = liveBreaks(), fmd = ['## Forward test on recorded live lines (model/intra-game/quarter-pace-data)', '',
  'Only clean breaks count (the recorder was running across the break). Fair total = current Quarter Pace calculator (js/core/quarter-pace.js).', '',
  '| Day | Game | Break | Clean | Live total | Fair | Edge | Verdict | Final | Result |', '|---|---|---|---|---|---|---|---|---|---|'];
let fw = [];
for (const b of fwd) {
  const side = /^OVER/.test(b.verdict) ? 1 : /^UNDER/.test(b.verdict) ? -1 : 0, edge = b.edge_points;
  const res = side && ok(b.finalTotal) ? grade(side, b.finalTotal, b.live_total) : null;
  if (b.clean && ok(b.finalTotal) && edge != null) fw.push({ edge, w: grade(Math.sign(edge), b.finalTotal, b.live_total), bet: side !== 0, res });
  fmd.push(`| ${b.date} | ${b.game} | ${b.stage} | ${b.clean ? 'yes' : 'no'} | ${b.live_total ?? '-'} | ${b.fair_total ?? '-'} | ${edge != null ? f2(edge) : '-'} | ${b.verdict} | ${ok(b.finalTotal) ? b.finalTotal : 'missing'} | ${side ? (res == null ? 'n/a' : res ? 'WIN' : 'LOSS') : '-'} |`);
}
const anyLean = fw.filter(x => x.w != null), leanWin = anyLean.reduce((s, x) => s + x.w, 0);
fmd.push('', `Clean breaks with a final score: ${fw.length}. Direction of the model's lean (any size) won ${leanWin}/${anyLean.length}. Breaks past the bet threshold: ${fw.filter(x => x.bet).length}. This is far too few to say anything yet; about 300+ clean breaks are needed to see a 3-point edge.`);
md.push(...fmd);
report.forward = { clean: fw.length, leanWins: leanWin, leanN: anyLean.length };
const dir = path.join(__dirname, 'results'), mdir = path.join(__dirname, 'models');
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(mdir, { recursive: true });
fs.writeFileSync(path.join(dir, 'combine.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'combine.json'), JSON.stringify(report, null, 1));
const sotAll = L.ridge(G.map(SOT), G.map(r => r.total - r.close), 30);
const sotModel = { target: 'final total - closing total', lambda: 30, n: G.length, intercept: +sotAll.b0.toFixed(4),
  inputs: ['winpct_home_minus_away', 'rank_home_minus_away', 'spread_home', 'abs_spread', 'closing_total', 'rest_home_minus_away_cap3',
    ...['top', 'middle', 'bottom'].flatMap(a => ['top', 'middle', 'bottom'].map(b => 'tier_' + a + '_' + b)), 'no_tier_yet (either team <10 games)'], weights: sotAll.w.map(v => +v.toFixed(4)),
  rule: 'lean = intercept + sum(w*x). Only when both teams have 10+ games (a tier). Over if lean >= 2, Under if lean <= -2. Paper only; see results/combine.md' };
fs.writeFileSync(path.join(mdir, 'strength-of-teams-all-games.json'), JSON.stringify({ built: new Date().toISOString(), paperOnly: true, ...sotModel }, null, 1));
fs.writeFileSync(path.join(mdir, 'combined.json'), JSON.stringify({ built: new Date().toISOString(), paperOnly: true, note: 'linear stack per stage; prediction = close + intercept + sum(w*x). Did not beat the best single model; kept for reference.', stack: finalStack }, null, 1));
console.log(fmd.slice(-1)[0]); console.log('wrote results/combine.md');
