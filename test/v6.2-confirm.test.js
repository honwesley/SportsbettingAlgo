#!/usr/bin/env node
'use strict';

const assert = require('assert');
const crypto = require('crypto');
const Confirm = require('../model/backtesting/v6.2-confirm.js');
const NFL = require('../model/features/nfl.js');

const expectedCanonical = '{"version":"v6.2-confirmation","model":{"source":"v6.1 all-features correction","ridge_lambda":1000,"correction_clip_points":7,"walk_forward":"fit season S on seasons before S only","residual_sd":"training seasons"},"markets":[{"id":"nfl-totals","sport":"nfl","market":"total"},{"id":"cfb-spreads","sport":"cfb","market":"spread","level":"fbs"}],"bet":{"one_per_game_market":true,"minimum_probability":0.5538,"price_american":-110},"primary":{"endpoint":"opening-line CLV points","interval":0.975,"bootstrap_resamples":2000,"seed":20261214},"secondary":["ROI at opening number","ROI at closing number","opening-line correction slope","share CLV above zero"],"information_at_open":{"neutralize_to_training_mean":["NFL injuries","NFL recorded wind","NFL recorded temperature"],"nfl_qb":"previous game starter"},"test_seasons":{"nfl":[2016,2023,2024,2025],"cfb":[2021,2022,2023,2024,2025],"fresh_holdout":2026},"verdict":{"confirmed":"lower 97.5% bound above 0","consistent_but_not_proven":"mean above 0 and interval includes 0","not_confirmed":"mean 0 or below"}}';
assert.strictEqual(Confirm.preregCanonical(), expectedCanonical, 'PREREG rules changed');
assert.strictEqual(Confirm.preregHash(), crypto.createHash('sha256').update(expectedCanonical).digest('hex'));
assert.match(Confirm.preregHash(), /^[a-f0-9]{64}$/);
assert(Object.isFrozen(Confirm.PREREG) && Object.isFrozen(Confirm.PREREG.model));

assert.strictEqual(Confirm.clvPoints('total', 'ov', 45, 47), 2);
assert.strictEqual(Confirm.clvPoints('total', 'un', 45, 43), 2);
assert.strictEqual(Confirm.clvPoints('spread', 'spH', -3, -5), 2);
assert.strictEqual(Confirm.clvPoints('spread', 'spA', -3, -1), 2);

const features = Object.fromEntries(NFL.FEATURE_COLUMNS.map(column => [column, 9]));
const means = Object.fromEntries([...NFL.GROUPS.injuries, 'ctx_wind15', 'ctx_cold32', 'qb_epa_diff'].map(column => [column, 2]));
const opened = Confirm.atOpenFeatures({ features }, means, 'nfl', { qb_epa_diff: 0.75, home_previous_starter: 'H1', away_previous_starter: 'A1' });
for (const column of NFL.GROUPS.injuries) assert.strictEqual(opened.features[column], 2);
assert.strictEqual(opened.features.ctx_wind15, 2);
assert.strictEqual(opened.features.ctx_cold32, 2);
assert.strictEqual(opened.features.qb_epa_diff, 0.75);
assert.strictEqual(opened.features.qb_home_change, 0);
assert.strictEqual(opened.features.qb_away_change, 0);

const games = [
  { game_id: 'nfl:g1', kickoff_utc: '2025-09-01T00:00:00Z', home_id: 'H', away_id: 'A', home_team: 'Home', away_team: 'Away', completed: true },
  { game_id: 'nfl:g2', kickoff_utc: '2025-09-08T00:00:00Z', home_id: 'H', away_id: 'A', home_team: 'Home', away_team: 'Away', completed: false }
];
const context = new Map([['nfl:g1', { home_qb_id: 'H1', away_qb_id: 'A1' }]]);
const qb = new Map([['g1|Home|H1', { epa: 20, dropbacks: 20 }], ['g1|Away|A1', { epa: 0, dropbacks: 20 }]]);
const previous = Confirm.previousQbFeatures(games, context, qb).get('nfl:g2');
assert.strictEqual(previous.home_previous_starter, 'H1');
assert.strictEqual(previous.away_previous_starter, 'A1');
assert(previous.qb_epa_diff > 0);

assert.strictEqual(Confirm.verdict({ mean: 1, lo: 0.01, hi: 2 }), 'confirmed');
assert.strictEqual(Confirm.verdict({ mean: 1, lo: -0.01, hi: 2 }), 'consistent but not proven');
assert.strictEqual(Confirm.verdict({ mean: 0, lo: -1, hi: 1 }), 'not confirmed');
assert.strictEqual(Confirm.verdict({ mean: -0.1, lo: -1, hi: 1 }), 'not confirmed');

// Decisions use only frozen prediction inputs. A later season or a result field cannot alter an earlier pick.
const earlier = { season: 2025, correction: 3, sd: 10, line: 44, result: 'loss' };
const later = { season: 2026, correction: -7, sd: 1, line: 60, result: 'win' };
const choices = rows => rows.map(row => ({ season: row.season, pick: Confirm.chooseFixedBet('total', row.correction, row.sd, row.line) }));
const first = choices([earlier, later]).find(row => row.season === 2025).pick;
later.correction = 7;
assert.deepStrictEqual(choices([earlier, later]).find(row => row.season === 2025).pick, first, 'later season changed an earlier bet');
earlier.result = 'win';
assert.deepStrictEqual(choices([earlier, later]).find(row => row.season === 2025).pick, first, 'game result fed the bet choice');

console.log('v6.2 confirmation tests passed');
