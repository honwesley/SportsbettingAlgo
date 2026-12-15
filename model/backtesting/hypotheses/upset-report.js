// Run on Mac: node model/backtesting/hypotheses/upset-report.js
// Reads data/clean/nba/games.csv, computes pregame win% from prior games
// in same season (no leakage), reports upset rate by record-diff bucket
// and season. Adjust column names if games.csv differs.
const fs = require('fs');
const U = require('../../../js/core/upset-stats.js');
const rows = fs.readFileSync('data/clean/nba/games.csv', 'utf8').trim().split('\n');
const head = rows[0].split(',');
const idx = n => head.indexOf(n);
const rec = {}; const games = [];
rows.slice(1).map(l => l.split(',')).sort((a, b) =>
  String(a[idx('kickoff_utc')]).localeCompare(String(b[idx('kickoff_utc')])))
.forEach(c => {
  const season = c[idx('season')], home = c[idx('home_team_id')] || c[idx('home_id')],
    away = c[idx('away_team_id')] || c[idx('away_id')];
  const key = t => season + ':' + t;
  const pct = t => { const r = rec[key(t)]; return r && r.g >= 5 ? r.w / r.g : null; };
  const margin = parseFloat(c[idx('margin_home')]);
  games.push({ homeWinPct: pct(home), awayWinPct: pct(away),
    spreadHome: parseFloat(c[idx('spread_home')]), homeWon: margin > 0, season });
  [[home, margin > 0], [away, margin < 0]].forEach(([t, won]) => {
    const r = rec[key(t)] = rec[key(t)] || { g: 0, w: 0 }; r.g++; if (won) r.w++;
  });
});
console.log(JSON.stringify(U.analyze(games), null, 2));
