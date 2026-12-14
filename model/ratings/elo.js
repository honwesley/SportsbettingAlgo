'use strict';

// Pure, prior-only Elo ratings. rateGames never performs file I/O. Games at the
// same kickoff are rated from one frozen snapshot, then their updates are
// applied together, so simultaneous results cannot leak into one another.

const DEFAULT_MEANS = { nfl: 1500, fbs: 1500, fcs: 1200, other: 1000 };

function number(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (v == null || v === '') return NaN;
  const x = Number(v);
  return Number.isFinite(x) ? x : NaN;
}

function levelOf(value) {
  const x = String(value || '').toLowerCase();
  if (x === 'nfl') return 'nfl';
  if (x === 'fbs') return 'fbs';
  if (x === 'fcs') return 'fcs';
  return 'other';
}

function teamKey(game, side) {
  const id = game[side + '_id'];
  const name = game[side + '_team'];
  return String(game.sport || '') + ':' + String(id || name || side);
}

function meanFor(level, means) {
  const table = Object.assign({}, DEFAULT_MEANS, means || {});
  return Number.isFinite(table[level]) ? table[level] : table.other;
}

function expectedHome(homeRating, awayRating, hfa, neutral) {
  const adjusted = homeRating - awayRating + (neutral ? 0 : hfa);
  return 1 / (1 + Math.pow(10, -adjusted / 400));
}

function movMultiplier(margin, winnerEloDiff) {
  return Math.log(Math.abs(margin) + 1) * 2.2 /
    (0.001 * Math.abs(winnerEloDiff) + 2.2);
}

function regressRating(rating, mean, regress) {
  return mean + (1 - regress) * (rating - mean);
}

function snapshotTable(ratings, season) {
  return [...ratings.entries()].map(([key, r]) => ({
    season, key, team: r.team, level: r.level, rating: r.rating, games: r.games
  })).sort((a, b) => b.rating - a.rating || a.team.localeCompare(b.team));
}

function rateGames(games, params = {}) {
  const K = Number.isFinite(params.K) ? params.K : 20;
  const HFA = Number.isFinite(params.HFA) ? params.HFA : 48;
  const regress = Number.isFinite(params.regress) ? params.regress : 1 / 3;
  const means = Object.assign({}, DEFAULT_MEANS, params.means || {});
  const sorted = [...games].sort((a, b) =>
    String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) ||
    String(a.game_id).localeCompare(String(b.game_id)));
  const seasonLevels = new Map();
  for (const game of sorted) {
    const season = number(game.season);
    if (!seasonLevels.has(season)) seasonLevels.set(season, new Map());
    for (const side of ['home', 'away']) {
      seasonLevels.get(season).set(teamKey(game, side), levelOf(game[side + '_level']));
    }
  }
  const ratings = new Map();
  const rated = [];
  const seasonTables = [];
  let activeSeason = null;

  function ensure(game, side) {
    const key = teamKey(game, side);
    const level = levelOf(game[side + '_level']);
    if (!ratings.has(key)) ratings.set(key, {
      team: String(game[side + '_team'] || key), level,
      rating: meanFor(level, means), games: 0
    });
    const entry = ratings.get(key);
    entry.team = String(game[side + '_team'] || entry.team);
    entry.level = level;
    return { key, entry };
  }

  function changeSeason(nextSeason) {
    if (activeSeason == null) {
      activeSeason = nextSeason;
      return;
    }
    if (nextSeason === activeSeason) return;
    seasonTables.push(...snapshotTable(ratings, activeSeason));
    const nextLevels = seasonLevels.get(nextSeason) || new Map();
    for (const [key, r] of ratings) {
      if (nextLevels.has(key)) r.level = nextLevels.get(key);
      r.rating = regressRating(r.rating, meanFor(r.level, means), regress);
    }
    activeSeason = nextSeason;
  }

  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const group = sorted.slice(i, j);
    const season = number(group[0].season);
    changeSeason(season);

    const prepared = group.map(game => {
      const home = ensure(game, 'home');
      const away = ensure(game, 'away');
      const rh = home.entry.rating;
      const ra = away.entry.rating;
      const p = expectedHome(rh, ra, HFA, !!game.neutral);
      const row = Object.assign({}, game, {
        elo_home_pre: rh,
        elo_away_pre: ra,
        elo_p_home_pre: p
      });
      rated.push(row);
      return { game, row, home, away, rh, ra, p };
    });

    const deltas = new Map();
    for (const item of prepared) {
      const margin = number(item.game.margin_home);
      if (item.game.completed !== true || !Number.isFinite(margin)) continue;
      const result = margin > 0 ? 1 : margin < 0 ? 0 : 0.5;
      const homeAdvantage = item.game.neutral ? 0 : HFA;
      const winnerDiff = margin > 0
        ? item.rh - item.ra + homeAdvantage
        : margin < 0 ? item.ra - item.rh - homeAdvantage : 0;
      const mult = movMultiplier(margin, winnerDiff);
      const update = K * mult * (result - item.p);
      deltas.set(item.home.key, (deltas.get(item.home.key) || 0) + update);
      deltas.set(item.away.key, (deltas.get(item.away.key) || 0) - update);
      item.home.entry.games++;
      item.away.entry.games++;
    }
    for (const [key, delta] of deltas) ratings.get(key).rating += delta;
    i = j;
  }

  if (activeSeason != null) seasonTables.push(...snapshotTable(ratings, activeSeason));
  return {
    games: rated,
    finalTable: snapshotTable(ratings, activeSeason),
    seasonTables,
    params: { K, HFA, regress, means }
  };
}

module.exports = {
  DEFAULT_MEANS, number, levelOf, teamKey, meanFor, expectedHome,
  movMultiplier, regressRating, rateGames
};
