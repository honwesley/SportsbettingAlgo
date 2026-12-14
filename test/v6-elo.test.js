'use strict';

// Tiny pure-function tests for v6. No files and no network.
// Run: node test/v6-elo.test.js
const assert = require('assert');
const Elo = require('../model/ratings/elo.js');
const V6 = require('../model/backtesting/v6-elo-model.js');

function near(actual, expected, tolerance = 1e-9, message = '') {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    (message ? message + ': ' : '') + actual + ' vs ' + expected);
}

function game(id, season, date, home, away, margin, opts = {}) {
  const homeScore = 28 + Math.max(0, margin);
  const awayScore = homeScore - margin;
  return {
    game_id: 'nfl:' + id, sport: 'nfl', season, week: opts.week || 1,
    season_type: 'regular', kickoff_utc: date,
    home_team: home, away_team: away, home_id: home, away_id: away,
    home_level: 'nfl', away_level: 'nfl', neutral: !!opts.neutral,
    spread_home: opts.spread == null ? -3 : opts.spread,
    total_line: opts.total == null ? 45 : opts.total,
    ml_home: opts.mlHome == null ? -150 : opts.mlHome,
    ml_away: opts.mlAway == null ? 130 : opts.mlAway,
    completed: true, home_score: homeScore, away_score: awayScore,
    margin_home: margin, total_points: homeScore + awayScore
  };
}

// Elo formula and a hand-computed first update.
near(Elo.expectedHome(1500, 1500, 0, false), 0.5);
near(Elo.expectedHome(1500, 1500, 48, true), 0.5);
const firstMargin = 10;
const firstMultiplier = Math.log(11) * 2.2 / 2.2;
const firstUpdate = 20 * firstMultiplier * 0.5;
const handGames = [
  game('h1', 2020, '2020-09-01T17:00Z', 'A', 'B', firstMargin),
  game('h2', 2020, '2020-09-08T17:00Z', 'A', 'B', 0),
  game('h3', 2020, '2020-09-15T17:00Z', 'B', 'A', -3)
];
const hand = Elo.rateGames(handGames, { K: 20, HFA: 0, regress: 1 / 3 });
near(hand.games[0].elo_p_home_pre, 0.5);
near(hand.games[1].elo_home_pre, 1500 + firstUpdate, 1e-9);
near(hand.games[1].elo_away_pre, 1500 - firstUpdate, 1e-9);
// The specified MOV multiplier is zero for margin zero, so a tie changes no rating.
near(hand.games[2].elo_home_pre, 1500 - firstUpdate, 1e-9);
near(hand.games[2].elo_away_pre, 1500 + firstUpdate, 1e-9);

// Simultaneous games use one frozen pregame snapshot.
const simultaneous = Elo.rateGames([
  game('s1', 2020, '2020-10-01T17:00Z', 'A', 'B', 30),
  game('s2', 2020, '2020-10-01T17:00Z', 'A', 'C', -30)
], { K: 20, HFA: 0, regress: 1 / 3 });
near(simultaneous.games[0].elo_home_pre, 1500);
near(simultaneous.games[1].elo_home_pre, 1500);

// Season regression example from the brief.
near(Elo.regressRating(1700, 1400, 1 / 3), 1600);

// Ridge OLS recovers a noiseless line when the test requests zero penalty.
const linear = [-3, -2, -1, 0, 1, 2, 3].map(x => ({ x: [1, x], y: 2 + 3 * x }));
const beta = V6.ridgeOls(linear, 0);
near(beta[0], 2, 1e-10);
near(beta[1], 3, 1e-10);
near(V6.phi(0), 0.5, 1e-7);
near(V6.phi(1.96), 0.975, 5e-4);

