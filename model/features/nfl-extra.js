#!/usr/bin/env node
// Build prior-only NFL v6.3 features by streaming nflverse play-by-play.
// Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/features/nfl-extra.js                 # half-life 6; also writes nfl-extra.csv
//   node model/features/nfl-extra.js --half-life 4  # repeat for 4, 8 and 12 before the backtest
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const C = require('../build/common.js');
const NFL = require('./nfl.js');

// These feature definitions are fixed in the outline but absent from nfl-v6.3-prior.json.
const STREAK_GAMES = 8;
const ROOKIE_DROPBACKS = 100;
const NEUTRAL_WP_MIN = 0.20;
const NEUTRAL_WP_MAX = 0.80;
const NEUTRAL_LAST_QUARTER = 3;

const OUTPUT_COLUMNS = [
  'game_id', 'season', 'kickoff_utc',
  'qb_epa_sum', 'qb_downgrade_sum', 'qb_downgrade_diff', 'qb_rookie_count',
  'off_epa_sum', 'def_epa_sum', 'pace_sum', 'pass_rate_sum', 'ou_resid_sum', 'ats_resid_diff',
  'inj_ol_sum', 'inj_skill_sum', 'inj_def_sum', 'early_season',
  'prev_qb_home_id', 'prev_qb_away_id', 'qb_home_id', 'qb_away_id',
  'prev_qb_home_epa', 'prev_qb_away_epa', 'prev_qb_epa_sum', 'prev_qb_rookie_count',
  'available_qb', 'available_efficiency', 'available_pace', 'available_streaks', 'available_injuries'
];

function num(value) { return NFL.num(value); }
function finite(value, fallback = 0) { return NFL.finite(value, fallback); }
function mean(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0; }
// nflverse play-by-play uses today's team codes for every season (LV, LAC, LA), while games.csv, injuries and
// snap counts keep the code of that season (OAK, SD, STL). Without this map those teams never got play-by-play
// stats or QB EPA before their moves (Claude review, Dec 14). It also keeps one history per franchise.
const PBP_TEAM = Object.freeze({ OAK: 'LV', SD: 'LAC', STL: 'LA' });
function pbpTeam(code) { const text = String(code || ''); return PBP_TEAM[text] || text; }
function teamKey(game, side) { return pbpTeam(game[side + '_team'] || game[side + '_id']); }
function pushLast(map, key, value, limit = STREAK_GAMES) { if (!map.has(key)) map.set(key, []); const list = map.get(key); list.push(value); if (list.length > limit) list.shift(); }

function playAccumulator() { return { plays: 0, epa: 0, neutral: 0, neutralPasses: 0 }; }
function qbAccumulator() { return { epa: 0, dropbacks: 0 }; }

async function readPbpExtra(base, seasons) {
  const games = new Map(), qb = new Map();
  const wanted = ['game_id', 'posteam', 'defteam', 'qtr', 'pass', 'rush', 'qb_dropback', 'qb_kneel', 'epa', 'wp', 'passer_player_id', 'qb_epa'];
  for (const season of seasons) await NFL.eachCsv(path.join(base, String(season), 'pbp.csv.gz'), row => {
    if (!row.game_id || !row.posteam) return;
    if (!games.has(row.game_id)) games.set(row.game_id, new Map());
    const byTeam = games.get(row.game_id);
    const ensure = team => { if (!byTeam.has(team)) byTeam.set(team, { offense: playAccumulator(), defense: playAccumulator() }); return byTeam.get(team); };
    const epa = num(row.epa), wp = num(row.wp), qtr = num(row.qtr);
    if (NFL.keepGarbageTime(wp) && Number.isFinite(epa)) {
      const offense = ensure(row.posteam).offense; offense.plays++; offense.epa += epa;
      if (row.defteam) { const defense = ensure(row.defteam).defense; defense.plays++; defense.epa += epa; }
    }
    const isPass = row.qb_dropback === '1' || row.pass === '1', isRush = row.rush === '1' && row.qb_kneel !== '1';
    if (Number.isFinite(wp) && wp >= NEUTRAL_WP_MIN && wp <= NEUTRAL_WP_MAX && qtr >= 1 && qtr <= NEUTRAL_LAST_QUARTER && (isPass || isRush)) {
      const offense = ensure(row.posteam).offense; offense.neutral++; if (isPass) offense.neutralPasses++;
    }
    if (row.passer_player_id && isPass) {
      const value = Number.isFinite(num(row.qb_epa)) ? num(row.qb_epa) : epa;
      if (Number.isFinite(value)) { const key = row.game_id + '|' + row.posteam + '|' + row.passer_player_id, state = qb.get(key) || qbAccumulator(); state.epa += value; state.dropbacks++; qb.set(key, state); }
    }
  }, wanted);
  return { games, qb };
}

