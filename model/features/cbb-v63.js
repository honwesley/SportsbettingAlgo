#!/usr/bin/env node
// College basketball v6.3 rows for model/backtesting/league-v6.3.js.
// Source: hoopR men's college basketball play-by-play (data/raw/hoopr/cbb/<season>/pbp.parquet). Node can't read parquet,
// so model/features/cbb-extract.py (pyarrow) writes one row per game to data/raw/hoopr/cbb-games.csv first:
// date, teams, final score, possessions and ESPN's pregame spread (home_team_spread: POSITIVE = home favored; it is flipped
// here to the sportsbook sign). ESPN spreads exist for the 2013-2022 seasons (about 70% of games to 2018, 93% after);
// none in 2012 or 2024, no totals, no opening lines. Season = the year the season ends (hoopR's convention).
// Features use only earlier dates: Elo, margin form, offensive/defensive points per possession form, rest, early season.
//   node model/features/cbb-v63.js      -> data/features/cbb-v63.json
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const E = require('../backtesting/league-v6.3.js');
const S = require('./sbr-v63.js');

function finite(v) { return typeof v === 'number' && isFinite(v); }
function num(v) { if (v === '' || v == null) return NaN; const x = Number(v); return finite(x) ? x : NaN; }
function days(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }

const HL = 8, K = 20, HOME = 50;
function newState() { return { elo: new Map(), form: new Map(), oe: new Map(), de: new Map(), last: new Map(), played: new Map(), seasonOf: new Map(), avgEff: 1.0 }; }
function ew(map, key, v, a, start) { const o = map.has(key) ? map.get(key) : start; map.set(key, o + a * (v - o)); }
function features(s, g) {
  const rest = t => s.last.has(t) ? Math.min(7, Math.max(0, days(s.last.get(t), g.date) - 1)) : 4;
  return {
    elo_diff: ((s.elo.get(g.home) ?? 1500) - (s.elo.get(g.away) ?? 1500)) / 100,
    form_diff: ((s.form.get(g.home) ?? 0) - (s.form.get(g.away) ?? 0)) / 10,
    oe_diff: 10 * ((s.oe.get(g.home) ?? s.avgEff) - (s.oe.get(g.away) ?? s.avgEff)),
    de_diff: 10 * ((s.de.get(g.home) ?? s.avgEff) - (s.de.get(g.away) ?? s.avgEff)),
    rest_diff: Math.max(-4, Math.min(4, rest(g.home) - rest(g.away))),
    early: Math.min(s.played.get(g.home) || 0, s.played.get(g.away) || 0) < 5 ? 1 : 0,
    ctx_postseason: g.postseason ? 1 : 0
  };
}
function learn(s, g) {
  const a = 1 - Math.pow(0.5, 1 / HL);
  for (const t of [g.home, g.away]) if (s.seasonOf.get(t) !== g.season) { if (s.elo.has(t)) s.elo.set(t, 1500 + 0.7 * (s.elo.get(t) - 1500)); s.played.set(t, 0); s.seasonOf.set(t, g.season); }
  const eh = s.elo.get(g.home) ?? 1500, ea = s.elo.get(g.away) ?? 1500, exp = 1 / (1 + Math.pow(10, -(eh + HOME - ea) / 400));
  const d = K * Math.log(1 + Math.abs(g.hs - g.as)) * ((g.hs > g.as ? 1 : 0) - exp);
  s.elo.set(g.home, eh + d); s.elo.set(g.away, ea - d);
  ew(s.form, g.home, g.hs - g.as, a, 0); ew(s.form, g.away, g.as - g.hs, a, 0);
  if (finite(g.poss) && g.poss > 40) { const p = g.poss / 2; ew(s.oe, g.home, g.hs / p, a, s.avgEff); ew(s.de, g.home, g.as / p, a, s.avgEff); ew(s.oe, g.away, g.as / p, a, s.avgEff); ew(s.de, g.away, g.hs / p, a, s.avgEff); s.avgEff += 0.001 * ((g.hs + g.as) / g.poss - s.avgEff); }
  for (const t of [g.home, g.away]) { s.last.set(t, g.date); s.played.set(t, (s.played.get(t) || 0) + 1); }
}

function build(file = path.join(C.DATA, 'raw', 'hoopr', 'cbb-games.csv')) {
  const games = C.readCsv(file).map(r => ({ id: 'cbb:' + r.game_id, season: num(r.season), date: String(r.date).slice(0, 10), home: r.hid, away: r.aid, hs: num(r.hs), as: num(r.as_), poss: num(r.poss), postseason: num(r.season_type) === 3,
    spread: r.avail === 'True' && finite(num(r.hsp)) ? -num(r.hsp) : NaN })).filter(g => /^\d{4}-\d\d-\d\d$/.test(g.date) && g.home && g.away && g.home !== g.away)
    .sort((a, b) => a.date.localeCompare(b.date));
  const s = newState(), rows = []; let suspect = 0;
  for (let i = 0; i < games.length;) {
    let j = i; while (j < games.length && games[j].date === games[i].date) j++;
    const batch = games.slice(i, j);
    for (const g of batch) if (finite(g.spread) && Math.abs(g.spread) <= 50) {
      const f = features(s, g);
      // hoopR's home_favorite flag is sometimes wrong, flipping the spread's sign (Kentucky +17 at home vs Arizona State).
      // Pregame-only filter, applied before the result is known: drop a 6+ point line whose favorite contradicts a 250+ Elo gap.
      if (Math.abs(g.spread) >= 6 && Math.abs(f.elo_diff) >= 2.5 && Math.sign(f.elo_diff) === Math.sign(g.spread)) { suspect++; continue; }
      const done = finite(g.hs) && finite(g.as) && g.hs !== g.as;
      rows.push({ id: g.id, season: g.season, date: g.date + 'T00:00:00Z', block: S.isoWeek(g.date), home: g.home, away: g.away, completed: done, markets: { spread: { close: g.spread, open: NaN, margin: done ? g.hs - g.as : NaN } }, f });
    }
    for (const g of batch) if (finite(g.hs) && finite(g.as) && g.hs !== g.as) learn(s, g);
    i = j;
  }
  rows.suspect = suspect; return rows;
}

function main() {
  const rows = build(), out = E.featureFile('cbb'); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ league: 'cbb', source: 'hoopR pbp (ESPN spreads)', built_at: new Date().toISOString(), rows }));
  console.log('cbb: ' + rows.length + ' games with an ESPN spread -> ' + out + ' (dropped ' + rows.suspect + ' suspect flipped lines)');
}
module.exports = { build };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
