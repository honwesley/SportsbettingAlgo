#!/usr/bin/env node
// Build prior-only college-football features. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/features/cfb.js
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const C = require('../build/common.js');
const Elo = require('../ratings/elo.js');
const V6 = require('../backtesting/v6-elo-model.js');
const Shared = require('./nfl.js');

const METRICS = ['off_ppa', 'def_ppa', 'success', 'explosiveness', 'pass_ppa', 'rush_ppa', 'stuff_rate', 'line_yards'];
const GROUPS = {
  efficiency: ['eff_off_ppa_diff', 'eff_def_ppa_diff', 'eff_success_diff', 'eff_explosiveness_diff', 'eff_pass_ppa_diff', 'eff_rush_ppa_diff', 'eff_stuff_rate_diff', 'eff_line_yards_diff', 'no_history_home', 'no_history_away'],
  strength: ['strength_elo_diff', 'strength_cfbd_elo_diff'],
  rest: ['rest_diff', 'rest_home_short', 'rest_away_short', 'rest_home_bye', 'rest_away_bye'],
  talent: ['talent_composite_diff', 'recruiting_points_diff', 'fbs_vs_lower'],
  context: ['ctx_conference', 'ctx_neutral', 'ctx_postseason', 'ctx_week']
};
const FEATURE_COLUMNS = [...new Set(Object.values(GROUPS).flat())];
const OUTPUT_COLUMNS = ['game_id', 'season', 'kickoff_utc', ...FEATURE_COLUMNS,
  'available_efficiency', 'available_strength', 'available_rest', 'available_talent', 'available_context'];

function readJson(file) {
  if (!fs.existsSync(file)) return [];
  const buffer = fs.readFileSync(file);
  return JSON.parse((file.endsWith('.gz') ? zlib.gunzipSync(buffer) : buffer).toString());
}

function get(object, pathText) {
  let value = object;
  for (const key of pathText.split('.')) value = value == null ? undefined : value[key];
  return Shared.num(value);
}

function firstFinite(...values) {
  for (const value of values) if (Number.isFinite(value)) return value;
  return NaN;
}

function combineTeamRows(advancedRows, ppaRows) {
  const out = new Map();
  const keyOf = row => String(row.gameId) + '|' + row.team;
  for (const row of advancedRows) {
    const offense = row.offense || {}, defense = row.defense || {};
    out.set(keyOf(row), {
      off_ppa: firstFinite(get(offense, 'ppa'), get(offense, 'totalPPA')),
      def_ppa: get(defense, 'ppa'),
      success: get(offense, 'successRate'), explosiveness: get(offense, 'explosiveness'),
      pass_ppa: firstFinite(get(offense, 'passingPlays.ppa'), get(offense, 'passingPlays.totalPPA')),
      rush_ppa: firstFinite(get(offense, 'rushingPlays.ppa'), get(offense, 'rushingPlays.totalPPA')),
      stuff_rate: get(offense, 'stuffRate'), line_yards: get(offense, 'lineYards')
    });
  }
  for (const row of ppaRows) {
    const key = keyOf(row), current = out.get(key) || {};
    const offense = row.offense || {}, defense = row.defense || {};
    current.off_ppa = firstFinite(get(offense, 'overall'), current.off_ppa);
    current.def_ppa = firstFinite(get(defense, 'overall'), current.def_ppa);
    current.pass_ppa = firstFinite(get(offense, 'passing'), current.pass_ppa);
    current.rush_ppa = firstFinite(get(offense, 'rushing'), current.rush_ppa);
    out.set(key, current);
  }
  return out;
}

function observationsForGames(games, teamRows) {
  const out = new Map();
  for (const game of games) {
    if (game.completed !== true) continue;
    const id = String(game.game_id).replace(/^cfb:/, '');
    const home = teamRows.get(id + '|' + game.home_team);
    const away = teamRows.get(id + '|' + game.away_team);
    if (home || away) out.set(game.game_id, { home, away });
  }
  return out;
}

