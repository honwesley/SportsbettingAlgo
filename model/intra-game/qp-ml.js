#!/usr/bin/env node
// Quarter Pace, machine-learning rebuild (Wesley 2026-12-17: "make the quarter pace ML model again and fit the weights").
//
// Question: at each break (after Q1, halftime, after Q3), how many MORE points will the game score (OT included)?
// Data: model/intra-game/quarters.csv (quarter scores, 2016-2026) + data/clean/nba/games.csv (closing total, spread,
// final total with OT). Target per stage k: remaining = final_total - banked_after_k.
//
// Models compared, all walk-forward by season (train on every earlier season, test on the next one, never peek):
//   current  = js/core/quarter-pace.js (hand-set coefficients, the live model today)
//   reset    = closing total / 4 per remaining quarter + quarter offsets learned on the training seasons
//   ridge    = linear model on in-game features (lambda picked on the last training season)
//   net      = small neural net (tanh, 8 hidden, 3 seeds averaged) on the same features
// Scores: MAE / RMSE of the final total, log loss and Brier of P(final > line) at a reference line (banked + the
// closing-total pace, the line the market opens the break near), and calibration of the predictive spread.
// Then the betting test that matters: every clean recorded break with a real live line (quarter-pace-data/), with
// the Robinhood fee, the stale-line rule and the 0.30 shrink. That sample is small; it is reported as it is.
//
// Run:  cd ~/Documents/SportbettingAlgo && node model/intra-game/qp-ml.js
// Writes: model/intra-game/results/qp-ml.md, model/intra-game/models/qp-ml.json (the fitted weights; used by the
//         watcher only if it beats the current model out of sample on every stage).
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('../combined/lib.js');
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const ROOT = path.join(__dirname, '..', '..');
const ok = Number.isFinite, mean = L.mean;
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const STAGES = [{ k: 1, stage: 'afterQ1', brk: 'endQ1' }, { k: 2, stage: 'halftime', brk: 'halftime' }, { k: 3, stage: 'afterQ3', brk: 'endQ3' }];
const FIRST_TEST = 2019;
// 'current' = the hand-set model as it was before this rebuild (its spreads). 2026-12-17 the live file got the re-fit
// spreads (= 'current_sd' here), so re-running this script still compares against the old version.
const OLD_SD = { afterQ1: 14.9, halftime: 12.44, afterQ3: 8.8 };

// ---------- data ----------
const games = new Map(L.readCsv(path.join(ROOT, 'data/clean/nba/games.csv')).map(g => [g.game_id, g]));
const rows = [];
for (const q of L.readCsv(path.join(__dirname, 'quarters.csv'))) {
  const g = games.get(q.game_id); if (!g) continue;
  const C = +g.total_line, F = +g.total_points, S = g.spread_home === '' ? NaN : +g.spread_home;
  const qs = [q.q1_total, q.q2_total, q.q3_total, q.q4_total].map(Number), hq = [q.home_q1, q.home_q2, q.home_q3].map(Number), aq = [q.away_q1, q.away_q2, q.away_q3].map(Number);
  if (!ok(C) || C < 150 || !ok(F) || qs.some(x => !ok(x))) continue;
  if (g.season_type && !/regular|post/.test(g.season_type)) continue;
  rows.push({ id: q.game_id, gid: q.game_id.replace('nba:', ''), season: +q.season, kickoff: g.kickoff_utc, C, F, S, qs, hq, aq });
}
rows.sort((a, b) => String(a.kickoff).localeCompare(String(b.kickoff)));

