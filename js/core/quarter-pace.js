// Quarter-pace live fair total model (Wesley 2026-12-15).
//
// Pace is quarter-first:
//   pace_q1 = q1_total - closing_total/4, ..., pace_q4 = q4_total - closing_total/4
// Half pace is aggregate only:
//   pace_1h = pace_q1 + pace_q2, pace_2h = pace_q3 + pace_q4
//
// Fair live total = points already banked + expected remaining points.
// The model does NOT extrapolate a hot quarter. Historical quarter pace
// mostly resets; only small adjacent-quarter carry and small margin / spread /
// closing-total adjustments are applied. Coefficients are provisional from
// Wesley-run quarter-pace-features.js on 13,254 games and are shrunk because
// walk-forward gains over reset were only about 0.01-0.03 MAE. Paper only
// until recorder live quarter/halftime prices prove an edge.
(function (root) {
  'use strict';
  var QUARTER_OFFSET = [0.46, 0.33, 0.17, -1.80]; // mean pace_q1..pace_q4
  // Spread of the final total around the fair total. Re-fit 2026-12-17 (model/intra-game/qp-ml.js, walk-forward
  // 2019-2026): the old 14.9 / 12.44 / 8.8 were too narrow (errors ran 7-17% wider), which made probabilities overconfident.
  var RESIDUAL_SD = { afterQ1: 15.9, halftime: 13.5, afterQ3: 10.3 };
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function num(x, fallback) { var v = Number(x); return Number.isFinite(v) ? v : fallback; }
  function normalCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function marginAdjHalftime(absMargin) {
    if (!Number.isFinite(absMargin)) return 0;
    if (absMargin <= 5) return -0.43;
    if (absMargin <= 10) return -0.16;
    if (absMargin <= 15) return 0.10;
    if (absMargin <= 20) return 1.19;
    if (absMargin <= 25) return 0.53;
    return 1.66;
  }
  function marginAdjQ4(absMargin) {
    if (!Number.isFinite(absMargin)) return 0;
    if (absMargin <= 3) return -0.42;
    if (absMargin <= 5) return -0.12;
    if (absMargin <= 8) return -0.19;
    if (absMargin <= 12) return 0.19;
    if (absMargin <= 20) return 0.37;
    if (absMargin <= 30) return 0.03;
    return 0.30;
  }
  function fairLiveTotal(input) {
    input = input || {};
    var closingTotal = num(input.closingTotal, NaN);
    if (!Number.isFinite(closingTotal) || closingTotal <= 0) throw new Error('closingTotal is required');
    var quarterTotals = [input.q1Total, input.q2Total, input.q3Total].map(function (x) { return num(x, NaN); });
    var completed = 0;
    while (completed < 3 && Number.isFinite(quarterTotals[completed])) completed++;
    if (completed < 1) throw new Error('at least q1Total is required');
    var banked = quarterTotals.slice(0, completed).reduce(function (s, x) { return s + x; }, 0);
    var pace = quarterTotals.map(function (x) { return Number.isFinite(x) ? x - closingTotal / 4 : NaN; });
    var pace1H = completed >= 2 ? pace[0] + pace[1] : NaN;
    var absSpread = Number.isFinite(num(input.spreadHome, NaN)) ? Math.abs(num(input.spreadHome, NaN)) : NaN;
    var absMargin = Math.abs(num(input.margin, NaN));
    var stage = completed === 1 ? 'afterQ1' : completed === 2 ? 'halftime' : 'afterQ3';
    var baseRemaining = 0;
    for (var q = completed; q < 4; q++) baseRemaining += closingTotal / 4 + QUARTER_OFFSET[q];
    var adjustments = [];
    function add(label, value) {
      if (Number.isFinite(value) && Math.abs(value) > 0.005) adjustments.push({ label: label, value: value });
    }
    var featureAdj = 0;
    if (stage === 'afterQ1') {
      add('pace_q1 carry 0.049x', 0.049 * pace[0]);
      if (Number.isFinite(absSpread)) add('abs spread', 0.201 * (absSpread - 6));
      add('closing total', -0.033 * (closingTotal - 224));
      if (Number.isFinite(absMargin)) add('abs margin after Q1', 0.065 * (absMargin - 7));
    } else if (stage === 'halftime') {
      add('pace_1h carry 0.001x', 0.001 * pace1H);
      add('halftime margin bucket', marginAdjHalftime(absMargin));
      if (Number.isFinite(absSpread)) add('abs spread', 0.140 * (absSpread - 6));
      add('closing total', -0.0265 * (closingTotal - 224));
    } else {
      add('pace_q3 carry 0.073x', 0.073 * pace[2]);
      add('margin entering Q4 bucket', marginAdjQ4(absMargin));
      add('closing total', -0.0505 * (closingTotal - 224));
    }
    featureAdj = adjustments.reduce(function (s, a) { return s + a.value; }, 0);
    // Shrink provisional feature adjustments; reset is the main model.
    var shrunkAdj = clamp(featureAdj * 0.5, -3, 3);
    var expectedRemaining = baseRemaining + shrunkAdj;
    var fairTotal = banked + expectedRemaining;
    var liveTotal = num(input.liveTotal, NaN);
    var residualSd = RESIDUAL_SD[stage];
    var result = {
      stage: stage,
      closingTotal: closingTotal,
      banked: banked,
      paceQ1: pace[0], paceQ2: pace[1], paceQ3: pace[2], pace1H: pace1H,
      baseRemaining: baseRemaining,
      featureAdjustmentRaw: featureAdj,
      featureAdjustment: shrunkAdj,
      adjustments: adjustments,
      expectedRemaining: expectedRemaining,
      fairTotal: fairTotal,
      residualSd: residualSd,
    };
    if (Number.isFinite(liveTotal)) {
      result.liveTotal = liveTotal;
      result.marketImpliedRemaining = liveTotal - banked;
      result.edgePoints = fairTotal - liveTotal;
      result.overProb = normalCdf((fairTotal - liveTotal) / residualSd);
      result.underProb = 1 - result.overProb;
      result.verdict = result.edgePoints >= 2 ? 'OVER LEAN' : result.edgePoints <= -2 ? 'UNDER LEAN' : 'PASS / NO EDGE';
    }
    return result;
  }
  var api = { fairLiveTotal: fairLiveTotal, QUARTER_OFFSET: QUARTER_OFFSET.slice(), RESIDUAL_SD: RESIDUAL_SD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.QuarterPace = api;
})(typeof window !== 'undefined' ? window : globalThis);