function seasonValueMap(rows, valueName) {
  const out = new Map();
  for (const row of rows) {
    const season = Shared.finite(row.year != null ? row.year : row.season);
    const team = row.team || row.school;
    const value = Shared.num(row[valueName]);
    if (team && Number.isFinite(value)) out.set(season + '|' + team, value);
  }
  return out;
}

function rawPregameEloMap(rows) {
  const out = new Map();
  for (const row of rows) out.set('cfb:' + row.id, {
    home: Shared.finite(row.homePregameElo, 1500),
    away: Shared.finite(row.awayPregameElo, 1500)
  });
  return out;
}

function buildFeatures(games, sources, opts = {}) {
  const observations = sources.observations || new Map();
  const prior = Shared.priorByKickoff(games, observations, METRICS, opts);
  const eloByGame = sources.eloByGame || new Map();
  const cfbdElo = sources.cfbdElo || new Map();
  const talent = sources.talent || new Map(), recruiting = sources.recruiting || new Map();
  const sorted = [...games].sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  const lastKick = new Map(), output = [];
  const teamKey = (game, side) => String(game[side + '_id'] || game[side + '_team']);

  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const batch = sorted.slice(i, j);
    for (const game of batch) {
      const base = prior.get(game.game_id) || {}, elo = eloByGame.get(game.game_id) || {}, rawElo = cfbdElo.get(game.game_id) || {};
      const hk = teamKey(game, 'home'), ak = teamKey(game, 'away');
      const homeRest = lastKick.has(hk) ? (Date.parse(game.kickoff_utc) - lastKick.get(hk)) / 864e5 : 7;
      const awayRest = lastKick.has(ak) ? (Date.parse(game.kickoff_utc) - lastKick.get(ak)) / 864e5 : 7;
      const ht = talent.get(game.season + '|' + game.home_team), at = talent.get(game.season + '|' + game.away_team);
      const hr = recruiting.get(game.season + '|' + game.home_team), ar = recruiting.get(game.season + '|' + game.away_team);
      const hFbs = game.home_level === 'fbs', aFbs = game.away_level === 'fbs';
      const row = {
        game_id: game.game_id, season: Shared.finite(game.season), kickoff_utc: game.kickoff_utc,
        eff_off_ppa_diff: Shared.finite(base.home_off_ppa) - Shared.finite(base.away_off_ppa),
        eff_def_ppa_diff: Shared.finite(base.home_def_ppa) - Shared.finite(base.away_def_ppa),
        eff_success_diff: Shared.finite(base.home_success) - Shared.finite(base.away_success),
        eff_explosiveness_diff: Shared.finite(base.home_explosiveness) - Shared.finite(base.away_explosiveness),
        eff_pass_ppa_diff: Shared.finite(base.home_pass_ppa) - Shared.finite(base.away_pass_ppa),
        eff_rush_ppa_diff: Shared.finite(base.home_rush_ppa) - Shared.finite(base.away_rush_ppa),
        eff_stuff_rate_diff: Shared.finite(base.home_stuff_rate) - Shared.finite(base.away_stuff_rate),
        eff_line_yards_diff: Shared.finite(base.home_line_yards) - Shared.finite(base.away_line_yards),
        no_history_home: Shared.finite(base.home_history_games) === 0 ? 1 : 0,
        no_history_away: Shared.finite(base.away_history_games) === 0 ? 1 : 0,
        strength_elo_diff: Shared.finite(elo.elo_home_pre, 1500) - Shared.finite(elo.elo_away_pre, 1500),
        strength_cfbd_elo_diff: Shared.finite(rawElo.home, 1500) - Shared.finite(rawElo.away, 1500),
        rest_diff: homeRest - awayRest,
        rest_home_short: homeRest <= 5 ? 1 : 0, rest_away_short: awayRest <= 5 ? 1 : 0,
        rest_home_bye: homeRest >= 13 ? 1 : 0, rest_away_bye: awayRest >= 13 ? 1 : 0,
        talent_composite_diff: Shared.finite(ht) - Shared.finite(at),
        recruiting_points_diff: Shared.finite(hr) - Shared.finite(ar),
        fbs_vs_lower: hFbs && !aFbs ? 1 : aFbs && !hFbs ? -1 : 0,
        ctx_conference: game.home_group && game.home_group === game.away_group ? 1 : 0,
        ctx_neutral: game.neutral ? 1 : 0, ctx_postseason: game.season_type === 'postseason' ? 1 : 0,
        ctx_week: Shared.finite(game.week),
        available_efficiency: Shared.finite(base.home_history_games) > 0 && Shared.finite(base.away_history_games) > 0 ? 1 : 0,
        available_strength: eloByGame.has(game.game_id) || cfbdElo.has(game.game_id) ? 1 : 0,
        available_rest: lastKick.has(hk) && lastKick.has(ak) ? 1 : 0,
        available_talent: Number.isFinite(ht) || Number.isFinite(at) || Number.isFinite(hr) || Number.isFinite(ar) ? 1 : 0,
        available_context: 1
      };
      for (const column of OUTPUT_COLUMNS) if (!['game_id', 'kickoff_utc'].includes(column)) row[column] = Shared.finite(row[column]);
      output.push(row);
    }
    for (const game of batch) {
      lastKick.set(teamKey(game, 'home'), Date.parse(game.kickoff_utc));
      lastKick.set(teamKey(game, 'away'), Date.parse(game.kickoff_utc));
    }
    i = j;
  }
  return output;
}

