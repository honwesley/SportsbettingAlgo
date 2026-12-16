#!/usr/bin/env node
// Line Move daily picks (paper only): for every upcoming NBA game the recorder has priced, predict which way the
// total moves from the opener to the close and by how much, using model/combined/models/line-move.json
// (fit by model/combined/line-move.js). Writes line-move-picks.json at the site root for the Mod picks card.
//   cd ~/Documents/SportbettingAlgo
//   node model/ingest/espn-odds.js --sport nba --from 2026 && node model/build/nba.js && node model/features/nba.js
//   node tools/line-move-picks.js            (add --dry-run to print only)
//
// "Opener" = the first line the recorder saw (PregameOdds/, DraftKings), usually the night before. "Now" = the latest
// line it has. The plan, per backtest (model/combined/results/line-move.md):
//   LEG 1  predicted move 1.5+ points and the line has not already gone your way: bet that direction now.
//   LEG 2  optional middle: once the line has moved 2+ points your way, the other side at the new number makes a
//          window; a final total inside it wins both. In the backtest this lowered profit (leg 2 is a fair bet minus fees);
//          it only cuts the swings. Holding leg 1 alone made more.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PN = require('./paper-nba.js'), Pregame = require('./pregame-lines.js');
const MODEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'model/combined/models/line-move.json'), 'utf8'));
const LEG1 = 1.5, MIDDLE = 2;
const num = v => { const x = Number(String(v ?? '').replace('−', '-')); return v == null || v === '' || !isFinite(x) ? null : x; };

// which hypothesis each input belongs to, for the per-game breakdown on the Mod card
const LABELS = { eff_total_gap: 'Efficiency vs opener (H-NBA-012)', b2b_count: 'Back-to-backs (H-NBA-013)', ou10_sum: 'Recent O/U form (H-NBA-001/115)',
  luck3_sum: 'Hot 3pt shooting (H-NBA-014)', open_total: 'Opening total level', pace_dev: 'Pace (H-NBA-011)', alt_game: 'Altitude (H-NBA-110)',
  tank_sum: 'Tanking (H-NBA-019)', ftr_sum_z: 'Free-throw rate (H-NBA-001/115)' };
function factors(x, open) { // points each factor adds to the predicted move; the opening-total term is centred so the intercept is folded in
  return Object.entries(MODEL.weights).map(([k, w]) => ({ key: k, label: LABELS[k] || k,
    points: Math.round((k === 'open_total' ? w * open + MODEL.intercept : w * (Number(x[k]) || 0)) * 100) / 100 }))
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
}
function predict(x, open) { // x: feature row (eff_total_gap already vs the opener, because the opener is the line used)
  let y = MODEL.intercept;
  for (const [k, w] of Object.entries(MODEL.weights)) y += w * (k === 'open_total' ? open : (Number(x[k]) || 0));
  return y;
}
function run({ dry = false } = {}) {
  const latest = new Map();
  for (const r of Pregame.readRows(path.join(ROOT, 'PregameOdds')).filter(r => r.sp === 'nba' && Date.parse(r.t) < Date.parse(r.kickoff) && num(r.tot) != null))
    latest.set(String(r.gid), r);
  const games = [];
  for (const p of PN.upcoming()) {
    if (Date.parse(p.game.kickoff_utc) < Date.now() - 3 * 36e5) continue; // already played, results not ingested yet
    const open = p.game.total_line, now = latest.get(String(p.row.gid)), cur = now ? num(now.tot) : open;
    const move = predict(p.x, open), dir = move > 0 ? 'over' : 'under', s = Math.sign(move), movedYourWay = s * (cur - open);
    const g = { gid: String(p.row.gid), game: p.game.away_team + ' @ ' + p.game.home_team, kickoff: p.game.kickoff_utc,
      open_total: open, open_seen: p.row.t, now_total: cur, now_seen: now ? now.t : p.row.t,
      predicted_move: Math.round(move * 100) / 100, factors: factors(p.x, open), direction: dir, moved_so_far: Math.round((cur - open) * 10) / 10 };
    if (Math.abs(move) < LEG1) g.action = 'PASS (predicted move under ' + LEG1 + ' pts)';
    else if (movedYourWay >= MIDDLE) g.action = 'MIDDLE OPTION: line moved ' + movedYourWay.toFixed(1) + ' your way. Leg 1 ' + dir + ' ' + open +
      ' (if taken) + leg 2 ' + (dir === 'over' ? 'under' : 'over') + ' ' + cur + ' = window ' + Math.min(open, cur) + '-' + Math.max(open, cur);
    else if (movedYourWay > 0) g.action = 'LEG 1 LATE: ' + dir.toUpperCase() + ' ' + cur + ' (line already moved ' + movedYourWay.toFixed(1) + ', less left)';
    else g.action = 'LEG 1: ' + dir.toUpperCase() + ' ' + cur + (movedYourWay < 0 ? ' (moved ' + (-movedYourWay).toFixed(1) + ' against so far: better number)' : '');
    g.bet = Math.abs(move) >= LEG1;
    games.push(g);
  }
  games.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const out = { generated: new Date().toISOString(), strategy: 'Line Move', paperOnly: true, model: 'model/combined/models/line-move.json',
    thresholds: { leg1: LEG1, middle: MIDDLE }, backtest: MODEL.backtest, games };
  if (!dry) fs.writeFileSync(path.join(ROOT, 'line-move-picks.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('Line Move: ' + games.length + ' upcoming NBA games, ' + games.filter(g => g.bet).length + ' with a 1.5+ pt predicted move' + (dry ? ' (dry run)' : ' -> line-move-picks.json'));
  for (const g of games) console.log('  ' + g.kickoff + ' ' + g.game.padEnd(10) + ' open ' + g.open_total + ' now ' + g.now_total + '  predicted ' + (g.predicted_move > 0 ? '+' : '') + g.predicted_move + '  ' + g.action);
  return out;
}
if (require.main === module) run({ dry: process.argv.includes('--dry-run') });
module.exports = { predict, factors, run };