// features at stage k (only what is known at the break)
const FEATS = ['C_dev', 'pace_last', 'pace_prev', 'pace_sum', 'abs_spread', 'abs_margin', 'margin_sq', 'close_game', 'blowout', 'surprise_abs', 'fav_leading', 'ot_risk'];
function feats(r, k) {
  const C = r.C, pace = r.qs.slice(0, k).map(x => x - C / 4);
  const hm = r.hq.slice(0, k).reduce((a, b) => a + b, 0) - r.aq.slice(0, k).reduce((a, b) => a + b, 0), am = Math.abs(hm);
  const S = ok(r.S) ? r.S : 0, exp = -S * k / 4; // expected home margin at the break from the spread
  return [C - 224, pace[k - 1], k > 1 ? pace[k - 2] : 0, pace.reduce((a, b) => a + b, 0), Math.abs(S), Math.min(am, 35), Math.min(am, 35) ** 2 / 10,
    am <= 5 ? 1 : 0, am >= 20 ? 1 : 0, Math.min(Math.abs(hm - exp), 35), Math.sign(hm) === Math.sign(-S) && S !== 0 ? 1 : 0, k === 3 ? Math.max(0, 6 - am) : 0];
}
const banked = (r, k) => r.qs.slice(0, k).reduce((a, b) => a + b, 0);
const reg = r => r.qs.reduce((a, b) => a + b, 0);            // regulation total
const residReg = (r, k) => reg(r) - banked(r, k) - r.C * (4 - k) / 4;
const MB = am => am <= 2 ? 0 : am <= 5 ? 1 : am <= 9 ? 2 : am <= 14 ? 3 : 4; // |margin| band for the overtime rate
const absM = (r, k) => Math.abs(r.hq.slice(0, k).reduce((a, b) => a + b, 0) - r.aq.slice(0, k).reduce((a, b) => a + b, 0));
const resid = (r, k) => r.F - banked(r, k) - r.C * (4 - k) / 4; // remaining scoring beyond the closing-total pace
function currentFair(r, k) {
  const hm = r.hq.slice(0, k).reduce((a, b) => a + b, 0) - r.aq.slice(0, k).reduce((a, b) => a + b, 0);
  const c = fairLiveTotal({ closingTotal: r.C, q1Total: r.qs[0], q2Total: k > 1 ? r.qs[1] : undefined, q3Total: k > 2 ? r.qs[2] : undefined, margin: Math.abs(hm), spreadHome: r.S });
  return { fair: c.fairTotal, sd: OLD_SD[c.stage] };
}

// ---------- fitting ----------
function fitStage(train, k) {
  const X = train.map(r => feats(r, k)), y = train.map(r => resid(r, k));
  const resetMean = mean(y);
  // lambda on the last training season
  const lastS = Math.max(...train.map(r => r.season)), inner = train.filter(r => r.season < lastS), val = train.filter(r => r.season === lastS);
  let best = { lam: 30, mae: Infinity };
  if (inner.length > 1000 && val.length > 200) for (const lam of [1, 10, 30, 100, 300, 1000, 3000]) {
    const m = L.ridge(inner.map(r => feats(r, k)), inner.map(r => resid(r, k)), lam);
    const mae = mean(val.map(r => Math.abs(m.predict(feats(r, k)) - resid(r, k)))); if (mae < best.mae) best = { lam, mae };
  }
  const rg = L.ridge(X, y, best.lam);
  const nets = [1, 2, 3].map(seed => L.mlp(X, y, { hidden: 8, l2: 3e-3, epochs: 300, lr: 0.01, seed }));
  const net = { predict: f => mean(nets.map(n => n.predict(f))), json: () => nets.map(n => n.json()) };
  // predictive spread: residual SD on training rows (ridge), by margin band for OT risk / garbage time
  const sdAll = L.sd(train.map((r, i) => y[i] - rg.predict(X[i])));
  const sdCur = L.sd(train.map(r => r.F - currentFair(r, k).fair));
  // MIXTURE: regulation remaining (ridge) + overtime (rate by |margin| band, empirical OT points). OT is what makes
  // the plain regression's tails fat; splitting it out gives a tighter regulation spread and an honest right tail.
  const yr = train.map(r => residReg(r, k)), rr = L.ridge(X, yr, best.lam);
  const sdReg = L.sd(train.map((r, i) => yr[i] - rr.predict(X[i])));
  const otN = [0, 0, 0, 0, 0], otD = [0, 0, 0, 0, 0], otPts = [];
  for (const r of train) { const b = MB(absM(r, k)), ot = r.F - reg(r); otD[b]++; if (ot > 0) { otN[b]++; otPts.push(ot); } }
  const base = otN.reduce((a, b) => a + b, 0) / otD.reduce((a, b) => a + b, 0);
  const otRate = otD.map((d, b) => (otN[b] + 50 * base) / (d + 50)); // shrunk toward the overall rate
  otPts.sort((a, b) => a - b);
  const otQ = Array.from({ length: 20 }, (_, i) => otPts[Math.floor((i + 0.5) / 20 * otPts.length)]); // 20 quantiles
  return { k, resetMean, lam: best.lam, ridge: rg, net, sd: sdAll, sdReset: L.sd(y), sdCur, rr, sdReg, otRate, otPts: otQ };
}
// mixture distribution -> P(final > line), and its median as the fair total
function mixProb(mu, sdReg, pOT, otPts, line) {
  const po = otPts.reduce((s, o) => s + Phi((mu + o - line) / sdReg), 0) / otPts.length;
  return (1 - pOT) * Phi((mu - line) / sdReg) + pOT * po;
}
function mixMedian(mu, sdReg, pOT, otPts) { let lo = mu - 30, hi = mu + 40; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (mixProb(mu, sdReg, pOT, otPts, m) > 0.5) lo = m; else hi = m; } return (lo + hi) / 2; }
function predict(m, r, k, which) {
  const base = banked(r, k) + r.C * (4 - k) / 4;
  if (which === 'current_sd') return { fair: currentFair(r, k).fair, sd: m.sdCur }; // current fair, spread re-fit on training seasons
  if (which === 'mix') { const mu = base + m.rr.predict(feats(r, k)), pOT = m.otRate[MB(absM(r, k))];
    return { fair: mixMedian(mu, m.sdReg, pOT, m.otPts), sd: m.sd, prob: line => mixProb(mu, m.sdReg, pOT, m.otPts, line), pOT }; }
  if (which === 'reset') return { fair: base + m.resetMean, sd: m.sdReset };
  if (which === 'ridge') return { fair: base + m.ridge.predict(feats(r, k)), sd: m.sd };
  if (which === 'net') return { fair: base + m.net.predict(feats(r, k)), sd: m.sd };
  return currentFair(r, k);
}

