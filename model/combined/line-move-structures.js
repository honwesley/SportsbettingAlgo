#!/usr/bin/env node
// Line Move + straddle / inside: does knowing the direction beat the two-leg structures?
//   node model/combined/line-move-structures.js     (seconds; writes results/line-move-structures.{md,json})
//
// Every bet is placed at the OPENER (O). The Line Move prediction m (walk-forward by month, same model as
// line-move.js) says where the line should go. Structures compared, per game with |m| >= T:
//   ONE-SIDED      Over O if m > 0, Under O if m < 0 (one leg)
//   STRADDLE ±X    Over O+X and Under O-X (the old Straddle)
//   INSIDE ±X      Over O-X and Under O+X (the old In-Range), centred on the opener
//   SHIFTED INSIDE Over C-X and Under C+X, centred on C = O + m (the corrected line); both win inside the band
//   ONE-SIDED ALT  one leg at C in the predicted direction (e.g. Over O+1 when m = +1.5: cheaper, needs more)
// Pricing, like Robinhood strikes: each leg costs the market's fair probability that it wins, from a normal
// centred on the opener with the historical spread of final totals around the opener (SD fit on training games
// only), plus Robinhood Gold fees. That is what the In-Range forward check found Robinhood charges for alt lines.
// Profit per leg = $1 if it wins - cost. ROI = profit / money paid.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { ok, mean, sd, pct, f2 } = L;
const FEATS = L.FEATS9.filter(k => k !== 'missing_sum');
const xOf = r => [...FEATS.map(k => k === 'eff_total_gap' ? r.x[k] + r.close - r.open : r.x[k]), r.open];
const G = L.loadGames({ betfairOpens: true }).filter(r => ok(r.open) && ok(r.openClose) && ok(r.total)).sort((a, b) => a.date.localeCompare(b.date));
// walk-forward by month: prediction and the market SD both come from earlier games only
const pred = new Map(), sig = new Map();
for (const m of [...new Set(G.map(r => r.date.slice(0, 7)))].sort()) { const tr = G.filter(r => r.date.slice(0, 7) < m); if (tr.length < 500) continue;
  const fit = L.ridge(tr.map(xOf), tr.map(r => r.openClose - r.open), 30), s = sd(tr.map(r => r.total - r.open));
  for (const r of G.filter(r => r.date.slice(0, 7) === m)) { pred.set(r.id, fit.predict(xOf(r))); sig.set(r.id, s); } }
const T = G.filter(r => pred.has(r.id));
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
// market price of "Over s" when the market is centred at O: P(final > s); half-point lines, so no pushes
const pOver = (s, O, S) => 1 - Phi((s - O) / S);
function leg(side, strike, r) { // side +1 Over / -1 Under
  const S = sig.get(r.id), p = side > 0 ? pOver(strike, r.open, S) : 1 - pOver(strike, r.open, S);
  const cost = Math.min(0.99, Math.max(0.01, Math.round(p * 100) / 100)) + L.rhFee(p);
  const g = L.grade(side, r.total, strike); return { cost, win: g == null ? null : g };
}
const half = v => Math.round(v * 2) / 2 + (Math.round(v * 2) % 2 === 0 ? 0.5 : 0); // nearest x.5 strike
const STRUCT = {
  'one-sided at opener': (r, m) => [leg(Math.sign(m), r.open, r)],
  'one-sided at corrected line': (r, m) => [leg(Math.sign(m), half(r.open + m), r)],
  'straddle ±X (old)': (r, m, X) => [leg(1, r.open + X, r), leg(-1, r.open - X, r)],
  'inside ±X at opener (old)': (r, m, X) => [leg(1, r.open - X, r), leg(-1, r.open + X, r)],
  'inside ±X at corrected line': (r, m, X) => { const C = half(r.open + m); return [leg(1, C - X, r), leg(-1, C + X, r)]; },
};
function run(name, t, X) {
  let paid = 0, profit = 0, n = 0, wins = 0, both = 0; const per = {};
  for (const r of T) { const m = pred.get(r.id); if (Math.abs(m) < t || m === 0) continue;
    const legs = STRUCT[name](r, m, X); n++; let w = 0, pr = 0;
    for (const l of legs) { paid += l.cost; const v = l.win == null ? l.cost : l.win; pr += v - l.cost; w += l.win === 1 ? 1 : 0; }
    profit += pr; wins += w > 0 ? 1 : 0; both += legs.length === 2 && w === 2 ? 1 : 0;
    (per[r.season] = per[r.season] || []).push(pr); }
  return { n, roi: profit / paid, perGame: profit / n, anyWin: wins / n, bothWin: both / n, seasons: Object.fromEntries(Object.entries(per).map(([k, a]) => [k, [a.length, +(mean(a)).toFixed(3)]])) };
}
const out = { graded: T.length, from: T[0].date.slice(0, 10), to: T[T.length - 1].date.slice(0, 10), rows: [] };
const md = ['# Line Move + straddle / inside', '', `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/line-move-structures.js\`. ${T.length} NBA games with openers (${out.from} to ${out.to}), Line Move predicted walk-forward. Every leg is bought at the opener at the market's fair price (normal around the opener, SD ~${mean([...sig.values()]).toFixed(1)}) plus Robinhood Gold fees; $1 per winning leg.`, '',
  '| Predicted move | Structure | X | Games | Any leg wins | Both legs win | $ per game | ROI |', '|---|---|---|---|---|---|---|---|'];
for (const t of [0, 1, 1.5, 2]) for (const name of Object.keys(STRUCT)) for (const X of /±X/.test(name) ? [3, 5, 8] : [0]) {
  const r = run(name, t, X); out.rows.push({ t, name, X, ...r });
  md.push(`| ${t ? t + '+ pts' : 'any'} | ${name} | ${X || '-'} | ${r.n} | ${pct(r.anyWin)} | ${/±X/.test(name) ? pct(r.bothWin) : '-'} | ${f2(r.perGame)} | ${pct(r.roi)} |`); }
md.push('', 'Reading it: one leg pays fees once; two legs pay them twice and the second leg only buys a smaller swing. The inside at the corrected line still pays for the whole band at the opener\'s price; it profits only if the predicted shift moves enough probability into the band to beat two sets of fees.');
const dir = path.join(__dirname, 'results'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'line-move-structures.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'line-move-structures.json'), JSON.stringify(out, null, 1));
console.log(md.join('\n'));
