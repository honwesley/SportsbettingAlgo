#!/usr/bin/env node
// Quarter Pace alternate-total ladder. At a quarter break it prices every Over/Under strike near the fair total
// (NBA alt totals step by 2 points: 224.5, 226.5, 228.5, ...), says the most you should pay for each side
// ("take ask <= X cents", after the 2-cent Robinhood fee), and, when asks are known, splits a paper stake across
// every strike that shows an edge with one joint Kelly (the strikes all ride on the same final total, so they are
// sized together, not one Kelly each). Paper only.
//
// The probabilities are calibrated the same way as the main line: the model's fair total and spread are pulled 70%
// back toward the market's own center and spread (on 55 recorded breaks the raw model was worse than a coin flip).
// When the Kalshi ladder is available its center comes from the Kalshi prices (fresher than the DraftKings feed line).
//
// Manual use (type in the asks you see on Robinhood):
//   node model/intra-game/alt-ladder.js --fair 231.4 --sd 8.8 --market 226.5 --asks 224.5o61,226.5o52,228.5o44,228.5u58
//   (o = Over ask in cents, u = Under ask in cents). --bankroll 1000 prints dollars too.
'use strict';

const FEE = 0.02;          // Robinhood: 50-cent contract costs 52 cents all-in
const SHRINK = 0.3;        // keep 30% of the model's disagreement with the market (same as the main-line calibration)
const MIN_EDGE = 0.02;     // need 2 cents of edge after the fee before staking
const MAX_ASK = 0.80, MIN_ASK = 0.05;
const KELLY_FRACTION = 0.25, MAX_TOTAL_STAKE = 0.05; // quarter Kelly, and never more than 5% of bankroll on one break
const STEP = 2;

