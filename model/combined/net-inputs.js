// Inputs of the Combined Net (model/combined/combined-net.js), shared with tools/combined-net-picks.js.
'use strict';
const L = require('./lib.js'), { ok } = L;
const FACTORS = L.FEATS9.filter(k => k !== 'missing_sum');
const TIERS = ['top', 'middle', 'bottom'].flatMap(a => ['top', 'middle', 'bottom'].map(b => a + '_' + b));
const NAMES = [...FACTORS, 'alt_b2b', 'playoffs', 'rest_home', 'rest_away', 'winpct_diff', 'rank_diff', ...TIERS.map(t => 'tier_' + t), 'no_tier_yet',
  'streak_home', 'streak_away', 'win_streak8', 'lose_streak8', 'spread_home', 'abs_spread', 'total_line'];
function inputs(r) { // r: a loadGames row, or the same shape for an upcoming game
  const c = (r.tierH || '') + '_' + (r.tierA || ''), clip = v => Math.max(-10, Math.min(10, v || 0));
  return [...FACTORS.map(k => r.x[k] || 0), r.x.alt_b2b || 0, r.post || 0, Math.min(r.restH, 3), Math.min(r.restA, 3),
    ok(r.wpH) && ok(r.wpA) ? r.wpH - r.wpA : 0, ok(r.rankH) && ok(r.rankA) ? r.rankH - r.rankA : 0, ...TIERS.map(t => +(c === t)), r.tierH && r.tierA ? 0 : 1,
    clip(r.streakH), clip(r.streakA), +(r.streakH >= 8 || r.streakA >= 8), +(r.streakH <= -8 || r.streakA <= -8), r.spread || 0, Math.abs(r.spread || 0), r.close];
}
module.exports = { FACTORS, TIERS, NAMES, inputs };
