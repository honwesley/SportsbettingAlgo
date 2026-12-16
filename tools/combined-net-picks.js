#!/usr/bin/env node
// Combined Net daily picks (paper only): one neural network over every hypothesis factor + Strength of Teams context
// (model/combined/models/combined-net.json, fit by model/combined/combined-net.js). Writes combined-net-picks.json at
// the site root for the Mod picks card. The individual models are unchanged and still have their own picks.
//   cd ~/Documents/SportbettingAlgo
//   node model/ingest/espn-odds.js --sport nba --from 2026 && node model/build/nba.js && node model/features/nba.js
//   node tools/combined-net-picks.js          (add --dry-run to print only)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const L = require('../model/combined/lib.js'), { inputs } = require('../model/combined/net-inputs.js');
const PN = require('./paper-nba.js'), Pregame = require('./pregame-lines.js');
const MODEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'model/combined/models/combined-net.json'), 'utf8'));
const LEAN = 2;
const num = v => { const x = Number(String(v ?? '').replace('−', '-')); return v == null || v === '' || !isFinite(x) ? null : x; };

function run({ dry = false } = {}) {
  const latest = new Map();
  for (const r of Pregame.readRows(path.join(ROOT, 'PregameOdds')).filter(r => r.sp === 'nba' && Date.parse(r.t) < Date.parse(r.kickoff) && num(r.tot) != null))
    latest.set(String(r.gid), r);
  const state = L.loadGames().state, games = [];
  for (const p of PN.upcoming()) {
    if (Date.parse(p.game.kickoff_utc) < Date.now() - 3 * 36e5) continue;
    const now = latest.get(String(p.row.gid)), open = p.game.total_line, total = now ? num(now.tot) : open, spread = now && num(now.sp_h) != null ? num(now.sp_h) : p.game.spread_home;
    const x = { ...p.x, eff_total_gap: (p.x.eff_total_gap || 0) + open - total }; // efficiency gap vs the CURRENT total
    const c = L.context(state, p.game.season, p.game.home_team, p.game.away_team, p.game.kickoff_utc);
    const row = { x, post: 0, close: total, spread, ...c };
    const lean = L.mean(MODEL.nets.map(n => L.mlpPredict(n, inputs(row))));
    const side = lean >= LEAN ? 'over' : lean <= -LEAN ? 'under' : null;
    games.push({ gid: String(p.row.gid), game: p.game.away_team + ' @ ' + p.game.home_team, kickoff: p.game.kickoff_utc, total, spread_home: spread,
      lean: Math.round(lean * 100) / 100, model_total: Math.round((total + lean) * 10) / 10, side, bet: !!side,
      tiers: (c.tierH || '-') + ' vs ' + (c.tierA || '-'), action: side ? side.toUpperCase() + ' ' + total + ' (lean ' + (lean > 0 ? '+' : '') + lean.toFixed(1) + ')' : 'PASS (lean under ' + LEAN + ' pts)' });
  }
  games.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const out = { generated: new Date().toISOString(), strategy: 'Combined Net', paperOnly: true, model: 'model/combined/models/combined-net.json', threshold: LEAN, backtest: MODEL.backtest, games };
  if (!dry) fs.writeFileSync(path.join(ROOT, 'combined-net-picks.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('Combined Net: ' + games.length + ' upcoming NBA games, ' + games.filter(g => g.bet).length + ' with a 2+ pt lean' + (dry ? ' (dry run)' : ' -> combined-net-picks.json'));
  for (const g of games) console.log('  ' + g.kickoff + ' ' + g.game.padEnd(10) + ' total ' + g.total + '  lean ' + (g.lean > 0 ? '+' : '') + g.lean + '  ' + g.action);
  return out;
}
if (require.main === module) run({ dry: process.argv.includes('--dry-run') });
module.exports = { run };
