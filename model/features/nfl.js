#!/usr/bin/env node
// Build prior-only NFL features. Run from the repository root:
//   cd ~/Documents/SportbettingAlgo
//   node model/features/nfl.js
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const readline = require('readline');
const C = require('../build/common.js');
const Elo = require('../ratings/elo.js');
const V6 = require('../backtesting/v6-elo-model.js');

const HALF_LIFE = 6;
const SEASON_SHRINK = 1 / 3;
const METRICS = ['off_epa', 'def_epa', 'success', 'pass_epa', 'rush_epa'];
const GROUPS = {
  efficiency: ['eff_off_epa_diff', 'eff_def_epa_diff', 'eff_success_diff', 'eff_pass_epa_diff', 'eff_rush_epa_diff', 'no_history_home', 'no_history_away'],
  strength: ['strength_elo_diff'],
  rest: ['rest_diff', 'rest_home_short', 'rest_away_short', 'rest_home_bye', 'rest_away_bye'],
  qb: ['qb_home_change', 'qb_away_change', 'qb_epa_diff'],
  injuries: ['inj_qb_diff', 'inj_ol_diff', 'inj_skill_diff', 'inj_front_diff', 'inj_secondary_diff'],
  context: ['ctx_division', 'ctx_dome', 'ctx_outdoors', 'ctx_wind15', 'ctx_cold32', 'ctx_postseason', 'ctx_neutral']
};
const FEATURE_COLUMNS = [...new Set(Object.values(GROUPS).flat())];
const OUTPUT_COLUMNS = ['game_id', 'season', 'kickoff_utc', ...FEATURE_COLUMNS,
  'available_efficiency', 'available_strength', 'available_rest', 'available_qb',
  'available_injuries', 'available_context', 'injury_matches', 'injury_candidates'];

function num(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (value == null || value === '') return NaN;
  const x = Number(String(value).replace('%', ''));
  return Number.isFinite(x) ? x : NaN;
}

function finite(value, fallback = 0) {
  const x = num(value);
  return Number.isFinite(x) ? x : fallback;
}

function decayAlpha(halfLife = HALF_LIFE) {
  return 1 - Math.pow(0.5, 1 / halfLife);
}

function decayedAverage(values, halfLife = HALF_LIFE, initial = 0) {
  const alpha = decayAlpha(halfLife);
  let value = initial;
  for (const x of values) value = (1 - alpha) * value + alpha * x;
  return value;
}

function seasonCarry(value, mean, shrink = SEASON_SHRINK) {
  return mean + (1 - shrink) * (value - mean);
}

function priorByKickoff(games, observations, metrics, opts = {}) {
  const alpha = decayAlpha(opts.halfLife || HALF_LIFE);
  const shrink = opts.seasonShrink == null ? SEASON_SHRINK : opts.seasonShrink;
  const sorted = [...games].sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  const teams = new Map(), league = new Map(metrics.map(m => [m, { value: 0, seen: 0 }]));
  const output = new Map();
  let season = null;

  const teamKey = (game, side) => String(game[side + '_id'] || game[side + '_team']);
  const ensure = key => {
    if (!teams.has(key)) teams.set(key, { games: 0, values: new Map() });
    return teams.get(key);
  };
  const leagueMean = metric => league.get(metric).seen ? league.get(metric).value : 0;
  const regress = nextSeason => {
    if (season == null) { season = nextSeason; return; }
    if (nextSeason === season) return;
    for (const state of teams.values()) for (const metric of metrics) {
      if (state.values.has(metric)) state.values.set(metric, seasonCarry(state.values.get(metric), leagueMean(metric), shrink));
    }
    season = nextSeason;
  };

  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const batch = sorted.slice(i, j);
    regress(finite(batch[0].season));
    for (const game of batch) {
      const row = {};
      for (const side of ['home', 'away']) {
        const state = ensure(teamKey(game, side));
        row[side + '_history_games'] = state.games;
        for (const metric of metrics) row[side + '_' + metric] = state.values.has(metric) ? state.values.get(metric) : leagueMean(metric);
      }
      output.set(game.game_id, row);
    }
    for (const game of batch) {
      const obs = observations.get(game.game_id) || {};
      for (const side of ['home', 'away']) {
        const values = obs[side];
        if (!values) continue;
        const state = ensure(teamKey(game, side));
        let used = false;
        for (const metric of metrics) {
          const x = num(values[metric]);
          if (!Number.isFinite(x)) continue;
          const old = state.values.has(metric) ? state.values.get(metric) : leagueMean(metric);
          state.values.set(metric, (1 - alpha) * old + alpha * x);
          const global = league.get(metric);
          global.value = global.seen ? (1 - alpha) * global.value + alpha * x : x;
          global.seen++;
          used = true;
        }
        if (used) state.games++;
      }
    }
    i = j;
  }
  return output;
}

