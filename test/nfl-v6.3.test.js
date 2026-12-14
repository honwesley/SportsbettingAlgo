#!/usr/bin/env node
// Tiny in-memory leakage and fixed-rule tests for NFL v6.3. Run: node test/nfl-v6.3.test.js
'use strict';
const assert = require('assert');
const V63 = require('../model/backtesting/nfl-v6.3.js');
const Extra = require('../model/features/nfl-extra.js');

const priorInfo = V63.loadPrior();
assert.strictEqual(priorInfo.sha256, 'c45dfbc360cdff5b66cbdb9e329d60b949a5f63e89791f9c98b0bcecdebe5367');

function game(id, season, week, kickoff, home, away, options = {}) {
  const margin = options.margin == null ? 3 : options.margin, total = options.total == null ? 44 : options.total;
  return { game_id: 'nfl:' + id, season, week, kickoff_utc: kickoff, home_team: home, away_team: away, home_id: home, away_id: away, season_type: 'regular', completed: options.completed !== false, margin_home: margin, total_points: total, total_line: 43, spread_home: -2.5 };
}
function sources(games) {
  const observations = new Map(), context = new Map();
  for (let i = 0; i < games.length; i++) { const g = games[i]; observations.set(g.game_id, { home: { off_epa: i / 10, def_epa: i / 20, pace: 60 + i, pass_rate: 0.5 }, away: { off_epa: -i / 10, def_epa: -i / 20, pace: 58 + i, pass_rate: 0.45 } }); context.set(g.game_id, { home_qb_id: i ? 'HN' : 'H0', away_qb_id: 'A0' }); }
  return { observations, context, reports: new Map(), snapsByGame: new Map(), qbGames: new Map() };
}

const games = [game('a', 2020, 1, '2020-09-01T17:00Z', 'H', 'A'), game('b', 2020, 2, '2020-09-08T17:00Z', 'H', 'A'), game('c', 2021, 1, '2021-09-01T17:00Z', 'H', 'A')];
const before = Extra.buildExtraFeatures(games, sources(games), { halfLife: 6 });
const changed = games.map((g, i) => i === 2 ? { ...g, margin_home: -40, total_points: 100 } : { ...g });
const after = Extra.buildExtraFeatures(changed, sources(changed), { halfLife: 6 });
assert.deepStrictEqual(after.slice(0, 2), before.slice(0, 2), 'later results moved earlier features');

const same = [game('s1', 2020, 1, '2020-09-01T17:00Z', 'H', 'A'), game('s2', 2020, 1, '2020-09-01T17:00Z', 'H', 'B')];
const sameRows = Extra.buildExtraFeatures(same, sources(same), { halfLife: 6 });
assert.strictEqual(sameRows[0].off_epa_sum, sameRows[1].off_epa_sum);

