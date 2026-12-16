#!/usr/bin/env node
// Line Move: predict which way an NBA total moves from the opener to the close, and how far, then test the
// "bet early, middle later" plan Wesley wants to use with the straddle / inside method.
//   node model/combined/line-move.js     (seconds; writes results/line-move.{md,json} and models/line-move.json)
//
// Model: ridge on the six movement hypotheses' factors (pace, efficiency vs the opener, back-to-backs, 3pt luck,
// O/U form, FT rate, altitude, tanking) + the opening total. missing_sum is left out: it comes from the box score
// and is not known at the open (it is 0 for upcoming games anyway). Target = closing total - opening total.
// Openers exist only from 2023-24 on (Betfair Sportsbook for most of 2023-24, then ESPN BET / DraftKings); none before.
// Walk-forward by month: every month is predicted by a model fit only on games before it (500+ games needed).
//
// The plan being graded, per game with |predicted move| >= T:
//   Leg 1 at the OPEN in the predicted direction (Over if the line should rise).
//   Leg 2 at the CLOSE on the other side, only if the line actually moved N+ points your way. Then a final total
//   strictly inside the window (between the two numbers) wins both legs: the middle. If it never moved N points,
//   you just hold leg 1. Prices: each leg 52c all-in (50c Robinhood Gold contract + 2c fees), win pays $1.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { ok, mean, pct, f2 } = L;
const FEATS = L.FEATS9.filter(k => k !== 'missing_sum');
const NAMES = [...FEATS, 'open_total'];
const xOf = r => [...FEATS.map(k => k === 'eff_total_gap' ? r.x[k] + r.close - r.open : r.x[k]), r.open];
const G = L.loadGames({ betfairOpens: true }).filter(r => ok(r.open) && ok(r.openClose) && ok(r.total)).sort((a, b) => a.date.localeCompare(b.date));
const LAMBDA = 30, MIN_TRAIN = 500, LEG = 0.52;

// walk-forward by calendar month
const pred = new Map(), months = [...new Set(G.map(r => r.date.slice(0, 7)))].sort();
for (const m of months) { const tr = G.filter(r => r.date.slice(0, 7) < m); if (tr.length < MIN_TRAIN) continue;
  const fit = L.ridge(tr.map(xOf), tr.map(r => r.openClose - r.open), LAMBDA);
  for (const r of G.filter(r => r.date.slice(0, 7) === m)) pred.set(r.id, fit.predict(xOf(r))); }
const T = G.filter(r => pred.has(r.id));

function plan(rows, N) { // per-game profit in dollars for one leg-1 contract (+ leg 2 when the move reached N)
  let profit = 0, staked = 0, middles = 0, hedged = 0, reverse = 0, w1 = 0, n1 = 0;
  for (const r of rows) { const s = Math.sign(pred.get(r.id)), mv = s * (r.openClose - r.open), f = r.total;
    const leg1 = L.grade(s, f, r.open); staked += LEG; n1++;
    if (leg1 != null) { profit += leg1 - LEG; w1 += leg1; } else profit += 0; // push refunds
    if (mv >= N && N > 0) { hedged++; staked += LEG; const leg2 = L.grade(-s, f, r.openClose);
      if (leg2 != null) profit += leg2 - LEG; if (leg1 === 1 && leg2 === 1) middles++; }
    if (mv < 0 && L.grade(s, f, r.open) === 0 && L.grade(-s, f, r.openClose) === 0) reverse++; }
  return { n: rows.length, leg1Win: w1 / n1, hedged, middles, middleRateWhenHedged: hedged ? middles / hedged : NaN, profitPerGame: profit / rows.length, roi: profit / staked, reverse };
}
const out = { graded: T.length, from: T[0] && T[0].date.slice(0, 10), to: T[T.length - 1].date.slice(0, 10), corr: 0, tiers: [] };
{ const p = T.map(r => pred.get(r.id)), y = T.map(r => r.openClose - r.open), pm = mean(p), ym = mean(y);
  out.corr = p.reduce((s, v, i) => s + (v - pm) * (y[i] - ym), 0) / Math.sqrt(p.reduce((s, v) => s + (v - pm) ** 2, 0) * y.reduce((s, v) => s + (v - ym) ** 2, 0)); }