function keepGarbageTime(wp) {
  const x = num(wp);
  return Number.isFinite(x) && x >= 0.05 && x <= 0.95;
}

async function eachCsv(file, callback, wanted = null) {
  if (!fs.existsSync(file)) return 0;
  let input = fs.createReadStream(file);
  if (file.endsWith('.gz')) input = input.pipe(zlib.createGunzip());
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  let header = null, selected = null, count = 0;
  for await (const line of lines) {
    if (!line) continue;
    const fields = C.splitCsv(line);
    if (!header) {
      header = fields;
      const names = wanted || header;
      selected = names.map(name => [name, header.indexOf(name)]).filter(([, index]) => index >= 0);
      continue;
    }
    const row = {};
    for (const [name, index] of selected) row[name] = fields[index] == null ? '' : fields[index];
    callback(row);
    count++;
  }
  return count;
}

function accumulator() {
  return { plays: 0, epa: 0, success: 0, passes: 0, passEpa: 0, rushes: 0, rushEpa: 0 };
}

function addPlay(acc, row) {
  const epa = num(row.epa), success = num(row.success);
  if (Number.isFinite(epa)) { acc.plays++; acc.epa += epa; }
  if (Number.isFinite(success)) acc.success += success;
  if ((row.qb_dropback === '1' || row.pass === '1') && Number.isFinite(epa)) { acc.passes++; acc.passEpa += epa; }
  if (row.rush === '1' && Number.isFinite(epa)) { acc.rushes++; acc.rushEpa += epa; }
}

function finishAccumulator(acc, defense = false) {
  const sign = defense ? -1 : 1;
  return {
    off_epa: acc.plays ? sign * acc.epa / acc.plays : NaN,
    def_epa: acc.plays ? acc.epa / acc.plays : NaN,
    success: acc.plays ? sign * acc.success / acc.plays : NaN,
    pass_epa: acc.passes ? sign * acc.passEpa / acc.passes : NaN,
    rush_epa: acc.rushes ? sign * acc.rushEpa / acc.rushes : NaN
  };
}

async function readPbp(base, seasons) {
  const games = new Map(), qb = new Map();
  const wanted = ['game_id', 'posteam', 'defteam', 'pass', 'rush', 'qb_dropback', 'epa', 'success', 'wp', 'passer_player_id', 'qb_epa'];
  for (const season of seasons) await eachCsv(path.join(base, String(season), 'pbp.csv.gz'), row => {
    if (!keepGarbageTime(row.wp) || !row.game_id || !row.posteam) return;
    const game = games.get(row.game_id) || new Map();
    if (!games.has(row.game_id)) games.set(row.game_id, game);
    if (!game.has(row.posteam)) game.set(row.posteam, { offense: accumulator(), defense: accumulator() });
    addPlay(game.get(row.posteam).offense, row);
    if (row.defteam) {
      if (!game.has(row.defteam)) game.set(row.defteam, { offense: accumulator(), defense: accumulator() });
      addPlay(game.get(row.defteam).defense, row);
    }
    if (row.passer_player_id && (row.qb_dropback === '1' || row.pass === '1')) {
      const key = row.game_id + '|' + row.posteam + '|' + row.passer_player_id;
      const q = qb.get(key) || { epa: 0, dropbacks: 0 };
      const value = Number.isFinite(num(row.qb_epa)) ? num(row.qb_epa) : num(row.epa);
      if (Number.isFinite(value)) { q.epa += value; q.dropbacks++; }
      qb.set(key, q);
    }
  }, wanted);
  return { games, qb };
}