function loadRaw(games, dir = C.DATA) {
  const base = path.join(dir, 'raw', 'cfbd', 'cfb');
  const seasons = [...new Set(games.map(g => g.season))].sort();
  const advanced = [], ppa = [], rawGames = [], talentRows = [], recruitingRows = [];
  for (const season of seasons) {
    const folder = path.join(base, String(season));
    advanced.push(...readJson(path.join(folder, 'advanced.json.gz')));
    ppa.push(...readJson(path.join(folder, 'ppa.json.gz')));
    rawGames.push(...readJson(path.join(folder, 'games.json.gz')));
    talentRows.push(...readJson(path.join(folder, 'talent.json.gz')));
    recruitingRows.push(...readJson(path.join(folder, 'recruiting.json.gz')));
  }
  const completed = games.filter(g => g.completed);
  const tuned = V6.tuneElo('cfb', completed, V6.CONFIG.cfb);
  const rated = Elo.rateGames(games, { K: tuned.K, HFA: tuned.HFA, regress: tuned.regress, means: V6.CONFIG.cfb.means });
  return {
    observations: observationsForGames(games, combineTeamRows(advanced, ppa)),
    eloByGame: new Map(rated.games.map(g => [g.game_id, g])),
    cfbdElo: rawPregameEloMap(rawGames),
    talent: seasonValueMap(talentRows, 'talent'),
    recruiting: seasonValueMap(recruitingRows, 'points')
  };
}

function main() {
  const file = path.join(C.DATA, 'clean', 'cfb', 'games.csv');
  if (!fs.existsSync(file)) throw new Error('No data/clean/cfb/games.csv: run node model/build/cfb.js');
  const games = C.readGames(file).filter(g => g.season >= 2011);
  const rows = buildFeatures(games, loadRaw(games));
  const out = path.join(C.DATA, 'features', 'cfb.csv');
  Shared.writeFeatureCsv(out, rows, OUTPUT_COLUMNS);
  console.log('CFB features:', rows.length, 'games ->', out);
}

module.exports = {
  METRICS, GROUPS, FEATURE_COLUMNS, OUTPUT_COLUMNS, readJson, get, firstFinite,
  combineTeamRows, observationsForGames, seasonValueMap, rawPregameEloMap,
  buildFeatures, loadRaw
};

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
