#!/usr/bin/env node
// College football v6.3 rows for model/backtesting/league-v6.3.js: FBS games with a closing spread from
// data/clean/cfb/games.csv, the v6.1 prior-only features from data/features/cfb.csv (efficiency, strength, rest,
// talent, context; built from earlier games only), and opening lines = median spreadOpen / overUnderOpen across CFBD books
// (CFBD stores openers from about 2021). Run after model/build/cfb.js and model/features/cfb.js:
//   node model/features/cfb-v63.js      -> data/features/cfb-v63.json
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const E = require('../backtesting/league-v6.3.js');

function finite(v) { return typeof v === 'number' && isFinite(v); }
function num(v) { if (v === '' || v == null) return NaN; const x = Number(v); return finite(x) ? x : NaN; }
function isoWeek(date) { const d = new Date(date.slice(0, 10) + 'T12:00:00Z'), day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3); const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return d.getUTCFullYear() + '-W' + String(1 + Math.round(((d - first) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0'); }

function openers(seasons, dir = C.DATA) {
  const out = new Map();
  for (const season of seasons) {
    const file = path.join(dir, 'raw', 'cfbd', 'cfb', String(season), 'lines.json.gz'); if (!fs.existsSync(file)) continue;
    for (const item of C.readJson(file)) {
      const spreads = (item.lines || []).map(l => num(l.spreadOpen)).filter(finite), totals = (item.lines || []).map(l => num(l.overUnderOpen)).filter(finite);
      const spread = C.median(spreads), total = C.median(totals);
      out.set('cfb:' + item.id, { spread: finite(spread) ? spread : NaN, total: finite(total) && total > 20 ? total : NaN });
    }
  }
  return out;
}

// One engine row from a games.csv row, its cfb.csv feature row and its openers ({spread, total}). Also used live by
// tools/paper-league.js, where the opener is the first line the recorder saw.
function rowFromGame(g, fr, o) {
  const f = {}; for (const [k, v] of Object.entries(fr)) if (!['game_id', 'season', 'kickoff_utc'].includes(k)) f[k] = num(v);
  // scale the raw rating gaps so ridge's per-feature penalty is comparable
  f.strength_elo_diff = f.strength_elo_diff / 100; f.strength_cfbd_elo_diff = f.strength_cfbd_elo_diff / 100;
  f.recruiting_points_diff = f.recruiting_points_diff / 100; f.talent_composite_diff = f.talent_composite_diff / 100;
  f.ctx_week = Math.min(f.ctx_week, 16) / 16;
  const done = g.completed && finite(g.margin_home);
  return { id: g.game_id, season: g.season, date: g.kickoff_utc.length === 17 ? g.kickoff_utc.slice(0, 16) + ':00Z' : g.kickoff_utc, block: g.season + ':' + g.week + ':' + g.season_type, home: g.home_team, away: g.away_team, completed: done,
    markets: {
      spread: { close: finite(g.spread_home) ? g.spread_home : NaN, open: finite(o.spread) && Math.abs(o.spread) <= 60 ? o.spread : NaN, margin: done ? g.margin_home : NaN },
      total: { close: finite(g.total_line) && g.total_line > 20 ? g.total_line : NaN, open: finite(o.total) && o.total > 20 ? o.total : NaN, actual: done ? g.total_points : NaN }
    }, f };
}

function build(dir = C.DATA) {
  const games = C.readGames(path.join(dir, 'clean', 'cfb', 'games.csv'));
  const feats = new Map(C.readCsv(path.join(dir, 'features', 'cfb.csv')).map(r => [r.game_id, r]));
  const open = openers([...new Set(games.map(g => g.season))], dir), rows = [];
  for (const g of games) {
    if (g.home_level !== 'fbs' && g.away_level !== 'fbs') continue;
    if (!finite(g.spread_home) || Math.abs(g.spread_home) > 60) continue;
    const fr = feats.get(g.game_id); if (!fr) continue;
    rows.push(rowFromGame(g, fr, open.get(g.game_id) || {}));
  }
  return rows;
}

function main() {
  const rows = build(), out = E.featureFile('cfb'); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ league: 'cfb', source: 'cfbd', built_at: new Date().toISOString(), rows }));
  console.log('cfb: ' + rows.length + ' rows -> ' + out + ', with opening spread: ' + rows.filter(r => finite(r.markets.spread.open)).length);
}
module.exports = { build, openers, rowFromGame, isoWeek };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