function observationsForGames(games, pbp) {
  const out = new Map();
  for (const game of games) {
    if (!game.completed) continue;
    const source = pbp.games.get(String(game.game_id).replace(/^nfl:/, ''));
    if (!source) continue;
    const row = {};
    for (const [side, team] of [['home', game.home_team], ['away', game.away_team]]) {
      const data = source.get(pbpTeam(team)); if (!data) continue;
      row[side] = {
        off_epa: data.offense.plays ? data.offense.epa / data.offense.plays : NaN,
        def_epa: data.defense.plays ? data.defense.epa / data.defense.plays : NaN,
        pace: data.offense.plays,
        pass_rate: data.offense.neutral ? data.offense.neutralPasses / data.offense.neutral : NaN
      };
    }
    out.set(game.game_id, row);
  }
  return out;
}

function buildExtraFeatures(games, sources, options = {}) {
  const halfLife = options.halfLife, alpha = NFL.decayAlpha(halfLife), metrics = ['off_epa', 'def_epa', 'pace', 'pass_rate'];
  const sorted = [...games].sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  const teams = new Map(), league = Object.fromEntries(metrics.map(name => [name, { value: 0, seen: 0 }]));
  const qbState = new Map(), lastStarter = new Map(), ou = new Map(), ats = new Map(), snapHistory = new Map(), output = [];
  let season = null;
  const ensureTeam = key => { if (!teams.has(key)) teams.set(key, { games: 0, values: {} }); return teams.get(key); };
  const leagueMean = name => league[name].seen ? league[name].value : 0;
  const qbValue = id => { const state = qbState.get(id); return state ? state.epa * state.dropbacks / (state.dropbacks + 20) : 0; };
  const qbDrops = id => { const state = qbState.get(id); return state ? state.dropbacks : 0; };
  const stateValue = (key, name) => { const state = ensureTeam(key); return Object.hasOwn(state.values, name) ? state.values[name] : leagueMean(name); };
  const regressSeason = next => {
    if (season == null) { season = next; return; }
    if (season === next) return;
    for (const state of teams.values()) for (const name of metrics) if (Object.hasOwn(state.values, name)) state.values[name] = NFL.seasonCarry(state.values[name], leagueMean(name));
    season = next;
  };

  for (let i = 0; i < sorted.length;) {
    let j = i + 1; while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const batch = sorted.slice(i, j); regressSeason(batch[0].season);
    for (const game of batch) {
      const raw = sources.context.get(game.game_id) || {}, homeKey = teamKey(game, 'home'), awayKey = teamKey(game, 'away');
      const homeQb = raw.home_qb_id || '', awayQb = raw.away_qb_id || '', previousHome = lastStarter.get(homeKey) || '', previousAway = lastStarter.get(awayKey) || '';
      const homeQbValue = qbValue(homeQb), awayQbValue = qbValue(awayQb), previousHomeValue = qbValue(previousHome), previousAwayValue = qbValue(previousAway);
      const homeDown = homeQb && previousHome && homeQb !== previousHome ? Math.max(0, previousHomeValue - homeQbValue) : 0;
      const awayDown = awayQb && previousAway && awayQb !== previousAway ? Math.max(0, previousAwayValue - awayQbValue) : 0;
      const type = game.season_type === 'regular' ? 'REG' : 'POST';
      const homeReports = sources.reports.get([game.season, type, game.week, game.home_team].join('|')) || [], awayReports = sources.reports.get([game.season, type, game.week, game.away_team].join('|')) || [];
      const hi = NFL.injuryWeights(homeReports, snapHistory), ai = NFL.injuryWeights(awayReports, snapHistory);
      const homeHistory = ensureTeam(homeKey).games, awayHistory = ensureTeam(awayKey).games;
      const row = {
        game_id: game.game_id, season: game.season, kickoff_utc: game.kickoff_utc,
        qb_epa_sum: homeQbValue + awayQbValue,
        qb_downgrade_sum: homeDown + awayDown, qb_downgrade_diff: homeDown - awayDown,
        qb_rookie_count: (homeQb && qbDrops(homeQb) < ROOKIE_DROPBACKS ? 1 : 0) + (awayQb && qbDrops(awayQb) < ROOKIE_DROPBACKS ? 1 : 0),
        off_epa_sum: stateValue(homeKey, 'off_epa') + stateValue(awayKey, 'off_epa'),
        def_epa_sum: stateValue(homeKey, 'def_epa') + stateValue(awayKey, 'def_epa'),
        pace_sum: stateValue(homeKey, 'pace') + stateValue(awayKey, 'pace') - 2 * leagueMean('pace'),
        pass_rate_sum: stateValue(homeKey, 'pass_rate') + stateValue(awayKey, 'pass_rate') - 2 * leagueMean('pass_rate'),
        ou_resid_sum: mean(ou.get(homeKey) || []) + mean(ou.get(awayKey) || []),
        ats_resid_diff: mean(ats.get(homeKey) || []) - mean(ats.get(awayKey) || []),
        inj_ol_sum: hi.weights.ol + ai.weights.ol,
        inj_skill_sum: hi.weights.skill + ai.weights.skill,
        inj_def_sum: hi.weights.front + hi.weights.secondary + ai.weights.front + ai.weights.secondary,
        early_season: game.week <= 3 ? 1 : 0,
        prev_qb_home_id: previousHome, prev_qb_away_id: previousAway, qb_home_id: homeQb, qb_away_id: awayQb,
        prev_qb_home_epa: previousHomeValue, prev_qb_away_epa: previousAwayValue,
        prev_qb_epa_sum: previousHomeValue + previousAwayValue,
        prev_qb_rookie_count: (previousHome && qbDrops(previousHome) < ROOKIE_DROPBACKS ? 1 : 0) + (previousAway && qbDrops(previousAway) < ROOKIE_DROPBACKS ? 1 : 0),
        available_qb: homeQb && awayQb && previousHome && previousAway ? 1 : 0,
        available_efficiency: homeHistory > 0 && awayHistory > 0 ? 1 : 0,
        available_pace: homeHistory > 0 && awayHistory > 0 ? 1 : 0,
        available_streaks: (ou.get(homeKey) || []).length && (ou.get(awayKey) || []).length ? 1 : 0,
        available_injuries: homeReports.length || awayReports.length ? 1 : 0
      };
      for (const column of OUTPUT_COLUMNS) if (!['game_id', 'kickoff_utc', 'prev_qb_home_id', 'prev_qb_away_id', 'qb_home_id', 'qb_away_id'].includes(column)) row[column] = finite(row[column]);
      output.push(row);
    }
    for (const game of batch) {
      if (!game.completed) continue;
      const raw = sources.context.get(game.game_id) || {}, observation = sources.observations.get(game.game_id) || {}, sourceId = String(game.game_id).replace(/^nfl:/, '');
      for (const side of ['home', 'away']) {
        const key = teamKey(game, side), state = ensureTeam(key), values = observation[side] || {};
        let used = false;
        for (const name of metrics) {
          const value = num(values[name]); if (!Number.isFinite(value)) continue;
          const old = Object.hasOwn(state.values, name) ? state.values[name] : leagueMean(name);
          state.values[name] = (1 - alpha) * old + alpha * value;
          const global = league[name]; global.value = global.seen ? (1 - alpha) * global.value + alpha * value : value; global.seen++; used = true;
        }
        if (used) state.games++;
        const starter = raw[side + '_qb_id'] || '';
        if (starter) {
          lastStarter.set(key, starter);
          const played = sources.qbGames.get(sourceId + '|' + pbpTeam(game[side + '_team']) + '|' + starter);
          if (played && played.dropbacks) { const value = played.epa / played.dropbacks, old = qbState.get(starter); qbState.set(starter, { epa: old ? (1 - alpha) * old.epa + alpha * value : value, dropbacks: (old ? old.dropbacks : 0) + played.dropbacks }); }
        }
        if (Number.isFinite(game.total_points) && Number.isFinite(game.total_line)) pushLast(ou, key, game.total_points - game.total_line);
        if (Number.isFinite(game.margin_home) && Number.isFinite(game.spread_home)) pushLast(ats, key, side === 'home' ? game.margin_home + game.spread_home : -(game.margin_home + game.spread_home));
      }
      for (const snap of sources.snapsByGame.get(sourceId) || []) { const key = snap.team + '|' + NFL.normalizeName(snap.player) + '|' + String(snap.position || '').toUpperCase(); if (!snapHistory.has(key)) snapHistory.set(key, []); snapHistory.get(key).push(snap.share); }
    }
    i = j;
  }
  return output;
}

