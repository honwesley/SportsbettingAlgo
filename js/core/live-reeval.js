// Live odds re-evaluation + derived moneyline (Wesley 2026-12-14/15)
// Paper bets log only when Wesley is online and confirms; no offline fills.
// Live lines lag 1-2 min: stale odds created false edges. User inputs
// current live price, model re-evaluates true% vs that price.
// Low-frequency: win probability first (90/10, D-028), edge only 10% consideration.
(function (root) {
  'use strict';
  // Spread (home, negative=favorite) -> home win prob. Logistic fit approx:
  // NBA ~ 1 pt spread ≈ 3.5% win prob near pick'em, sigma ~12 pts.
  function spreadToWinProb(spreadHome, sigma) {
    sigma = sigma || 12;
    var z = -spreadHome / sigma;
    return 1 / (1 + Math.exp(-1.702 * z)); // normal approx
  }
  function probToAmerican(p) {
    if (p <= 0 || p >= 1) return null;
    return p >= 0.5 ? Math.round(-100 * p / (1 - p)) : Math.round(100 * (1 - p) / p);
  }
  function derivedMoneyline(spreadHome) {
    var ph = spreadToWinProb(spreadHome);
    return { homeProb: ph, awayProb: 1 - ph,
      homeML: probToAmerican(ph), awayML: probToAmerican(1 - ph) };
  }
  // Time context: lead meaning scales with time remaining.
  // fracRemaining 1=start, 0=end. Returns weight 0..1 for lead signal.
  function leadWeight(fracRemaining) {
    var f = Math.max(0, Math.min(1, fracRemaining));
    return Math.pow(1 - f, 0.7);
  }
  // Re-evaluate a signal at user-entered live price.
  // input: {trueProb, stalePrice, livePrice, lead, fracRemaining, league}
  // prices are probabilities 0..1 (e.g. 0.70). Returns verdict card data.
  function reevaluate(o) {
    var edge = o.trueProb - o.livePrice;
    var staleEdge = o.trueProb - (o.stalePrice != null ? o.stalePrice : o.livePrice);
    var lw = leadWeight(o.fracRemaining != null ? o.fracRemaining : 0.5);
    // Win-first score 90/10 (D-028, supersedes D-026 80/20): hit prob dominates, edge 10%.
    var score = 0.9 * o.trueProb + 0.1 * Math.max(0, Math.min(1, 0.5 + edge * 5));
    var drawbacks = [];
    if (edge < 0) drawbacks.push('Negative edge at live price: paying above true%.');
    if (staleEdge - edge > 0.05) drawbacks.push('Most stale edge was lag, gone at live price.');
    if (o.livePrice > 0.80) drawbacks.push('Above 80% max price cap (D-027).');
    if (lw < 0.35 && Math.abs(o.lead || 0) >= 10)
      drawbacks.push('Big lead early: weak signal, comebacks common' +
        (o.league === 'NBA' ? ' in NBA.' : '.'));
    var take = o.trueProb >= 0.60 && edge >= -0.02 && o.livePrice <= 0.80;
    return { trueProb: o.trueProb, livePrice: o.livePrice, edge: edge,
      staleEdge: staleEdge, leadWeight: lw, score: score,
      verdict: take ? 'TAKE (paper, confirm online)' : 'PASS',
      drawbacks: drawbacks };
  }
  var api = { spreadToWinProb: spreadToWinProb, probToAmerican: probToAmerican,
    derivedMoneyline: derivedMoneyline, leadWeight: leadWeight, reevaluate: reevaluate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LiveReeval = api;
})(typeof window !== 'undefined' ? window : globalThis);