// ---------- walk-forward ----------
const MODELS = ['current', 'current_sd', 'reset', 'ridge', 'net', 'mix'];
const seasons = [...new Set(rows.map(r => r.season))].sort().filter(s => s >= FIRST_TEST);
const acc = {}; for (const s of STAGES) { acc[s.k] = {}; for (const m of MODELS) acc[s.k][m] = { ae: [], se: [], ll: [], br: [], z: [], bySeason: {} }; }
const t0 = Date.now();
for (const season of seasons) {
  const train = rows.filter(r => r.season < season), test = rows.filter(r => r.season === season);
  for (const s of STAGES) {
    const m = fitStage(train, s.k);
    for (const r of test) {
      const line = Math.round(banked(r, s.k) + r.C * (4 - s.k) / 4) + 0.5; // reference .5 line near the market's
      if (r.F === line) continue;
      const over = r.F > line ? 1 : 0;
      for (const name of MODELS) {
        const p = predict(m, r, s.k, name), e = r.F - p.fair, po = Math.min(1 - 1e-4, Math.max(1e-4, p.prob ? p.prob(line) : Phi((p.fair - line) / p.sd)));
        const a = acc[s.k][name]; a.ae.push(Math.abs(e)); a.se.push(e * e); a.z.push(e / p.sd);
        a.ll.push(-(over ? Math.log(po) : Math.log(1 - po))); a.br.push((po - over) ** 2);
        (a.bySeason[season] ??= []).push(Math.abs(e)); (a.llSeason ??= {}, a.llSeason[season] ??= []).push(a.ll[a.ll.length - 1]);
      }
    }
  }
  console.log('season ' + season + ' done (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)');
}