function table() {
  const rows = [];
  let id = 0;
  for (let season = 2009; season <= 2013; season++) {
    for (let i = 0; i < 24; i++) {
      const day = String(i + 1).padStart(2, '0');
      const home = 'T' + ((i + season) % 8);
      const away = 'T' + ((i + season + 3 + (i % 3)) % 8);
      const margin = ((i * 7 + season * 3) % 31) - 15 + (i % 2 ? 2 : -1);
      rows.push(game(++id, season, season + '-09-' + day + 'T17:00Z', home, away, margin, {
        week: i + 1,
        neutral: i % 9 === 0,
        spread: ((i * 3) % 15) - 7,
        total: 40 + (i % 12),
        mlHome: i % 2 ? -145 : 125,
        mlAway: i % 2 ? 125 : -145
      }));
    }
  }
  return rows;
}

const config = {
  testStart: 2011, trainStart: 2009,
  tuneStart: 2009, tuneEnd: 2010,
  grid: { K: [20], HFA: [0], regress: [1 / 3] },
  means: { nfl: 1500, fbs: 1500, fcs: 1200, other: 1000 }
};

function pipeline(rows, endSeason = 2013) {
  const rated = Elo.rateGames(rows, { K: 20, HFA: 0, regress: 1 / 3 });
  const features = V6.buildFeatureRows(rows, rated.games, 'nfl');
  const walked = V6.walkForwardPredictions(features, 'nfl', { config, endSeason });
  return { rated, features, walked };
}

const originalRows = table();
const original = pipeline(originalRows);
assert.ok(original.walked.fits[2011] && original.walked.fits[2012], 'walk-forward fits should exist');
assert.ok(original.walked.predictions.length > 0, 'walk-forward predictions should exist');
const cutoff = '2011-09-12T17:00Z';
const changedRows = originalRows.map(r => r.kickoff_utc >= cutoff
  ? Object.assign({}, r, {
      home_score: r.away_score + 40,
      away_score: r.home_score,
      margin_home: r.away_score + 40 - r.home_score,
      total_points: r.away_score + 40 + r.home_score
    })
  : Object.assign({}, r));
const changed = pipeline(changedRows);

// Changing results at T and later cannot change ratings or model outputs at or before T.
const earlyRated = x => x.rated.games.filter(r => r.kickoff_utc <= cutoff)
  .map(r => [r.game_id, r.elo_home_pre, r.elo_away_pre, r.elo_p_home_pre]);
assert.deepStrictEqual(earlyRated(changed), earlyRated(original));
const earlyPredictions = x => x.walked.predictions.filter(r => r.kickoff_utc <= cutoff)
  .map(r => [r.game_id, r.mu, r.sd, r.p]);
assert.deepStrictEqual(earlyPredictions(changed), earlyPredictions(original));
const earlyBets = x => x.walked.predictions.filter(r => r.kickoff_utc <= cutoff)
  .map(V6.edgeFirstBet).filter(Boolean)
  .map(b => [b.game_id, b.side, b.model_p, b.price, b.edge]);
assert.deepStrictEqual(earlyBets(changed), earlyBets(original));

// Market columns can alter prices and bets, but never Elo, mu, sd or model p.
const repricedRows = originalRows.map(r => Object.assign({}, r, {
  spread_home: -r.spread_home + 11,
  total_line: r.total_line + 17,
  ml_home: r.ml_home < 0 ? 350 : -500,
  ml_away: r.ml_away < 0 ? 400 : -600
}));
const repriced = pipeline(repricedRows);
assert.deepStrictEqual(
  repriced.rated.games.map(r => [r.game_id, r.elo_home_pre, r.elo_away_pre, r.elo_p_home_pre]),
  original.rated.games.map(r => [r.game_id, r.elo_home_pre, r.elo_away_pre, r.elo_p_home_pre])
);
assert.deepStrictEqual(
  repriced.walked.predictions.map(r => [r.game_id, r.mu, r.sd, r.raw_p, r.p]),
  original.walked.predictions.map(r => [r.game_id, r.mu, r.sd, r.raw_p, r.p])
);

// A season's fit is unchanged when later seasons are absent.
const through2012 = pipeline(originalRows.filter(r => r.season <= 2012), 2012);
for (const season of [2011, 2012]) {
  assert.deepStrictEqual(through2012.walked.fits[season], original.walked.fits[season]);
}

console.log('v6-elo: all checks passed');
