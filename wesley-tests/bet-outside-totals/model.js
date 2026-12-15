// The Straddle — bet BOTH alternate totals: Over (listed+X) AND Under (listed-X).
// Wins when the final total lands OUTSIDE the ±X band around the listed total.
// Fair outside probability: empirical closing-total band fractions (all seasons
// 2016+, n=13,221, ANALYSIS.md) piecewise-linearly interpolated, blended to a
// Normal(mean +0.42, SD 18.05) tail beyond ±36. Side split from the same Normal,
// rescaled so over-outside + under-outside = empirical outside probability.
// Paper only. Win-first 90/10 (D-028), quarter-Kelly, max price 80% (D-027).
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Straddle = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const NAME = 'The Straddle';
  const SD = 18.05, MEAN = 0.42; // actual - closing total, 2016+, n=13,221
  // [x, fraction within ±x] closing total, all seasons (logged 2026-12-15)
  const WITHIN = [[0,0.007],[1,0.052],[2,0.097],[3,0.140],[5,0.227],[10,0.432],[18,0.694],[36,0.956]];
  const erf = z => { const s = z < 0 ? -1 : 1; z = Math.abs(z);
    const t = 1 / (1 + 0.3275911 * z);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
    return s * y; };
  const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const withinNormal = x => normCdf((x - MEAN) / SD) - normCdf((-x - MEAN) / SD);

  function withinProb(x) {
    x = Math.max(0, +x || 0);
    if (x >= 36) { // blend empirical anchor to normal tail
      const w = Math.min(1, (x - 36) / 24);
      return Math.min(0.999, (1 - w) * 0.956 + w * Math.max(0.956, withinNormal(x)));
    }
    for (let i = 1; i < WITHIN.length; i++) {
      if (x <= WITHIN[i][0]) {
        const [x0, y0] = WITHIN[i - 1], [x1, y1] = WITHIN[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
    }
    return 0.956;
  }
  const outsideProb = x => 1 - withinProb(x);
  function sideProbs(x) { // P(final > listed+X), P(final < listed-X)
    const out = outsideProb(x);
    const oN = 1 - normCdf((x - MEAN) / SD), uN = normCdf((-x - MEAN) / SD);
    const tot = oN + uN || 1;
    return { over: out * oN / tot, under: out * uN / tot, outside: out, within: 1 - out };
  }
  const fairAmerican = p => !(p > 0 && p < 1) ? null : (p >= 0.5 ? -100 * p / (1 - p) : 100 * (1 - p) / p);
  const americanToProb = a => a == null || a === 0 ? null : (a < 0 ? -a / (-a + 100) : 100 / (a + 100));
  // price input: percent (1-99) in 'pct' mode, American in 'am' mode -> prob 0..1
  function toProb(v, mode) {
    if (v == null || v === '' || isNaN(+v)) return null;
    if (mode === 'am') return americanToProb(+v);
    const p = +v > 1 ? +v / 100 : +v; // accept 57 or 0.57
    return p > 0 && p < 1 ? p : null;
  }
  // Evaluate The Straddle. stake = total across both legs, split for equal gross payout.
  function evaluate(o) {
    o = o || {};
    const x = Math.max(0, +o.x || 0), stake = Math.max(0, +o.stake || 0);
    const pOver = toProb(o.overPrice, o.priceMode), pUnder = toProb(o.underPrice, o.priceMode);
    const s = sideProbs(x);
    const r = { name: NAME, x, listedTotal: +o.listedTotal || null,
      overLine: o.listedTotal ? +o.listedTotal + x : null,
      underLine: o.listedTotal ? +o.listedTotal - x : null,
      withinProb: s.within, outsideProb: s.outside, overProb: s.over, underProb: s.under,
      fairCombinedPct: s.outside * 100, fairCombinedAmerican: fairAmerican(s.outside),
      fairOverPct: s.over * 100, fairUnderPct: s.under * 100,
      pOver, pUnder, stake, verdict: 'PASS', reasons: [] };
    if (pOver == null || pUnder == null) { r.reasons.push('Enter both alternate prices.'); return r; }
    r.combinedPrice = pOver + pUnder;               // cost per $1 gross payout
    r.edge = s.outside - r.combinedPrice;           // prob points vs fair
    r.evPerDollar = s.outside / r.combinedPrice - 1;
    r.ev = stake * r.evPerDollar;
    r.grossPayout = stake / r.combinedPrice;        // collected if outside (either side)
    r.profitIfOutside = r.grossPayout - stake;
    r.lossIfInside = -stake;
    r.stakeOver = r.grossPayout * pOver;
    r.stakeUnder = r.grossPayout * pUnder;
    r.legEvOver = s.over / pOver - 1; r.legEvUnder = s.under / pUnder - 1;
    const kelly = r.combinedPrice < 1 ? Math.max(0, (s.outside - r.combinedPrice) / (1 - r.combinedPrice)) : 0;
    r.kelly = kelly; r.quarterKelly = kelly / 4;
    // win-first score 90/10 (D-028): mostly hit prob, a little edge
    r.score = 0.9 * s.outside + 0.1 * Math.max(0, Math.min(1, 0.5 + r.edge * 5));
    if (r.combinedPrice > 0.80 && s.outside <= 0.80) r.reasons.push('Combined price over 80% cap (D-027) without matching hit rate.');
    if (r.edge >= 0.02) { r.verdict = 'TAKE'; r.reasons.push('Combined price ≥2 pts under fair outside prob.'); }
    else if (r.edge > 0) { r.verdict = 'WATCH'; r.reasons.push('Positive EV but under 2-pt buffer — vig/fees may erase it.'); }
    else r.reasons.push('Combined price at/above fair — book vig wins.');
    r.reasons.push('Paper forward test only; base rate, no game conditions yet.');
    return r;
  }
  return { NAME, SD, MEAN, WITHIN, withinProb, outsideProb, sideProbs, fairAmerican, americanToProb, toProb, evaluate };
});