function Phi(z) { // normal CDF (Abramowitz-Stegun 26.2.17, same as quarter-pace.js)
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
function PhiInv(p) { let lo = -8, hi = 8; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
const r2 = x => Math.round(x * 100) / 100;

// market center and spread from a Kalshi ladder: probit of each Over mid is (mu - S) / sigma, fit by least squares
function marketFromLadder(strikes) {
  const pts = strikes.filter(k => Number.isFinite(k.mid) && k.mid >= 0.1 && k.mid <= 0.9).map(k => ({ s: k.strike, z: PhiInv(k.mid) }));
  if (pts.length < 2) {
    if (pts.length === 1) return { mu: pts[0].s, sigma: NaN }; // one strike near 50/50: its strike is the center
    return null;
  }
  const n = pts.length, ms = pts.reduce((a, p) => a + p.s, 0) / n, mz = pts.reduce((a, p) => a + p.z, 0) / n;
  let sxx = 0, sxz = 0; for (const p of pts) { sxx += (p.s - ms) ** 2; sxz += (p.s - ms) * (p.z - mz); }
  const slope = sxz / sxx; // = -1/sigma
  if (!(slope < 0)) return { mu: ms + 0, sigma: NaN };
  const sigma = -1 / slope, mu = ms + mz * sigma;
  return { mu, sigma };
}

// probability the game finishes OVER strike S, calibrated toward the market
function overProb(S, m) { return Phi((m.mu - S) / m.sigma); }
function calibrated(fair, sd, market) {
  const mu0 = Number.isFinite(market.mu) ? market.mu : fair;
  const sd0 = Number.isFinite(market.sigma) && market.sigma > 2 && market.sigma < 30 ? market.sigma : sd;
  return { mu: mu0 + SHRINK * (fair - mu0), sigma: sd0 + SHRINK * (sd - sd0), marketMu: mu0, marketSigma: sd0 };
}
function grid(center, strikes) {
  if (strikes && strikes.length) return [...new Set(strikes)].sort((a, b) => a - b);
  const c = Math.round(center - 0.5) + 0.5; // nearest X.5
  const out = []; for (let k = -5; k <= 5; k++) out.push(c + STEP * k); return out;
}

// joint Kelly over correlated strike bets: maximize E[log(1 + sum f_i * r_i(T))] over the final total T
function jointKelly(bets, dist) {
  const n = bets.length; if (!n) return [];
  const pay = bets.map(b => dist.map(o => (b.side === 'over' ? o.T > b.strike : o.T < b.strike) ? 1 / b.cost - 1 : -1));
  let f = Array(n).fill(0.001);
  for (let it = 0; it < 4000; it++) {
    const g = Array(n).fill(0);
    for (let j = 0; j < dist.length; j++) {
      let w = 1; for (let i = 0; i < n; i++) w += f[i] * pay[i][j];
      if (w <= 1e-9) w = 1e-9;
      for (let i = 0; i < n; i++) g[i] += dist[j].p * pay[i][j] / w;
    }
    const lr = 0.02 / (1 + it / 500);
    f = f.map((x, i) => Math.max(0, x + lr * g[i]));
    const s = f.reduce((a, b) => a + b, 0); if (s > 0.9) f = f.map(x => x * 0.9 / s);
  }
  return f;
}
function totalDist(m) { // final-total distribution on whole points
  const out = [];
  for (let T = Math.floor(m.mu - 5 * m.sigma); T <= Math.ceil(m.mu + 5 * m.sigma); T++)
    out.push({ T, p: Phi((T + 0.5 - m.mu) / m.sigma) - Phi((T - 0.5 - m.mu) / m.sigma) });
  const s = out.reduce((a, o) => a + o.p, 0); out.forEach(o => { o.p /= s; });
  return out;
}

// price a ladder. fair/sd from fairLiveTotal; market = {mu, sigma} (sigma may be NaN); strikes = [{strike, over_ask, under_ask, mid}] or []
function priceLadder({ fair, sd, market, strikes = [] }) {
  const m = calibrated(fair, sd, market || {});
  const byStrike = new Map(strikes.map(k => [k.strike, k]));
  const rows = grid(m.marketMu, strikes.map(k => k.strike)).map(S => {
    const p = overProb(S, m), k = byStrike.get(S) || {};
    const row = { strike: S, over_prob: Math.round(p * 10000) / 10000, over_cap: Math.floor(100 * (p - FEE)), under_cap: Math.floor(100 * (1 - p - FEE)),
      over_ask: k.over_ask ?? null, under_ask: k.under_ask ?? null, over_edge: null, under_edge: null };
    if (Number.isFinite(k.over_ask)) row.over_edge = Math.round(100 * (p - k.over_ask / 100 - FEE));
    if (Number.isFinite(k.under_ask)) row.under_edge = Math.round(100 * (1 - p - k.under_ask / 100 - FEE));
    return row;
  }).filter(r => r.over_prob >= 0.03 && r.over_prob <= 0.97);
  // every strike/side whose ask leaves MIN_EDGE after the fee is a candidate; size them together
  const cands = [];
  for (const r of rows) for (const side of ['over', 'under']) {
    const ask = r[side + '_ask']; if (!Number.isFinite(ask)) continue;
    const a = ask / 100, p = side === 'over' ? r.over_prob : 1 - r.over_prob;
    if (a < MIN_ASK || a > MAX_ASK || p - a - FEE < MIN_EDGE) continue;
    cands.push({ strike: r.strike, side, ask, cost: a + FEE, prob: p });
  }
  const f = jointKelly(cands, totalDist(m));
  let stakes = cands.map((c, i) => ({ ...c, stake_pct: f[i] * KELLY_FRACTION * 100 }));
  const tot = stakes.reduce((a, s) => a + s.stake_pct, 0);
  if (tot > MAX_TOTAL_STAKE * 100) stakes.forEach(s => { s.stake_pct *= MAX_TOTAL_STAKE * 100 / tot; });
  stakes = stakes.filter(s => s.stake_pct >= 0.05).map(s => ({ strike: s.strike, side: s.side, ask: s.ask, prob: r2(s.prob), cost: r2(s.cost), stake_pct: r2(s.stake_pct) }));
  return { mu: r2(m.mu), sigma: r2(m.sigma), market_mu: r2(m.marketMu), market_sigma: Number.isFinite(m.marketSigma) ? r2(m.marketSigma) : null, rows, stakes };
}

function renderLadder(L, { indent = '    ', bankroll = NaN } = {}) {
  const out = [indent + 'ALT TOTALS  calibrated center ' + L.mu + ' sd ' + L.sigma + ' (market ' + L.market_mu + (L.market_sigma ? ' sd ' + L.market_sigma : '') + ')',
    indent + ' strike   P(over)  take Over at <=  take Under at <=   Over ask/edge   Under ask/edge'];
  const c = x => x <= 0 ? '  --' : String(x).padStart(3) + 'c';
  const ae = (a, e) => Number.isFinite(a) ? (String(a).padStart(3) + 'c ' + (e >= 0 ? '+' : '') + e).padEnd(10) : '   -'.padEnd(10);
  for (const r of L.rows) out.push(indent + ' ' + String(r.strike).padStart(6) + '   ' + (Math.round(r.over_prob * 100) + '%').padStart(5) + '        ' + c(r.over_cap) + '             ' + c(r.under_cap) + '          ' + ae(r.over_ask, r.over_edge) + '      ' + ae(r.under_ask, r.under_edge));
  if (L.stakes.length) {
    out.push(indent + 'PAPER SPLIT (joint quarter Kelly, all strikes ride on one final total):');
    for (const s of L.stakes) out.push(indent + '  ' + s.side.toUpperCase() + ' ' + s.strike + ' at ' + s.ask + 'c  ->  ' + s.stake_pct.toFixed(2) + '% of bankroll' + (Number.isFinite(bankroll) ? ' ($' + (bankroll * s.stake_pct / 100).toFixed(2) + ')' : ''));
  } else if (L.rows.some(r => Number.isFinite(r.over_ask) || Number.isFinite(r.under_ask))) out.push(indent + 'No strike clears 2c of edge after the fee at these asks.');
  else out.push(indent + 'No asks loaded: buy only at or under the "take at" prices.');
  return out.join('\n');
}

module.exports = { priceLadder, renderLadder, marketFromLadder, jointKelly, Phi, PhiInv, FEE, SHRINK, STEP };

if (require.main === module) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const fair = +arg('--fair'), sd = +(arg('--sd') || 8.8), mkt = +arg('--market'), bankroll = +(arg('--bankroll') || NaN);
  if (!Number.isFinite(fair) || !Number.isFinite(mkt)) {
    console.log('usage: node model/intra-game/alt-ladder.js --fair 231.4 --sd 8.8 --market 226.5 [--asks 224.5o61,228.5u58] [--bankroll 1000]');
    console.log('fair and sd come from the watcher\'s break line (sd: 14.9 after Q1, 12.44 at halftime, 8.8 after Q3); market is the main live total.');
    process.exit(1);
  }
  const strikes = new Map();
  for (const tok of String(arg('--asks') || '').split(',').filter(Boolean)) {
    const m = /^(\d+(?:\.\d+)?)([ou])(\d+)$/i.exec(tok.trim()); if (!m) { console.log('skipping "' + tok + '" (format 228.5o52)'); continue; }
    const S = +m[1], k = strikes.get(S) || { strike: S }; k[m[2].toLowerCase() === 'o' ? 'over_ask' : 'under_ask'] = +m[3]; strikes.set(S, k);
  }
  const list = [...strikes.values()];
  // typed asks fill in their strikes; the rest of the 2-point grid around the market still gets "take at" prices
  const g = []; const c0 = Math.round(mkt - 0.5) + 0.5; for (let k = -5; k <= 5; k++) g.push(c0 + STEP * k);
  for (const S of g) if (!strikes.has(S)) list.push({ strike: S });
  console.log(renderLadder(priceLadder({ fair, sd, market: { mu: mkt, sigma: NaN }, strikes: list }), { indent: '', bankroll }));
}
