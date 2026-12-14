#!/usr/bin/env node
// NHL and MLB v6.3 rows from the free SportsBookReview archive (2011-2021 seasons, opening + closing moneylines and totals),
// copied from github.com/flancast90/sportsbookreview-scraper (data/*_archive_10Y.json) into data/raw/sbr/.
// Features use only games on EARLIER dates (a whole date is scored before any of its results are learned):
// Elo, goal/run-difference form, scoring form, rest and back-to-backs. No market-residual features, so every feature
// can also be computed live from results alone (tools/paper-league.js).
//   node model/features/sbr-v63.js --league nhl     -> data/features/nhl-v63.json
//   node model/features/sbr-v63.js --league mlb     -> data/features/mlb-v63.json
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const E = require('../backtesting/league-v6.3.js');

const NHL = { 'Lightning': 'TBL', 'Tampa Bay': 'TBL', 'Tampa': 'TBL', 'Penguins': 'PIT', 'Rangers': 'NYR', 'Bruins': 'BOS', 'St.Louis': 'STL', 'Blues': 'STL', 'Capitals': 'WSH', 'Blackhawks': 'CHI', 'Sharks': 'SJS', 'Predators': 'NSH', 'Canadiens': 'MTL', 'Ducks': 'ANA', 'Kings': 'LAK', 'Avalanche': 'COL', 'Islanders': 'NYI', 'NY Islanders': 'NYI', 'Stars': 'DAL', 'Wild': 'MIN', 'Hurricanes': 'CAR', 'Flyers': 'PHI', 'Maple Leafs': 'TOR', 'Senators': 'OTT', 'Jets': 'WPG', 'WinnipegJets': 'WPG', 'Flames': 'CGY', 'Blue Jackets': 'CBJ', 'Red Wings': 'DET', 'Oilers': 'EDM', 'Panthers': 'FLA', 'Canucks': 'VAN', 'Devils': 'NJD', 'Sabres': 'BUF', 'Coyotes': 'ARI', 'Phoenix': 'ARI', 'Arizonas': 'ARI', 'Golden Knights': 'VGK', 'SeattleKraken': 'SEA', 'Kraken': 'SEA' };
const MLB = { 'Astros': 'HOU', 'Cardinals': 'SLN', 'Red Sox': 'BOS', 'Yankees': 'NYA', 'SFO': 'SFN', 'Giants': 'SFN', 'Tigers': 'DET', 'Braves': 'ATL', 'TAM': 'TBA', 'Rays': 'TBA', 'Nationals': 'WAS', 'Brewers': 'MIL', 'KAN': 'KCA', 'Royals': 'KCA', 'Rangers': 'TEX', 'Blue Jays': 'TOR', 'Indians': 'CLE', 'Guardians': 'CLE', 'Mets': 'NYN', 'Orioles': 'BAL', 'Athletics': 'OAK', 'CUB': 'CHN', 'Cubs': 'CHN', 'Diamondbacks': 'ARI', 'White Sox': 'CHA', 'Rockies': 'COL', 'Reds': 'CIN', 'Pirates': 'PIT', 'Twins': 'MIN', 'Marlins': 'MIA', 'Phillies': 'PHI', 'SDG': 'SDN', 'Padres': 'SDN', 'Angels': 'ANA', 'Mariners': 'SEA', 'LOS': 'LAN', 'Dodgers': 'LAN' };
const SETTINGS = {
  nhl: { names: NHL, k: 6, homeAdv: 30, halfLife: 10, regress: 0.3, avgTotal: 5.6 },
  mlb: { names: MLB, k: 4, homeAdv: 24, halfLife: 15, regress: 0.3, avgTotal: 8.8 }
};