// ---------- recorded live breaks (the only real test against the market) ----------
const finalTotals = new Map(rows.map(r => [r.gid, r.F]));
const live = [];
const qpd = path.join(__dirname, 'quarter-pace-data');
for (const f of fs.existsSync(qpd) ? fs.readdirSync(qpd).filter(n => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)) : []) {
  const lines = fs.readFileSync(path.join(qpd, f), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  const fin = new Map(lines.filter(r => r.type === 'final').map(r => [r.gid, r.total ?? (r.away_score + r.home_score)]));
  for (const r of lines) if (r.type === 'break' && r.clean && ok(r.live_total) && ok(r.closing_total) && r.quarter_totals) {
    const F = fin.get(r.gid) ?? finalTotals.get(r.gid); if (!ok(F) || F === r.live_total) continue;
    live.push({ ...r, F });
  }
}
// final models for the live test: trained on every game before the first recorded day
const firstLive = live.length ? live.map(r => r.date).sort()[0] : '9999';
const trainLive = rows.filter(r => String(r.kickoff).slice(0, 10) < firstLive);
const finalModels = {}; for (const s of STAGES) finalModels[s.k] = fitStage(trainLive, s.k);
const liveRes = {}; for (const m of MODELS) liveRes[m] = { br: [], brShr: [], bets: [] };
const amPct = x => { const v = +x; return !ok(v) || v === 0 ? NaN : v < 0 ? -v / (-v + 100) : 100 / (v + 100); };
for (const r of live) {
  const k = { endQ1: 1, halftime: 2, endQ3: 3 }[r.stage]; if (!k) continue;
  const qt = r.quarter_totals, hs = r.home_score, as = r.away_score;
  // rebuild the game row the models need (home/away quarter split is unknown; only |margin| and sign vs spread matter)
  const hm = hs - as, gr = { C: r.closing_total, S: r.spread_home ?? NaN, qs: [...qt, 0, 0, 0].slice(0, 4), hq: [hm, 0, 0], aq: [0, 0, 0], F: r.F };
  for (const name of MODELS) {
    const p = name === 'current' ? (() => { const c = fairLiveTotal({ closingTotal: r.closing_total, q1Total: qt[0], q2Total: qt[1], q3Total: qt[2], margin: Math.abs(hm), spreadHome: r.spread_home }); return { fair: c.fairTotal, sd: OLD_SD[c.stage] }; })()
      : predict(finalModels[k], gr, k, name);
    const raw = p.prob ? p.prob(r.live_total) : Phi((p.fair - r.live_total) / p.sd), shr = Math.min(0.65, Math.max(0.35, 0.5 + 0.3 * (raw - 0.5))), over = r.F > r.live_total ? 1 : 0;
    const a = liveRes[name]; a.br.push((raw - over) ** 2); a.brShr.push((shr - over) ** 2);
    // paper bet: side with the edge, price from the live American odds, 2c fee, stale lines skipped
    const side = shr >= 0.5 ? 1 : -1, ps = side > 0 ? shr : 1 - shr, price = amPct(side > 0 ? r.over_american : r.under_american);
    if (!r.stale_line && ok(price) && price <= 0.8 && ps - price - 0.02 >= 0.02) a.bets.push({ win: (side > 0) === (over === 1), cost: price + 0.02 });
  }
}

// ---------- report ----------
const f = (x, d = 2) => ok(x) ? x.toFixed(d) : '-';
const out = ['# Quarter Pace ML rebuild — walk-forward results', '', 'Generated ' + new Date().toISOString() + ' by model/intra-game/qp-ml.js. ' + rows.length + ' games with quarters and a closing total; test seasons ' + seasons[0] + '–' + seasons[seasons.length - 1] + ' (each trained only on earlier seasons).', ''];
let verdict = {};
for (const s of STAGES) {
  out.push('## ' + s.stage + ' (n=' + acc[s.k].current.ae.length + ' test games)', '', '| model | MAE | RMSE | log loss | Brier | z-SD (1.00 = calibrated spread) | seasons beating current: MAE | seasons beating current: log loss |', '|---|---|---|---|---|---|---|---|');
  for (const m of MODELS) {
    const a = acc[s.k][m], wins = seasons.filter(se => mean(a.bySeason[se]) < mean(acc[s.k].current.bySeason[se])).length,
      llw = seasons.filter(se => mean(a.llSeason[se]) < mean(acc[s.k].current.llSeason[se])).length;
    out.push('| ' + m + ' | ' + f(mean(a.ae)) + ' | ' + f(Math.sqrt(mean(a.se))) + ' | ' + f(mean(a.ll), 4) + ' | ' + f(mean(a.br), 4) + ' | ' + f(L.sd(a.z)) + ' | ' + (m === 'current' ? '- | -' : wins + '/' + seasons.length + ' | ' + llw + '/' + seasons.length) + ' |');
  }
  const cur = acc[s.k].current, cands = ['ridge', 'net', 'mix'].map(m => ({ m, a: acc[s.k][m] }))
    // win rule: better log loss (what prices a bet) overall AND in 75%+ of test seasons, MAE no worse than 0.02
    .filter(c => mean(c.a.ll) < mean(cur.ll) && mean(c.a.ae) <= mean(cur.ae) + 0.02 && seasons.filter(se => mean(c.a.llSeason[se]) < mean(cur.llSeason[se])).length >= Math.ceil(0.75 * seasons.length))
    .sort((x, y) => mean(x.a.ll) - mean(y.a.ll));
  verdict[s.k] = cands.length ? cands[0].m : 'current';
  out.push('', 'Gain of the best fitted model over current: MAE ' + f(mean(cur.ae) - Math.min(...['ridge', 'net', 'mix'].map(m => mean(acc[s.k][m].ae))), 3) + ' points. Winner (must beat current on log loss overall and in 75%+ of seasons, MAE within 0.02): **' + verdict[s.k] + '**', '');
}
out.push('## Against the real live line at recorded breaks', '', live.length + ' clean breaks with a live line and a final score (' + [...new Set(live.map(r => r.date))].sort().join(', ') + '). Models trained only on games before ' + firstLive + '.', '',
  '| model | Brier raw | Brier shrunk (0.30) | coin | paper bets | won | ROI after fee |', '|---|---|---|---|---|---|---|');
for (const m of MODELS) { const a = liveRes[m], won = a.bets.filter(b => b.win).length, roi = a.bets.length ? a.bets.reduce((s, b) => s + (b.win ? 1 - b.cost : -b.cost), 0) / a.bets.reduce((s, b) => s + b.cost, 0) : NaN;
  out.push('| ' + m + ' | ' + f(mean(a.br), 3) + ' | ' + f(mean(a.brShr), 3) + ' | 0.250 | ' + a.bets.length + ' | ' + won + ' | ' + (ok(roi) ? (100 * roi).toFixed(1) + '%' : '-') + ' |'); }
out.push('', 'With this few breaks one or two results swing the ROI by 10+ points; it is not evidence of an edge either way.', '');
out.push('## Decision (2026-12-17)', '',
  '- Every fitted model (ridge, neural net, regulation + overtime mixture) lands within 0.01-0.04 points of MAE of the hand-set model. In-game score state beyond the closing total carries almost no extra information about the rest of the game; this is the ceiling for quarter scores + closing line.',
  '- The hand-set coefficients were themselves fit on all of these games, so "current" is flattered here; the fitted models still could not beat it by a margin worth switching for.',
  '- The one consistent fix: the old spreads (14.9 / 12.44 / 8.8) were too narrow (z-SD 1.07 / 1.09 / 1.17), so every probability was overconfident. Widening them (current_sd) wins log loss in 7/8, 7/8 and 5/8 seasons. Applied to js/core/quarter-pace.js: 15.9 / 13.5 / 10.3.',
  '- Against real live lines the models are all a coin flip. Any edge has to come from the market being slow or wrong at a break (stale lines, alt strikes), not from a better scoring forecast.', '');
fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'results', 'qp-ml.md'), out.join('\n') + '\n');
// fitted weights on ALL games (for the watcher), only for stages where a fitted model won
const all = {}; for (const s of STAGES) { const m = fitStage(rows, s.k);
  all[s.stage] = { use: verdict[s.k], feats: FEATS, ridge: { b0: m.ridge.b0, w: m.ridge.w, lambda: m.lam }, net: m.net.json(), sd: m.sd, sdCurrent: m.sdCur }; }
fs.mkdirSync(path.join(__dirname, 'models'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'models', 'qp-ml.json'), JSON.stringify({ built: new Date().toISOString(), games: rows.length, stages: all }, null, 1) + '\n');
console.log(out.join('\n'));