const nfl = { qb_home_change: 1, qb_away_change: 0, qb_epa_diff: 0.3, eff_off_epa_diff: 0.1, eff_def_epa_diff: -0.1, strength_elo_diff: 20, rest_diff: 10, rest_home_bye: 0, rest_away_bye: 0, rest_home_short: 1, rest_away_short: 0, ctx_wind15: 1, ctx_cold32: 1, ctx_dome: 0, ctx_division: 1, ctx_postseason: 0, ctx_neutral: 0, inj_ol_diff: 1, inj_skill_diff: 2, inj_front_diff: 3, inj_secondary_diff: 4 };
const extra = { qb_epa_sum: 0.4, qb_downgrade_sum: 0.2, qb_downgrade_diff: 0.2, qb_rookie_count: 1, prev_qb_epa_sum: 0.1, prev_qb_home_epa: 0.2, prev_qb_away_epa: -0.1, prev_qb_rookie_count: 0, off_epa_sum: 0.1, def_epa_sum: 0.2, pace_sum: 2, pass_rate_sum: 0.03, ou_resid_sum: 1, ats_resid_diff: -1, inj_ol_sum: 1, inj_skill_sum: 2, inj_def_sum: 3, early_season: 1 };
const joined = { game: games[1], game_id: games[1].game_id, season: 2020, week: 2, kickoff_utc: games[1].kickoff_utc, nfl, extra };
const means = { ctx_wind15: 0.2, ctx_cold32: 0.1, inj_ol_sum: 0.3, inj_skill_sum: 0.4, inj_def_sum: 0.5, inj_ol_diff: 0, inj_skill_diff: 0, inj_front_diff: 0, inj_secondary_diff: 0 };
const closeNamed = V63.namedFeatures(joined, 'total', 47, 'close', means, priorInfo.prior), openNamed = V63.namedFeatures(joined, 'total', 41, 'open', means, priorInfo.prior);
assert.strictEqual(openNamed.line_level, 41 - 44);
assert.strictEqual(openNamed.qb_change_count, 0);
assert.strictEqual(openNamed.qb_epa_sum, extra.prev_qb_epa_sum);
assert.strictEqual(openNamed.ctx_wind15, means.ctx_wind15);
assert.strictEqual(openNamed.inj_ol_sum, means.inj_ol_sum);
assert.strictEqual(closeNamed.qb_change_count, 1);
const moved = V63.namedFeatures(joined, 'total', 52, 'close', means, priorInfo.prior);
assert.deepStrictEqual(Object.keys(closeNamed).filter(name => closeNamed[name] !== moved[name]), ['line_level'], 'current line leaked outside line_level');

assert.ok(before.every(row => row.qb_downgrade_sum >= 0));
const noChange = Extra.buildExtraFeatures([game('one', 2020, 1, '2020-09-01T17:00Z', 'H', 'A'), game('two', 2020, 2, '2020-09-08T17:00Z', 'H', 'A')], { ...sources(games), context: new Map([['nfl:one', { home_qb_id: 'QH', away_qb_id: 'QA' }], ['nfl:two', { home_qb_id: 'QH', away_qb_id: 'QA' }]]) }, { halfLife: 6 });
assert.strictEqual(noChange[1].qb_downgrade_sum, 0);

const isolationRows = [{ game: { completed: true }, season: 2020, kickoff_utc: '2020-12-30T00:00Z' }, { game: { completed: true }, season: 2021, kickoff_utc: '2021-09-01T00:00Z' }];
assert.strictEqual(V63.walkForwardIsolation(isolationRows, 2021).isolated, true);

const adjusted = V63.holm([{ id: 'a', rawP: 0.01 }, { id: 'b', rawP: 0.03 }, { id: 'c', rawP: 0.04 }]);
assert.deepStrictEqual(adjusted.map(row => Number(row.holmP.toFixed(2))), [0.03, 0.06, 0.06]);
assert.deepStrictEqual(adjusted.map(row => row.pass), [true, false, false]);

assert.strictEqual(V63.chooseBet('total', priorInfo.prior.fixed_rules.bet_threshold_points.total - 0.01, priorInfo.prior), null);
const clipped = V63.chooseBet('total', 99, priorInfo.prior);
assert.strictEqual(clipped.correction, priorInfo.prior.fixed_rules.correction_clip);
assert.strictEqual(clipped.side, 'ov');
// Play-by-play uses today's codes for relocated teams (Claude review, Dec 14).
assert.strictEqual(Extra.pbpTeam('OAK'), 'LV'); assert.strictEqual(Extra.pbpTeam('SD'), 'LAC'); assert.strictEqual(Extra.pbpTeam('STL'), 'LA'); assert.strictEqual(Extra.pbpTeam('KC'), 'KC');
// An ablation that drops line_level must still build features.
assert.doesNotThrow(() => V63.namedFeatures(joined, 'total', 47, 'close', means, { total: priorInfo.prior.total.filter(item => item.name !== 'line_level') }));
console.log('nfl-v6.3 tests passed');
