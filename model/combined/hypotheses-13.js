#!/usr/bin/env node
// Muse's 13 "confirmed" NBA hypotheses, re-tested one at a time with the same honest scoreboard.
//   node model/combined/hypotheses-13.js            (about 2 seconds, writes model/combined/results/hypotheses-13.{md,json})
//
// Each hypothesis is turned into a bet rule (side +1 = Over / home cover, -1 = Under / away cover, 0 = no bet).
// Every rule is graded three ways, because "confirmed" meant different things in the original tests:
//   CLV     = how far the line moved toward the bet from open to close (only 2023-24 on, where opens exist)
//   vs OPEN = win % if you bet at the opening number (you get the open price)
//   vs CLOSE= win % at the closing number. This is the market you can actually trade near tip on Robinhood.
// Breakeven: -110 needs 52.4%; a 50c Robinhood Gold contract costs 52c with fees, so it needs 52.0%.
// Fitted rules (12, 13) are fit walk-forward: each season is graded by weights fit only on earlier seasons.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { ok, grade, summarize, pct, f2 } = L;
const G = L.loadGames();

const tot = { kind: 'total' }, spr = { kind: 'spread' };
const prior = (r, base) => L.FEATS9.reduce((s, k) => s + L.PRIORS[k] * (k === 'eff_total_gap' ? r.x[k] + base : r.x[k]), 0);
// eff_total_gap is stored vs the closing total; re-base it to the line actually being bet (+close-open) so the rule sees no closing info at the open
const rebase = r => ok(r.open) ? r.close - r.open : 0;
const H = [
  { id: 'H-NBA-001', name: 'Opening totals are soft: prior-weight correction (|c|>=1.5) points the right way', ...tot,
    sideOpen: r => { const c = prior(r, rebase(r)); return Math.abs(c) >= 1.5 ? Math.sign(c) : 0; },
    sideClose: r => { const c = prior(r, 0); return Math.abs(c) >= 1.5 ? Math.sign(c) : 0; } },
  { id: 'H-NBA-001b', name: 'Literal reading: bet the direction the total moved (open to close), at the close', ...tot, closeOnly: true,
    sideClose: r => ok(r.open) && r.openClose !== r.open ? Math.sign(r.openClose - r.open) : 0 },
  { id: 'H-NBA-011', name: 'Faster expected pace -> Over (|0.3*pace_dev|>=0.5)', ...tot, side: r => Math.abs(0.3 * r.x.pace_dev) >= 0.5 ? Math.sign(r.x.pace_dev) : 0 },
  { id: 'H-NBA-012', name: 'Efficient offenses -> Over (efficiency total 10+ pts off the line)', ...tot,
    sideOpen: r => { const v = r.x.eff_total_gap + rebase(r); return Math.abs(v) >= 10 ? Math.sign(v) : 0; },
    sideClose: r => Math.abs(r.x.eff_total_gap) >= 10 ? Math.sign(r.x.eff_total_gap) : 0 },
  { id: 'H-NBA-013', name: 'Back-to-back team(s) -> Under', ...tot, side: r => r.x.b2b_count >= 1 ? -1 : 0 },
  { id: 'H-NBA-014', name: 'Hot recent 3pt shooting regresses -> Under (|0.15*luck3_sum|>=0.5)', ...tot, side: r => Math.abs(0.15 * r.x.luck3_sum) >= 0.5 ? -Math.sign(r.x.luck3_sum) : 0 },
  { id: 'H-NBA-018', name: 'Missing regulars -> Under (missing_sum>=1.67)  [box-score DNP: not known at the open]', ...tot, leak: true, side: r => r.x.missing_sum >= 1.67 ? -1 : 0 },
  { id: 'H-NBA-019', name: 'Tanking team(s) -> Over', ...tot, side: r => r.x.tank_sum >= 1 ? 1 : 0 },
  { id: 'H-NBA-023', name: 'Extra rest in playoffs -> Over (both teams 2+ days rest)', ...tot, side: r => r.post && r.restH >= 2 && r.restA >= 2 ? 1 : 0 },
  { id: 'H-NBA-023s', name: 'Registry version: playoff rest advantage covers (bet the more-rested team)', ...spr, side: r => r.post && r.restH !== r.restA ? Math.sign(r.restH - r.restA) : 0 },
  { id: 'H-NBA-108', name: 'Team on 8+ game losing streak covers', ...spr, side: r => r.streakH <= -8 && r.streakA > -8 ? 1 : r.streakA <= -8 && r.streakH > -8 ? -1 : 0 },
  { id: 'H-NBA-109', name: 'Fade a team on an 8+ game win streak', ...spr, side: r => r.streakH >= 8 && r.streakA < 8 ? -1 : r.streakA >= 8 && r.streakH < 8 ? 1 : 0 },
  { id: 'H-NBA-110', name: 'Altitude (DEN/UTA) with visitor on a back-to-back -> Over', ...tot, side: r => r.x.alt_b2b ? 1 : 0 },
  { id: 'H-NBA-115', name: 'Fitted totals correction (|c|>=2), walk-forward ridge', ...tot, fitted: 'total' },
  { id: 'H-NBA-115x', name: 'Same, WITHOUT missing_sum (what you could know at the open)', ...tot, fitted: 'total', drop: ['missing_sum'] },
  { id: 'H-NBA-1153', name: 'Fitted spread correction (|c|>=1), walk-forward ridge', ...spr, fitted: 'spread' },
];