async function loadSources(games, dir = C.DATA) {
  const base = path.join(dir, 'raw', 'nflverse', 'nfl'), seasons = [...new Set(games.map(game => game.season))].sort();
  const pbp = await readPbpExtra(base, seasons), injuryRows = [], snapRows = [];
  for (const season of seasons) {
    await NFL.eachCsv(path.join(base, String(season), 'injuries.csv'), row => injuryRows.push(row), ['season', 'game_type', 'team', 'week', 'position', 'full_name', 'report_status', 'date_modified']);
    await NFL.eachCsv(path.join(base, String(season), 'snap_counts.csv'), row => snapRows.push(row), ['game_id', 'player', 'position', 'team', 'offense_pct', 'defense_pct']);
  }
  const snapsByGame = new Map();
  for (const row of snapRows) { if (!snapsByGame.has(row.game_id)) snapsByGame.set(row.game_id, []); snapsByGame.get(row.game_id).push({ team: row.team, player: row.player, position: row.position, share: NFL.snapValue(row) }); }
  return {
    observations: observationsForGames(games, pbp), qbGames: pbp.qb,
    context: NFL.rawContextMap(C.readCsv(path.join(base, 'all', 'games.csv'))),
    reports: NFL.reportsMap(injuryRows), snapsByGame
  };
}