function pbpObservations(cleanGames, pbp) {
  const out = new Map();
  for (const game of cleanGames) {
    if (game.completed !== true) continue;
    const sourceId = String(game.game_id).replace(/^nfl:/, '');
    const teams = pbp.games.get(sourceId);
    if (!teams) continue;
    const side = {};
    for (const [name, label] of [[game.home_team, 'home'], [game.away_team, 'away']]) {
      const team = teams.get(name);
      if (!team) continue;
      const offense = finishAccumulator(team.offense, false);
      const defense = finishAccumulator(team.defense, true);
      side[label] = {
        off_epa: offense.off_epa, def_epa: defense.def_epa,
        success: offense.success, pass_epa: offense.pass_epa, rush_epa: offense.rush_epa
      };
    }
    out.set(game.game_id, side);
  }
  return out;
}

function normalizeName(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function snapValue(row) {
  const a = num(row.offense_pct), b = num(row.defense_pct);
  let x = Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
  if (x > 1) x /= 100;
  return Math.max(0, Math.min(1, x));
}

function injuryUnit(position) {
  const p = String(position || '').toUpperCase();
  if (p === 'QB') return 'qb';
  if (/^(C|G|T|OL|OT|OG)$/.test(p)) return 'ol';
  if (/^(RB|FB|WR|TE)$/.test(p)) return 'skill';
  if (/^(DL|DE|DT|NT|LB|EDGE)$/.test(p)) return 'front';
  if (/^(CB|DB|S|FS|SS)$/.test(p)) return 'secondary';
  return null;
}

function injuryWeights(reports, snapHistory) {
  const weights = { qb: 0, ol: 0, skill: 0, front: 0, secondary: 0 };
  let matches = 0, candidates = 0;
  for (const report of reports || []) {
    if (!/^(out|doubtful)$/i.test(report.report_status || '')) continue;
    const unit = injuryUnit(report.position);
    if (!unit) continue;
    candidates++;
    const key = report.team + '|' + normalizeName(report.full_name) + '|' + String(report.position || '').toUpperCase();
    const history = (snapHistory.get(key) || []).slice(-3);
    if (!history.length) continue;
    matches++;
    weights[unit] += history.reduce((a, b) => a + b, 0) / history.length;
  }
  return { weights, matches, candidates };
}

function rawContextMap(rows) {
  const out = new Map();
  for (const row of rows) out.set('nfl:' + row.game_id, row);
  return out;
}

function reportsMap(rows) {
  const latest = new Map();
  for (const row of rows) {
    const key = [row.season, row.game_type, row.week, row.team, normalizeName(row.full_name), row.position].join('|');
    if (!latest.has(key) || String(row.date_modified) > String(latest.get(key).date_modified)) latest.set(key, row);
  }
  const out = new Map();
  for (const row of latest.values()) {
    const key = [row.season, row.game_type, row.week, row.team].join('|');
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(row);
  }
  return out;
}

function buildFeatures(games, sources, opts = {}) {
  const observations = sources.observations || new Map();
  const prior = priorByKickoff(games, observations, METRICS, opts);
  const eloByGame = sources.eloByGame || new Map();
  const context = sources.context || new Map();
  const reports = sources.reports || new Map();
  const snapsByGame = sources.snapsByGame || new Map();
  const qbGames = sources.qbGames || new Map();
  const sorted = [...games].sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id)));
  const lastKick = new Map(), lastStarter = new Map(), qbState = new Map(), snapHistory = new Map();
  const output = [];
  const alpha = decayAlpha(opts.halfLife || HALF_LIFE);

  const teamKey = (g, side) => String(g[side + '_id'] || g[side + '_team']);
  const qbValue = id => {
    const q = qbState.get(id);
    if (!q) return 0;
    return q.epa * q.weight / (q.weight + 20);
  };
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].kickoff_utc === sorted[i].kickoff_utc) j++;
    const batch = sorted.slice(i, j);
    for (const game of batch) {
      const base = prior.get(game.game_id) || {};
      const raw = context.get(game.game_id) || {};
      const elo = eloByGame.get(game.game_id) || {};
      const sourceId = String(game.game_id).replace(/^nfl:/, '');
      const homeKey = teamKey(game, 'home'), awayKey = teamKey(game, 'away');
      const homeRest = finite(raw.home_rest, lastKick.has(homeKey) ? (Date.parse(game.kickoff_utc) - lastKick.get(homeKey)) / 864e5 : 7);
      const awayRest = finite(raw.away_rest, lastKick.has(awayKey) ? (Date.parse(game.kickoff_utc) - lastKick.get(awayKey)) / 864e5 : 7);
      const homeQb = raw.home_qb_id || '', awayQb = raw.away_qb_id || '';
      const type = game.season_type === 'regular' ? 'REG' : 'POST';
      const homeReports = reports.get([game.season, type, game.week, game.home_team].join('|')) || [];
      const awayReports = reports.get([game.season, type, game.week, game.away_team].join('|')) || [];
      const hi = injuryWeights(homeReports, snapHistory), ai = injuryWeights(awayReports, snapHistory);
      const roof = String(raw.roof || '').toLowerCase();
      const row = {
        game_id: game.game_id, season: finite(game.season), kickoff_utc: game.kickoff_utc,
        eff_off_epa_diff: finite(base.home_off_epa) - finite(base.away_off_epa),
        eff_def_epa_diff: finite(base.home_def_epa) - finite(base.away_def_epa),
        eff_success_diff: finite(base.home_success) - finite(base.away_success),
        eff_pass_epa_diff: finite(base.home_pass_epa) - finite(base.away_pass_epa),
        eff_rush_epa_diff: finite(base.home_rush_epa) - finite(base.away_rush_epa),
        no_history_home: finite(base.home_history_games) === 0 ? 1 : 0,
        no_history_away: finite(base.away_history_games) === 0 ? 1 : 0,
        strength_elo_diff: finite(elo.elo_home_pre, 1500) - finite(elo.elo_away_pre, 1500),
        rest_diff: homeRest - awayRest,
        rest_home_short: homeRest <= 5 ? 1 : 0, rest_away_short: awayRest <= 5 ? 1 : 0,
        rest_home_bye: homeRest >= 13 ? 1 : 0, rest_away_bye: awayRest >= 13 ? 1 : 0,
        qb_home_change: homeQb && lastStarter.has(homeKey) && lastStarter.get(homeKey) !== homeQb ? 1 : 0,
        qb_away_change: awayQb && lastStarter.has(awayKey) && lastStarter.get(awayKey) !== awayQb ? 1 : 0,
        qb_epa_diff: qbValue(homeQb) - qbValue(awayQb),
        inj_qb_diff: hi.weights.qb - ai.weights.qb, inj_ol_diff: hi.weights.ol - ai.weights.ol,
        inj_skill_diff: hi.weights.skill - ai.weights.skill, inj_front_diff: hi.weights.front - ai.weights.front,
        inj_secondary_diff: hi.weights.secondary - ai.weights.secondary,
        ctx_division: /^(1|true)$/i.test(String(raw.div_game)) ? 1 : 0,
        ctx_dome: /dome|closed/.test(roof) ? 1 : 0,
        ctx_outdoors: /outdoor|open/.test(roof) ? 1 : 0,
        ctx_wind15: finite(raw.wind) >= 15 ? 1 : 0, ctx_cold32: Number.isFinite(num(raw.temp)) && num(raw.temp) <= 32 ? 1 : 0,
        ctx_postseason: game.season_type === 'postseason' ? 1 : 0, ctx_neutral: game.neutral ? 1 : 0,
        available_efficiency: finite(base.home_history_games) > 0 && finite(base.away_history_games) > 0 ? 1 : 0,
        available_strength: eloByGame.has(game.game_id) ? 1 : 0,
        available_rest: Number.isFinite(num(raw.home_rest)) && Number.isFinite(num(raw.away_rest)) ? 1 : 0,
        available_qb: homeQb && awayQb ? 1 : 0,
        available_injuries: homeReports.length || awayReports.length ? 1 : 0,
        available_context: context.has(game.game_id) ? 1 : 0,
        injury_matches: hi.matches + ai.matches, injury_candidates: hi.candidates + ai.candidates
      };
      for (const column of OUTPUT_COLUMNS) if (!['game_id', 'kickoff_utc'].includes(column)) row[column] = finite(row[column]);
      output.push(row);
      row._sourceId = sourceId;
    }
    for (const game of batch) {
      const raw = context.get(game.game_id) || {};
      const sourceId = String(game.game_id).replace(/^nfl:/, '');
      for (const side of ['home', 'away']) {
        const key = teamKey(game, side);
        lastKick.set(key, Date.parse(game.kickoff_utc));
        const qbId = raw[side + '_qb_id'] || '';
        if (qbId) {
          lastStarter.set(key, qbId);
          const qGame = qbGames.get(sourceId + '|' + game[side + '_team'] + '|' + qbId);
          if (qGame && qGame.dropbacks) {
            const old = qbState.get(qbId) || { epa: 0, weight: 0 };
            const gameEpa = qGame.epa / qGame.dropbacks;
            qbState.set(qbId, { epa: old.weight ? (1 - alpha) * old.epa + alpha * gameEpa : gameEpa, weight: old.weight + qGame.dropbacks });
          }
        }
      }
      for (const snap of snapsByGame.get(sourceId) || []) {
        const key = snap.team + '|' + normalizeName(snap.player) + '|' + String(snap.position || '').toUpperCase();
        if (!snapHistory.has(key)) snapHistory.set(key, []);
        snapHistory.get(key).push(snap.share);
      }
    }
    i = j;
  }
  return output.map(row => { delete row._sourceId; return row; });
}

