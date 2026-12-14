'use strict';

// Tiny pure-function tests. No files and no network.
// Run: node test/v6.1-features.test.js
const assert = require('assert');
const NFL = require('../model/features/nfl.js');
const M = require('../model/backtesting/v6.1-market-plus.js');

function near(actual, expected, tolerance = 1e-9, message = '') {
  assert.ok(Math.abs(actual - expected) <= tolerance, (message ? message + ': ' : '') + actual + ' vs ' + expected);
}

function game(id, season, kickoff, home, away, margin = 3, opts = {}) {
  const homeScore = 24 + Math.max(0, margin), awayScore = homeScore - margin;
  return {
    game_id: 'nfl:' + id, sport: 'nfl', season, week: opts.week || 1,
    season_type: opts.post ? 'postseason' : 'regular', kickoff_utc: kickoff,
    home_team: home, away_team: away, home_id: home, away_id: away,
    home_level: 'nfl', away_level: 'nfl', neutral: false,
    spread_home: opts.spread == null ? -3 : opts.spread,
    total_line: opts.total == null ? 44 : opts.total,
    ml_home: opts.mlHome == null ? -145 : opts.mlHome,
    ml_away: opts.mlAway == null ? 125 : opts.mlAway,
    completed: true, home_score: homeScore, away_score: awayScore,
    margin_home: margin, total_points: homeScore + awayScore
  };
}

// Exponential decay and season carry-over, calculated directly from the brief.
const alpha = 1 - Math.pow(0.5, 1 / 6);
const expectedDecay = ((0 * (1 - alpha) + 3 * alpha) * (1 - alpha) + 6 * alpha) * (1 - alpha) + 9 * alpha;
near(NFL.decayedAverage([3, 6, 9], 6, 0), expectedDecay);
near(NFL.seasonCarry(9, 3, 1 / 3), 7);

// Garbage-time boundaries are inclusive.
assert.strictEqual(NFL.keepGarbageTime(0.049), false);
assert.strictEqual(NFL.keepGarbageTime(0.05), true);
assert.strictEqual(NFL.keepGarbageTime(0.95), true);
assert.strictEqual(NFL.keepGarbageTime(0.951), false);

// Same-kickoff games read one frozen state.
const simultaneousGames = [
  game('same1', 2020, '2020-09-01T17:00Z', 'A', 'B'),
  game('same2', 2020, '2020-09-01T17:00Z', 'A', 'C')
];
const simultaneousObs = new Map([
  ['nfl:same1', { home: { off_epa: 10 }, away: { off_epa: -2 } }],
  ['nfl:same2', { home: { off_epa: -10 }, away: { off_epa: 2 } }]
]);
const samePrior = NFL.priorByKickoff(simultaneousGames, simultaneousObs, ['off_epa']);
near(samePrior.get('nfl:same1').home_off_epa, samePrior.get('nfl:same2').home_off_epa);
assert.strictEqual(samePrior.get('nfl:same1').home_history_games, 0);
assert.strictEqual(samePrior.get('nfl:same2').home_history_games, 0);

function baseSources(games) {
  const observations = new Map(), context = new Map(), eloByGame = new Map();
  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    observations.set(g.game_id, {
      home: { off_epa: i + 1, def_epa: -i / 10, success: 0.4, pass_epa: 0.1, rush_epa: 0.05 },
      away: { off_epa: -i / 5, def_epa: i / 20, success: 0.35, pass_epa: -0.1, rush_epa: 0.02 }
    });
    context.set(g.game_id, {
      home_rest: 7, away_rest: 7, home_qb_id: 'QH' + i, away_qb_id: 'QA' + i,
      div_game: i % 2, roof: 'outdoors', temp: 60, wind: 5
    });
    eloByGame.set(g.game_id, { elo_home_pre: 1500 + i, elo_away_pre: 1500 - i });
  }
  return { observations, context, eloByGame, reports: new Map(), snapsByGame: new Map(), qbGames: new Map() };
}

// A first game of a new season compares its starter with last season's final starter.
const qbGames = [
  game('qb1', 2020, '2020-12-20T17:00Z', 'A', 'B', 3, { week: 15 }),
  game('qb2', 2021, '2021-09-10T17:00Z', 'A', 'C', 3, { week: 1 })
];
const qbSources = baseSources(qbGames);
qbSources.context.get('nfl:qb1').home_qb_id = 'QB-OLD';
qbSources.context.get('nfl:qb2').home_qb_id = 'QB-NEW';
const qbFeatures = NFL.buildFeatures(qbGames, qbSources);
assert.strictEqual(qbFeatures[0].qb_home_change, 0);
assert.strictEqual(qbFeatures[1].qb_home_change, 1);

// Injury weight uses only earlier snap games. Current-game snaps do not enter.
const injuryGames = [
  game('inj1', 2020, '2020-09-01T17:00Z', 'A', 'B', 3, { week: 1 }),
  game('inj2', 2020, '2020-09-08T17:00Z', 'A', 'B', 3, { week: 2 })
];
const injurySources = baseSources(injuryGames);
const report = { team: 'A', full_name: 'John Doe', position: 'WR', report_status: 'Out' };
injurySources.reports.set('2020|REG|1|A', [report]);
injurySources.reports.set('2020|REG|2|A', [report]);
injurySources.snapsByGame.set('inj1', [{ team: 'A', player: 'John Doe', position: 'WR', share: 0.9 }]);
const injuryFeatures = NFL.buildFeatures(injuryGames, injurySources);
near(injuryFeatures[0].inj_skill_diff, 0);
near(injuryFeatures[1].inj_skill_diff, 0.9);
const directHistory = new Map([['A|johndoe|WR', [0.9]]]);
near(NFL.injuryWeights([report], directHistory).weights.skill, 0.9);