function finite(v) { return typeof v === 'number' && isFinite(v); }
function num(v) { const x = typeof v === 'string' ? Number(v.trim()) : v; return finite(x) ? x : NaN; }
// The archive's year is wrong for some rows (NHL 2020 bubble playoffs dated 2019-08, 2021 games dated 2020-01, one MLB 2016
// game dated 2017). The season is right, so the year is rebuilt from it: MLB = the season; NHL = season for Sep-Dec, else season+1.
function isoDate(d, season, league) {
  const s = String(Math.round(num(d))); if (s.length !== 8 || !finite(season)) return null;
  const month = Number(s.slice(4, 6)), year = league === 'nhl' ? (month >= 9 ? season : season + 1) : season;
  return year + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
}
function isoWeek(date) { const d = new Date(date + 'T12:00:00Z'), day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3); const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return d.getUTCFullYear() + '-W' + String(1 + Math.round(((d - first) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0'); }
function okPair(h, a) { if (!finite(h) || !finite(a) || Math.abs(h) < 100 || Math.abs(a) < 100) return false; const s = E.implied(h) + E.implied(a); return s >= 0.99 && s <= 1.15; }

// One normalized result/line record per game: {id, season, date, home, away, hs, as, ml:{close_home, close_away, open_home, open_away}, total:{close, open}}
function fromSbr(raw, league) {
  const names = SETTINGS[league].names, out = [], dropped = { names: 0, scores: 0 };
  raw.forEach((g, i) => {
    const home = names[g.home_team], away = names[g.away_team], date = isoDate(g.date, num(g.season), league);
    if (!home || !away || home === away || !date) { dropped.names++; return; }
    const hs = num(g.home_final), as = num(g.away_final);
    if (!finite(hs) || !finite(as)) { dropped.scores++; return; }
    out.push({ id: league + ':sbr:' + date + ':' + away + '@' + home + ':' + i, season: num(g.season), date, home, away, hs, as,
      ml: { close_home: num(g.home_close_ml), close_away: num(g.away_close_ml), open_home: num(g.home_open_ml), open_away: num(g.away_open_ml) },
      total: { close: num(g.close_over_under), open: num(g.open_over_under) } });
  });
  return { games: out, dropped };
}

function newState() { return { elo: new Map(), form: new Map(), scoring: new Map(), last: new Map(), played: new Map(), seasonOf: new Map(), leagueTotal: { sum: 0, w: 0 } }; }
function ewma(map, key, value, alpha) { const old = map.get(key); map.set(key, old == null ? value : old + alpha * (value - old)); }
function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }

// Pregame features for one game from the state (everything before this date).
function features(state, g, cfg) {
  const s = state, eh = s.elo.get(g.home) ?? 1500, ea = s.elo.get(g.away) ?? 1500, avg = s.leagueTotal.w ? s.leagueTotal.sum / s.leagueTotal.w : cfg.avgTotal;
  const rest = t => { const last = s.last.get(t); return last ? Math.min(4, Math.max(0, daysBetween(last, g.date) - 1)) : 3; };
  const ph = s.played.get(g.home) || 0, pa = s.played.get(g.away) || 0;
  const rh = rest(g.home), ra = rest(g.away);
  return {
    elo_diff: (eh - ea) / 100,
    form_diff: (s.form.get(g.home) ?? 0) - (s.form.get(g.away) ?? 0),
    scoring_sum: ((s.scoring.get(g.home) ?? avg) + (s.scoring.get(g.away) ?? avg)) / 2 - avg,
    b2b_home: rh === 0 ? 1 : 0, b2b_away: ra === 0 ? 1 : 0,
    rest_diff: Math.max(-3, Math.min(3, rh - ra)),
    early: Math.min(ph, pa) < 10 ? 1 : 0
  };
}

function learn(state, g, cfg) {
  const s = state, alpha = 1 - Math.pow(0.5, 1 / cfg.halfLife);
  for (const t of [g.home, g.away]) if (s.seasonOf.get(t) !== g.season) { // new season: regress Elo, reset game count, shrink form
    if (s.elo.has(t)) s.elo.set(t, 1500 + (1 - cfg.regress) * (s.elo.get(t) - 1500));
    if (s.form.has(t)) s.form.set(t, s.form.get(t) * 0.5);
    s.played.set(t, 0); s.seasonOf.set(t, g.season);
  }
  const eh = s.elo.get(g.home) ?? 1500, ea = s.elo.get(g.away) ?? 1500, exp = 1 / (1 + Math.pow(10, -(eh + cfg.homeAdv - ea) / 400));
  const res = g.hs > g.as ? 1 : g.hs < g.as ? 0 : 0.5, mov = Math.log(1 + Math.abs(g.hs - g.as)), d = cfg.k * mov * (res - exp);
  s.elo.set(g.home, eh + d); s.elo.set(g.away, ea - d);
  ewma(s.form, g.home, g.hs - g.as, alpha); ewma(s.form, g.away, g.as - g.hs, alpha);
  ewma(s.scoring, g.home, g.hs + g.as, alpha); ewma(s.scoring, g.away, g.hs + g.as, alpha);
  s.last.set(g.home, g.date); s.last.set(g.away, g.date);
  s.played.set(g.home, (s.played.get(g.home) || 0) + 1); s.played.set(g.away, (s.played.get(g.away) || 0) + 1);
  s.leagueTotal.sum = s.leagueTotal.sum * 0.999 + g.hs + g.as; s.leagueTotal.w = s.leagueTotal.w * 0.999 + 1;
}

function marketsFor(g) {
  const ml = g.ml || {}, t = g.total || {}, done = finite(g.hs) && finite(g.as);
  const close = okPair(ml.close_home, ml.close_away), open = okPair(ml.open_home, ml.open_away);
  return {
    ml: { close_p: close ? E.noVig(ml.close_home, ml.close_away) : NaN, open_p: open ? E.noVig(ml.open_home, ml.open_away) : NaN,
      close_price_home: close ? ml.close_home : NaN, close_price_away: close ? ml.close_away : NaN, open_price_home: open ? ml.open_home : NaN, open_price_away: open ? ml.open_away : NaN,
      outcome: done ? (g.hs > g.as ? 1 : g.hs < g.as ? 0 : NaN) : NaN },
    total: { close: finite(t.close) && t.close > 0 ? t.close : NaN, open: finite(t.open) && t.open > 0 ? t.open : NaN, actual: done ? g.hs + g.as : NaN }
  };
}

// games: normalized records sorted by date. Returns v6.3 rows. Games without scores (upcoming) get features but are never learned from.
function buildRows(games, league, state = newState()) {
  const cfg = SETTINGS[league], sorted = [...games].sort((a, b) => a.date.localeCompare(b.date)), rows = [];
  for (let i = 0; i < sorted.length;) {
    let j = i; while (j < sorted.length && sorted[j].date === sorted[i].date) j++;
    const batch = sorted.slice(i, j);
    for (const g of batch) rows.push({ id: g.id, season: g.season, date: g.date + 'T00:00:00Z', block: isoWeek(g.date), home: g.home, away: g.away, completed: finite(g.hs) && finite(g.as), markets: marketsFor(g), f: features(state, g, cfg) });
    for (const g of batch) if (finite(g.hs) && finite(g.as)) learn(state, g, cfg);
    i = j;
  }
  return { rows, state };
}

function main() {
  const i = process.argv.indexOf('--league'), league = i > 0 ? process.argv[i + 1] : null;
  if (!SETTINGS[league]) throw new Error('Pass --league nhl or --league mlb');
  const file = path.join(C.DATA, 'raw', 'sbr', league + '_archive_10Y.json');
  const { games, dropped } = fromSbr(JSON.parse(fs.readFileSync(file, 'utf8')), league), { rows } = buildRows(games, league);
  const out = E.featureFile(league); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ league, source: 'sbr', built_at: new Date().toISOString(), rows }));
  console.log(league + ': ' + rows.length + ' rows -> ' + out + ' (dropped ' + dropped.names + ' bad team names, ' + dropped.scores + ' without scores)');
}

module.exports = { NHL, MLB, SETTINGS, fromSbr, buildRows, newState, features, learn, marketsFor, isoWeek };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