const md = ['# Line Move: direction and size of the opener-to-close total move', '',
  `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/line-move.js\`. ${T.length} NBA games graded walk-forward (${out.from} to ${out.to}); every month predicted by a model fit only on earlier games. Out-of-sample correlation between predicted and actual move: ${out.corr.toFixed(3)}.`, '',
  '## Does it call the direction?', '',
  '| Predicted move | Games | Line moved your way | Didn\'t move | Moved against | Avg move your way (pts) | Moved 1+ your way | 2+ | 3+ | 4+ |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const t of [0, 0.5, 1, 1.5, 2]) {
  const rows = T.filter(r => Math.abs(pred.get(r.id)) >= t), mv = rows.map(r => Math.sign(pred.get(r.id)) * (r.openClose - r.open));
  const share = k => mv.filter(v => v >= k).length / mv.length;
  const tier = { threshold: t, n: rows.length, toward: mv.filter(v => v > 0).length / mv.length, none: mv.filter(v => v === 0).length / mv.length,
    against: mv.filter(v => v < 0).length / mv.length, avgMove: mean(mv), ge: [1, 2, 3, 4].map(share), plans: {} };
  md.push(`| ${t ? t + '+ pts' : 'any'} | ${rows.length} | ${pct(tier.toward)} | ${pct(tier.none)} | ${pct(tier.against)} | ${f2(tier.avgMove)} | ${tier.ge.map(pct).join(' | ')} |`);
  for (const N of [0, 1, 2, 3]) tier.plans[N] = plan(rows, N);
  out.tiers.push(tier);
}
md.push('', '## Season by season (predicted move 1.5+ pts / 1+ pts)', '', '| Season | Games graded | 1.5+: games, moved your way, against, hold ROI | 1+: games, moved your way, against, hold ROI |', '|---|---|---|---|');
out.seasons = {};
for (const S of [...new Set(T.map(r => r.season))].sort()) { const rs = T.filter(r => r.season === S), cell = t => { const q = rs.filter(r => Math.abs(pred.get(r.id)) >= t), mv = q.map(r => Math.sign(pred.get(r.id)) * (r.openClose - r.open)), p = plan(q, 0);
  return { n: q.length, toward: mv.filter(v => v > 0).length / (q.length || 1), against: mv.filter(v => v < 0).length / (q.length || 1), hold: p.roi }; };
  const a = cell(1.5), b = cell(1); out.seasons[S] = { n: rs.length, t15: a, t1: b };
  md.push(`| ${S}-${String(S + 1).slice(2)} | ${rs.length} | ${a.n}, ${pct(a.toward)}, ${pct(a.against)}, ${pct(a.hold)} | ${b.n}, ${pct(b.toward)}, ${pct(b.against)}, ${pct(b.hold)} |`); }
md.push('', '## Bet early, middle later: money per game', '',
  'Leg 1 at the opener in the predicted direction. "Middle at N" = also take the other side at the close, but only once the line moved N+ points your way. Each leg costs 52c all-in and pays $1. "Hold" = leg 1 only.', '',
  '| Predicted move | Games | Leg 1 win % (at opener) | Plan | Hedged games | Middles hit | Middle rate when hedged | $ per game | ROI on money staked |', '|---|---|---|---|---|---|---|---|---|');
for (const t of out.tiers) for (const N of [0, 1, 2, 3]) { const p = t.plans[N];
  md.push(`| ${t.threshold ? t.threshold + '+ pts' : 'any'} | ${p.n} | ${pct(p.leg1Win)} | ${N ? 'middle at ' + N + '+' : 'hold'} | ${p.hedged} | ${p.middles} | ${pct(p.middleRateWhenHedged)} | ${f2(p.profitPerGame)} | ${pct(p.roi)} |`); }
// final model on everything, for the daily picks (tools/line-move-picks.js)
const fit = L.ridge(G.map(xOf), G.map(r => r.openClose - r.open), LAMBDA);
const best = out.tiers.find(t => t.threshold === 1) || out.tiers[0];
const model = { built: new Date().toISOString(), paperOnly: true, target: 'closing total - opening total (points)', lambda: LAMBDA, n: G.length,
  inputs: NAMES, intercept: +fit.b0.toFixed(4), weights: Object.fromEntries(NAMES.map((k, i) => [k, +fit.w[i].toFixed(4)])),
  note: 'eff_total_gap must be measured against the OPENING total; missing_sum is not used.',
  backtest: Object.fromEntries(out.tiers.map(t => [String(t.threshold), { n: t.n, toward: +t.toward.toFixed(3), none: +t.none.toFixed(3), against: +t.against.toFixed(3),
    avgMove: +t.avgMove.toFixed(2), moved1: +t.ge[0].toFixed(3), moved2: +t.ge[1].toFixed(3), moved3: +t.ge[2].toFixed(3),
    holdRoi: +t.plans[0].roi.toFixed(3), middle2Roi: +t.plans[2].roi.toFixed(3), middle2Rate: ok(t.plans[2].middleRateWhenHedged) ? +t.plans[2].middleRateWhenHedged.toFixed(3) : null }])) };
md.push('', `## Final weights (all ${G.length} games with an opener)`, '', '| Factor | Points of move per unit |', '|---|---|', ...NAMES.map((k, i) => `| ${k} | ${fit.w[i].toFixed(4)} |`), `| intercept | ${fit.b0.toFixed(3)} |`, '');
const dir = path.join(__dirname, 'results'), mdir = path.join(__dirname, 'models');
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(mdir, { recursive: true });
fs.writeFileSync(path.join(dir, 'line-move.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'line-move.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(mdir, 'line-move.json'), JSON.stringify(model, null, 1));
console.log(md.join('\n'));