function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function writeFeatureCsv(file, rows, columns = OUTPUT_COLUMNS) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, columns.join(',') + '\n' + rows.map(row => columns.map(c => csvCell(row[c])).join(',')).join('\n') + '\n');
}

async function loadRaw(games, dir = C.DATA, ratingGames = games) {
  const base = path.join(dir, 'raw', 'nflverse', 'nfl');
  const seasons = [...new Set(games.map(g => g.season))].sort();
  const pbp = await readPbp(base, seasons);
  const observations = pbpObservations(games, pbp);
  const contextRows = C.readCsv(path.join(base, 'all', 'games.csv'));
  const injuryRows = [], snapRows = [];
  for (const season of seasons) {
    await eachCsv(path.join(base, String(season), 'injuries.csv'), row => injuryRows.push(row),
      ['season', 'game_type', 'team', 'week', 'position', 'full_name', 'report_status', 'date_modified']);
    await eachCsv(path.join(base, String(season), 'snap_counts.csv'), row => snapRows.push(row),
      ['game_id', 'player', 'position', 'team', 'offense_pct', 'defense_pct']);
  }
  const snapsByGame = new Map();
  for (const row of snapRows) {
    if (!snapsByGame.has(row.game_id)) snapsByGame.set(row.game_id, []);
    snapsByGame.get(row.game_id).push({ team: row.team, player: row.player, position: row.position, share: snapValue(row) });
  }
  const completed = ratingGames.filter(g => g.completed);
  const tuned = V6.tuneElo('nfl', completed, V6.CONFIG.nfl);
  const rated = Elo.rateGames(ratingGames, { K: tuned.K, HFA: tuned.HFA, regress: tuned.regress, means: V6.CONFIG.nfl.means });
  return {
    observations, context: rawContextMap(contextRows), reports: reportsMap(injuryRows),
    snapsByGame, qbGames: pbp.qb,
    eloByGame: new Map(rated.games.map(g => [g.game_id, g]))
  };
}

