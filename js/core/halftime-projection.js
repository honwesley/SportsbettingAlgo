// Halftime intra-game projection (Wesley 2026-12-15)
// Blowout 1H -> starters rest -> 2H total below 1H pace projection.
// Bucket adj = mean(2H - 1H) by |halftime margin|, 14,072 games
// (model/intra-game/analyze-blowout.js). Win-first use: true% for
// live re-evaluation; edge is only 10% consideration (90/10).
(function (root) {
  'use strict';
  var BUCKETS = [ // [maxAbsMargin, adj2Hvs1H, label]
    [5, -2.54, '0-5'], [10, -2.46, '6-10'], [15, -2.63, '11-15'],
    [20, -2.38, '16-20'], [Infinity, -3.58, '21+']];
  function bucket(absMargin, adjOverride) {
    for (var i = 0; i < BUCKETS.length; i++)
      if (absMargin <= BUCKETS[i][0])
        return { label: BUCKETS[i][2],
          adj: adjOverride && adjOverride[BUCKETS[i][2]] != null
            ? adjOverride[BUCKETS[i][2]] : BUCKETS[i][1] };
    return { label: '21+', adj: -3.58 };
  }
  function normCdf(z) { return 1 / (1 + Math.exp(-1.702 * z)); }
  // o: {halfTotal, halfMarginHome (signed, + = home leads),
  //     pregameTotal?, pregameSpreadHome? (neg = home fav),
  //     adjOverride? {bucketLabel: adj} for walk-forward backtests}
  function project(o) {
    var margin = o.halfMarginHome || 0;
    var b = bucket(Math.abs(margin), o.adjOverride);
    var pace2H = o.halfTotal + b.adj;
    var pred2H = pace2H, blend = 0;
    if (o.pregameTotal != null && isFinite(o.pregameTotal)) {
      // Regression to pregame mean: 1H pace only partly persists.
      blend = 0.30;
      pred2H = (1 - blend) * pace2H + blend * (o.pregameTotal / 2);
    }
    // Expected 2H margin: half the pregame spread edge, damped in
    // blowouts (starters rest, trailing team vs bench).
    var damp = Math.abs(margin) >= 21 ? 0.5 : Math.abs(margin) >= 16 ? 0.75 : 1;
    var exp2HMargin = o.pregameSpreadHome != null && isFinite(o.pregameSpreadHome)
      ? (-o.pregameSpreadHome / 2) * damp : 0;
    var expFinalMargin = margin + exp2HMargin;
    var sigma2H = 11.5; // sd of 2H margin, approx
    var homeWinProb = normCdf(expFinalMargin / sigma2H);
    return { bucket: b.label, bucketAdj: b.adj,
      predSecondHalfTotal: pred2H,
      predFinalTotal: o.halfTotal + pred2H,
      naiveFinalTotal: 2 * o.halfTotal,
      pregameBlend: blend,
      expSecondHalfMargin: exp2HMargin,
      expFinalMargin: expFinalMargin,
      homeWinProb: homeWinProb, awayWinProb: 1 - homeWinProb };
  }
  var api = { BUCKETS: BUCKETS, bucket: bucket, project: project };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HalftimeProjection = api;
})(typeof window !== 'undefined' ? window : globalThis);