// Features never read the market. Moving every line leaves the feature rows identical.
const lineGames = [
  game('line1', 2020, '2020-09-01T17:00Z', 'A', 'B', 7),
  game('line2', 2020, '2020-09-08T17:00Z', 'C', 'D', -4)
];
const lineSources = baseSources(lineGames);
const beforeLines = NFL.buildFeatures(lineGames, lineSources);
const movedGames = lineGames.map(g => Object.assign({}, g, { spread_home: g.spread_home + 1, total_line: g.total_line + 1, ml_home: 400, ml_away: -500 }));
const afterLines = NFL.buildFeatures(movedGames, lineSources);
assert.deepStrictEqual(afterLines, beforeLines);
near(M.targetSpread(movedGames[0]) - M.targetSpread(lineGames[0]), 1);

// Huge ridge penalty sends corrections to approximately zero: the market baseline remains.
const ridgeRows = [-3, -2, -1, 1, 2, 3].map(x => ({ features: { x }, y: 2 * x }));
const huge = M.fitRidge(ridgeRows, ['x'], row => row.y, 1e15);
assert.ok(Math.abs(M.predictRidge(huge, { x: 4 })) < 1e-10);

function modelTable() {
  const games = [];
  let id = 0;
  for (let season = 2011; season <= 2018; season++) for (let i = 0; i < 12; i++) {
    const day = String(i + 1).padStart(2, '0');
    games.push(game(++id, season, season + '-09-' + day + 'T17:00Z', 'H' + (i % 6), 'A' + ((i + 2) % 6), ((i * 7 + season) % 25) - 12, {
      week: i + 1, spread: (i % 9) - 4, total: 39 + (i % 10), mlHome: i % 2 ? -140 : 125, mlAway: i % 2 ? 120 : -145
    }));
  }
  return games;
}

const modelGames = modelTable();
const modelSources = baseSources(modelGames);
const modelFeatureRows = NFL.buildFeatures(modelGames, modelSources);
const modelRows = M.joinFeatures(modelGames, modelFeatureRows, 'nfl');
const tinyConfig = { trainStart: 2011, tuneStart: 2012, tuneEnd: 2013, testStart: 2014 };
const original = M.walkForward(modelRows, 'nfl', ['eff_off_epa_diff', 'strength_elo_diff'], { config: tinyConfig, endSeason: 2018, lambda: 1, group: 'all' });
assert.ok(original.predictions.length > 0 && original.fits[2014]);

// Change every later result and later observation. Nothing at or before T moves.
const cutoff = '2016-09-06T17:00Z';
const changedGames = modelGames.map(g => g.kickoff_utc >= cutoff ? Object.assign({}, g, {
  home_score: g.away_score + 35, away_score: g.home_score,
  margin_home: g.away_score + 35 - g.home_score,
  total_points: g.away_score + 35 + g.home_score
}) : Object.assign({}, g));
const changedSources = baseSources(changedGames);
for (const g of changedGames) if (g.kickoff_utc >= cutoff) changedSources.observations.set(g.game_id, {
  home: { off_epa: 99, def_epa: 99, success: 1, pass_epa: 99, rush_epa: 99 },
  away: { off_epa: -99, def_epa: -99, success: 0, pass_epa: -99, rush_epa: -99 }
});
for (const g of changedGames) if (g.kickoff_utc > cutoff) {
  changedSources.reports.set([g.season, 'REG', g.week, g.home_team].join('|'), [
    { team: g.home_team, full_name: 'Later Player', position: 'WR', report_status: 'Out' }
  ]);
}
const changedFeatureRows = NFL.buildFeatures(changedGames, changedSources);
assert.deepStrictEqual(
  changedFeatureRows.filter(r => r.kickoff_utc <= cutoff),
  modelFeatureRows.filter(r => r.kickoff_utc <= cutoff)
);
const changedRows = M.joinFeatures(changedGames, changedFeatureRows, 'nfl');
const changed = M.walkForward(changedRows, 'nfl', ['eff_off_epa_diff', 'strength_elo_diff'], { config: tinyConfig, endSeason: 2018, lambda: 1, group: 'all' });
const early = run => run.predictions.filter(r => r.kickoff_utc <= cutoff).map(r => [r.game_id, r.correction, r.total_correction, r.p]);
assert.deepStrictEqual(early(changed), early(original));
const earlyBets = run => run.predictions.filter(r => r.kickoff_utc <= cutoff).map(M.edgeFirstBet).filter(Boolean).map(b => [b.game_id, b.side, b.model_p, b.price, b.edge]);
assert.deepStrictEqual(earlyBets(changed), earlyBets(original));

// A season's fit is byte-for-byte the same when later seasons are removed.
const through2016Rows = modelRows.filter(r => r.season <= 2016);
const through2016 = M.walkForward(through2016Rows, 'nfl', ['eff_off_epa_diff', 'strength_elo_diff'], { config: tinyConfig, endSeason: 2016, lambda: 1, group: 'all' });
for (const season of [2014, 2015, 2016]) assert.deepStrictEqual(through2016.fits[season], original.fits[season]);

console.log('v6.1-features: all checks passed');