async function main() {
  const file = path.join(C.DATA, 'clean', 'nfl', 'games.csv');
  if (!fs.existsSync(file)) throw new Error('No data/clean/nfl/games.csv: run node model/build/nfl.js');
  const allGames = C.readGames(file);
  const games = allGames.filter(g => g.season >= 2011);
  const sources = await loadRaw(games, C.DATA, allGames);
  const rows = buildFeatures(games, sources);
  const out = path.join(C.DATA, 'features', 'nfl.csv');
  writeFeatureCsv(out, rows);
  const matches = rows.reduce((s, r) => s + r.injury_matches, 0), candidates = rows.reduce((s, r) => s + r.injury_candidates, 0);
  console.log('NFL features:', rows.length, 'games ->', out, '| injury-snap matches', matches + '/' + candidates);
}

module.exports = {
  HALF_LIFE, SEASON_SHRINK, METRICS, GROUPS, FEATURE_COLUMNS, OUTPUT_COLUMNS,
  num, finite, decayAlpha, decayedAverage, seasonCarry, priorByKickoff,
  keepGarbageTime, eachCsv, readPbp, pbpObservations, normalizeName, snapValue,
  injuryUnit, injuryWeights, rawContextMap, reportsMap, buildFeatures,
  writeFeatureCsv, loadRaw
};

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
