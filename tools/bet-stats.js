#!/usr/bin/env node
// Print the numbers from a Sports Algo bet file (sports-algo-bets.json, see documentation/BETS_FORMAT.md).
// Usage: node tools/bet-stats.js [path/to/Logs or a bet file; default Logs] [--league nhl]
const fs = require('fs');
const path = require('path');
const { BT } = require(path.join(__dirname, '..', 'js', 'core', 'bets.js'));

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'Logs');
const li = args.indexOf('--league');
const league = li >= 0 ? args[li + 1] : null;

let data;
// a profile folder (Logs: bets-open.json, bets-settled.json and the rest), or one bet file
try {
  if (fs.statSync(file).isDirectory()) {
    const F = {};for (const n of Object.values(BT.FOLDER)) { try { F[n] = JSON.parse(fs.readFileSync(path.join(file, n), 'utf8')); } catch (e) {} }
    const o = BT.fromFolder(F);data = BT.fromFile(o || fs.readFileSync(path.join(file, BT.FILE), 'utf8'));
  } else data = BT.fromFile(fs.readFileSync(file, 'utf8'));
}
catch (e) { console.error(`Can't read ${file}: ${e.message}`); process.exit(1); }

const bets = league ? data.bets.filter(b => b.sp === league) : data.bets;
const S = BT.stats(bets);
const pct = v => (isFinite(v) ? (v * 100).toFixed(1) + '%' : '—');
const usd = v => (isFinite(v) ? (v < 0 ? '-$' : '$') + Math.abs(v).toFixed(2) : '—');
const pts = v => (isFinite(v) ? (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + ' pts' : '—');

console.log(`${file}${league ? ` (${league})` : ''}`);
console.log(`Bets          ${S.bets} (${S.open} open, ${S.settled} settled)`);
console.log(`Record        ${S.wins}-${S.losses}${S.pushes ? '-' + S.pushes : ''}${S.voids ? `, ${S.voids} void` : ''}`);
console.log(`Win rate      ${pct(S.win_rate)} (break-even at these prices ${pct(S.break_even_win_rate)})`);
console.log(`P&L           ${usd(S.profit)} on ${usd(S.staked)} staked, ROI ${pct(S.roi)}`);
console.log(`Reward:Risk   ${isFinite(S.avg_reward_to_risk) ? S.avg_reward_to_risk.toFixed(2) + ' : 1' : '—'}, profit factor ${isFinite(S.profit_factor) ? S.profit_factor.toFixed(2) : S.profit_factor === Infinity ? '∞' : '—'}`);
console.log(`Model expected ${usd(S.expected_profit)} (actual minus expected ${usd(S.profit - S.expected_profit)})`);
console.log(`Max drawdown  ${usd(S.max_drawdown)}`);
console.log(`Avg edge      ${pts(S.avg_edge)}`);
console.log(`Beat market   ${pct(S.beat_market_rate)} (avg move ${pts(S.avg_market_move)})`);
const C = BT.calibration(bets);
if (C.length) {
  console.log('\nModel said   Bets  Model avg  Won');
  for (const c of C) console.log(`${c.name.padEnd(12)} ${String(c.n).padStart(4)}  ${pct(c.model).padStart(9)}  ${pct(c.actual).padStart(6)}`);
}