function coverage(rows) {
  const flags = OUTPUT_COLUMNS.filter(name => name.startsWith('available_'));
  const seasons = [...new Set(rows.map(row => row.season))].sort((a, b) => a - b);
  return seasons.map(season => { const block = rows.filter(row => row.season === season), row = { season, games: block.length }; for (const flag of flags) row[flag] = block.length ? block.reduce((sum, item) => sum + item[flag], 0) / block.length : NaN; return row; });
}

function parseArgs(argv, allowed) {
  let halfLife = allowed.find(value => value === 6), explicit = false;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--half-life') { halfLife = Number(argv[++i]); explicit = true; }
    else if (argv[i].startsWith('--half-life=')) { halfLife = Number(argv[i].slice(12)); explicit = true; }
    else throw new Error('Unknown argument: ' + argv[i]);
  }
  if (!allowed.includes(halfLife)) throw new Error('--half-life must be one of ' + allowed.join(', '));
  return { halfLife, explicit };
}

async function main() {
  const priorFile = path.resolve(__dirname, '..', 'backtesting', 'nfl-v6.3-prior.json'), priorBytes = fs.readFileSync(priorFile), prior = JSON.parse(priorBytes);
  const args = parseArgs(process.argv, prior.tunable_hyperparameters.epa_half_life_games);
  const games = C.readGames(path.join(C.DATA, 'clean', 'nfl', 'games.csv')).filter(game => game.season >= 2011);
  const sources = await loadSources(games), halfLives = [args.halfLife];
  const weightsFile = path.resolve(__dirname, '..', 'backtesting', 'results', 'nfl-v6.3-weights.json');
  if (!args.explicit && fs.existsSync(weightsFile)) { try { const chosen = JSON.parse(fs.readFileSync(weightsFile, 'utf8')).selection.halfLife; if (prior.tunable_hyperparameters.epa_half_life_games.includes(chosen) && !halfLives.includes(chosen)) halfLives.push(chosen); } catch (_) {} }
  const defaultHalfLife = prior.tunable_hyperparameters.epa_half_life_games.find(value => value === 6);
  console.log('PRIOR SHA-256: ' + crypto.createHash('sha256').update(priorBytes).digest('hex'));
  for (const halfLife of halfLives) {
    const rows = buildExtraFeatures(games, sources, { halfLife }), variant = path.join(C.DATA, 'features', 'nfl-extra-hl' + halfLife + '.csv');
    NFL.writeFeatureCsv(variant, rows, OUTPUT_COLUMNS);
    if (halfLife === defaultHalfLife) NFL.writeFeatureCsv(path.join(C.DATA, 'features', 'nfl-extra.csv'), rows, OUTPUT_COLUMNS);
    console.log('NFL extra features (half-life ' + halfLife + '): ' + rows.length + ' games -> ' + variant);
    for (const row of coverage(rows)) console.log(row.season + ': ' + row.games + ' games | ' + Object.entries(row).filter(([key]) => key.startsWith('available_')).map(([key, value]) => key.replace('available_', '') + ' ' + (100 * value).toFixed(1) + '%').join(' | '));
  }
}

module.exports = {
  PBP_TEAM, pbpTeam, STREAK_GAMES, ROOKIE_DROPBACKS, NEUTRAL_WP_MIN, NEUTRAL_WP_MAX, NEUTRAL_LAST_QUARTER,
  OUTPUT_COLUMNS, mean, pushLast, readPbpExtra, observationsForGames, buildExtraFeatures,
  loadSources, coverage, parseArgs
};

if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
