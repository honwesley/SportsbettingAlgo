#!/usr/bin/env node
// Interactive Quarter Pace logger (Mac only). Wesley runs this at quarter breaks;
// it calculates fair total and appends to forward-log-2026-12-15.md + CSV.
'use strict';
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(resolve => rl.question(q, a => resolve(a.trim())));
const num = x => x === '' ? NaN : Number(x);
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d) : '';
const signed = (x, d = 2) => Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : '';
(async () => {
  console.log('QUARTER PACE LOGGER — paper only');
  console.log('Leave blank for unknown optional fields. Ctrl+C to stop.');
  const game = await ask('Game (SA@CLE / DEN@POR): ');
  const stage = await ask('Stage (endQ1 / halftime / endQ3): ');
  const closing = num(await ask('Closing total: '));
  const q1 = num(await ask('Q1 total points: '));
  const q2 = num(await ask('Q2 total points (blank if endQ1): '));
  const q3 = num(await ask('Q3 total points (blank unless endQ3): '));
  const margin = num(await ask('Current margin abs: '));
  const spread = num(await ask('Spread home (optional): '));
  const live = num(await ask('Live total line: '));
  const overPrice = num(await ask('Robinhood Over %: '));
  const underPrice = num(await ask('Robinhood Under %: '));
  const r = fairLiveTotal({ closingTotal: closing, q1Total: q1, q2Total: q2, q3Total: q3, margin, spreadHome: spread, liveTotal: live });
  const threshold = r.stage === 'afterQ1' ? 7 : r.stage === 'halftime' ? 5 : 4;
  const side = r.edgePoints >= threshold ? 'OVER' : r.edgePoints <= -threshold ? 'UNDER' : 'PASS';
  const price = side === 'OVER' ? overPrice : side === 'UNDER' ? underPrice : NaN;
  const priceOk = side === 'PASS' ? false : Number.isFinite(price) && price <= 80;
  const verdict = side === 'PASS' ? 'PASS' : priceOk ? side + ' PAPER' : side + ' LEAN BUT PRICE FAIL';
  const now = new Date().toISOString();
  const lines = [
    '',
    '### Logged ' + now + ' — ' + game + ' ' + stage,
    '- Closing total: ' + fmt(closing, 1),
    '- Q1/Q2/Q3 totals: ' + [q1, q2, q3].map(x => fmt(x, 0)).join(' / '),
    '- Margin: ' + fmt(margin, 0) + '  Spread home: ' + fmt(spread, 1),
    '- Live total: ' + fmt(live, 1) + '  Over %: ' + fmt(overPrice, 1) + '  Under %: ' + fmt(underPrice, 1),
    '- Banked: ' + fmt(r.banked, 0) + '  pace_q1=' + signed(r.paceQ1) + ' pace_q2=' + signed(r.paceQ2) + ' pace_q3=' + signed(r.paceQ3) + ' pace_1h=' + signed(r.pace1H),
    '- Expected remaining: ' + fmt(r.expectedRemaining) + '  Market remaining: ' + fmt(r.marketImpliedRemaining),
    '- Fair total: ' + fmt(r.fairTotal) + '  Edge points: ' + signed(r.edgePoints),
    '- Over prob: ' + fmt(100 * r.overProb, 1) + '%  Under prob: ' + fmt(100 * r.underProb, 1) + '%',
    '- Verdict: ' + verdict,
  ];
  const mdPath = path.join(__dirname, 'forward-log-2026-12-15.md');
  fs.appendFileSync(mdPath, lines.join('\n') + '\n');
  const csvPath = path.join(__dirname, 'forward-log-2026-12-15.csv');
  if (!fs.existsSync(csvPath)) fs.writeFileSync(csvPath, 'timestamp,game,stage,closing,q1,q2,q3,margin,spread,live,over_price,under_price,banked,pace_q1,pace_q2,pace_q3,pace_1h,expected_remaining,market_remaining,fair_total,edge_points,over_prob,under_prob,verdict\n');
  fs.appendFileSync(csvPath, [now, game, stage, closing, q1, q2, q3, margin, spread, live, overPrice, underPrice, r.banked, fmt(r.paceQ1), fmt(r.paceQ2), fmt(r.paceQ3), fmt(r.pace1H), fmt(r.expectedRemaining), fmt(r.marketImpliedRemaining), fmt(r.fairTotal), fmt(r.edgePoints), fmt(100 * r.overProb, 1), fmt(100 * r.underProb, 1), verdict].join(',') + '\n');
  console.log(lines.join('\n'));
  console.log('\nLogged to model/intra-game/forward-log-2026-12-15.md and .csv');
  rl.close();
})().catch(e => { console.error(e.message); rl.close(); process.exit(1); });