// walk-forward fitted corrections: target = open-to-close move, train seasons < test season
function fitted(h) {
  const totals = h.fitted === 'total', keys = totals ? L.FEATS9.filter(k => !(h.drop || []).includes(k)) : ['missing_diff', 'rest_diff', 'missing_sum', 'tank_diff'];
  const has = r => totals ? ok(r.open) && ok(r.openClose) : ok(r.sOpen) && ok(r.sClose);
  const xOf = r => keys.map(k => k === 'eff_total_gap' ? r.x[k] + rebase(r) : r.x[k]);
  const move = r => totals ? r.openClose - r.open : -(r.sClose - r.sOpen); // spread: positive = toward home
  const pred = new Map(), seasons = [...new Set(G.filter(has).map(r => r.season))].sort();
  for (const S of seasons) { const tr = G.filter(r => has(r) && r.season < S); if (tr.length < 500) continue;
    const m = L.ridge(tr.map(xOf), tr.map(move), 10);
    for (const r of G.filter(r => r.season === S)) pred.set(r.id, m.predict(xOf(r))); }
  const th = totals ? 2 : 1;
  return r => { const c = pred.get(r.id); return ok(c) && Math.abs(c) >= th ? Math.sign(c) : 0; };
}

function evaluate(h) {
  if (h.fitted) h.side = fitted(h);
  const sOpen = h.sideOpen || h.side, sClose = h.sideClose || h.side, T = h.kind === 'total';
  const lineOpen = r => T ? r.open : r.sOpen, lineClose = r => T ? r.close : r.spread;
  const actual = r => T ? r.total : r.margin; // spread: home covers if margin + spread > 0
  const g = (side, r, line) => T ? grade(side, actual(r), line) : grade(side, actual(r) + line, 0);
  const res = { close: [], open: [], clv: [], seasons: {} };
  for (const r of G) {
    if (!h.closeOnly && sOpen && ok(lineOpen(r)) && ok(T ? r.openClose : r.sClose)) { const s = sOpen(r);
      if (s) { const w = g(s, r, lineOpen(r)); if (w != null) res.open.push(w);
        res.clv.push(T ? s * (r.openClose - r.open) : s * (r.sOpen - r.sClose)); } }
    if (!ok(lineClose(r))) continue;
    const s = sClose(r); if (!s) continue; const w = g(s, r, lineClose(r)); if (w == null) continue;
    res.close.push(w); (res.seasons[r.season] = res.seasons[r.season] || []).push(w);
  }
  const C = summarize(res.close), O = summarize(res.open, { clv: res.clv });
  const seas = Object.entries(res.seasons).filter(([, a]) => a.length >= 10), up = seas.filter(([, a]) => L.mean(a) > 0.5238).length;
  // Bonferroni over 16 rules: need a z of about 2.96 instead of 1.96
  const z = n => n ? (C.win - 0.5238) / Math.sqrt(0.25 / n) : 0;
  const zc = O.clvN > 1 ? O.clv / ((O.clvHi - O.clvLo) / 3.92) : 0;
  let verdict;
  if (h.leak) verdict = 'LEAK: uses who actually sat (box score). Not usable at the open; at the close the market already has it';
  else if (C.n >= 30 && z(C.n) >= 2.96) verdict = 'EDGE vs close (survives multiple-testing)';
  else if (C.n >= 30 && C.lo > 0.5238) verdict = 'Possible edge vs close (not multiple-test safe)';
  else if (zc >= 2.96) verdict = 'Real CLV vs open, no proven edge at the close: only bettable at/near the opener';
  else if (zc >= 1.96) verdict = 'Weak CLV vs open, no edge at the close';
  else verdict = 'No edge found';
  return { id: h.id, name: h.name, kind: h.kind, close: C, open: O, seasonsBeat: up + '/' + seas.length, verdict };
}

const out = H.map(evaluate);
const lines = ['# Muse\'s 13 hypotheses, re-tested one at a time', '', `Run ${new Date().toISOString().slice(0, 16)}Z by \`model/combined/hypotheses-13.js\`. ${G.length} completed NBA games 2016-17 to 2026-27; opening lines only from 2023-24 on.`, '',
  'Breakeven: 52.4% at -110, 52.0% for a 50c Robinhood Gold contract (2c fees). ROI columns are per bet at those prices.', '',
  '| ID | Rule | Bets at close | Win % at close (95% CI) | ROI -110 | ROI RH 50c | Seasons above 52.4% | Bets at open | Win % at open | CLV pts (95% CI) | Verdict |',
  '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const o of out) { const C = o.close, O = o.open;
  lines.push(`| ${o.id} | ${o.name} | ${C.n} | ${pct(C.win)} (${pct(C.lo)}-${pct(C.hi)}) | ${pct(C.roi110)} | ${pct(C.roiRH)} | ${o.seasonsBeat} | ${O.n} | ${pct(O.win)} | ${O.clvN ? f2(O.clv) + ' (' + f2(O.clvLo) + ' to ' + f2(O.clvHi) + ')' : '-'} | ${o.verdict} |`);
  console.log(`${o.id.padEnd(11)} close ${String(C.n).padStart(5)} ${pct(C.win).padStart(6)} [${pct(C.lo)}-${pct(C.hi)}] RH ${pct(C.roiRH).padStart(6)} | open ${String(O.n).padStart(4)} ${pct(O.win).padStart(6)} CLV ${f2(O.clv)} | ${o.verdict}`); }
const dir = path.join(__dirname, 'results'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'hypotheses-13.md'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'hypotheses-13.json'), JSON.stringify(out, null, 1));
console.log('\nwrote model/combined/results/hypotheses-13.md');
