#!/usr/bin/env node
// Live fair total calculator (Wesley runs this; Muse interprets output).
//
// Examples:
//   node model/intra-game/live-fair-total.js --closing 200 --q1 60 --live 225 --margin 0
//   node model/intra-game/live-fair-total.js --closing 224.5 --q1 58 --q2 61 --live 232.5 --margin 12 --spread -6.5
//   node model/intra-game/live-fair-total.js --closing 224.5 --q1 58 --q2 61 --q3 55 --live 230.5 --margin 4 --spread -6.5
//
// Quarter pace is primary: pace_q1..pace_q4 vs closing_total/4.
// Half pace is aggregate only: pace_1h=pace_q1+pace_q2, pace_2h=pace_q3+pace_q4.
'use strict';
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) args[a.slice(2)] = process.argv[++i];
}
function n(name) { return args[name] == null ? NaN : Number(args[name]); }
const signed = (x, d = 2) => Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : 'n/a';
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d) : 'n/a';
try {
  const r = fairLiveTotal({
    closingTotal: n('closing'),
    q1Total: n('q1'), q2Total: n('q2'), q3Total: n('q3'),
    margin: n('margin'), spreadHome: n('spread'), liveTotal: n('live'),
  });
  console.log('QUARTER PACE LIVE FAIR TOTAL');
  console.log('stage: ' + r.stage + '  closing total: ' + fmt(r.closingTotal, 1));
  console.log('banked points: ' + fmt(r.banked, 1));
  console.log('pace_q1=' + signed(r.paceQ1) + ' pace_q2=' + signed(r.paceQ2) +
    ' pace_q3=' + signed(r.paceQ3) + ' pace_1h=' + signed(r.pace1H));
  console.log('base expected remaining: ' + fmt(r.baseRemaining));
  if (r.adjustments.length) {
    console.log('feature adjustments before shrink:');
    for (const a of r.adjustments) console.log('  ' + a.label.padEnd(28) + signed(a.value));
  }
  console.log('feature adjustment after 50% shrink/cap: ' + signed(r.featureAdjustment));
  console.log('expected remaining: ' + fmt(r.expectedRemaining));
  console.log('FAIR_TOTAL=' + fmt(r.fairTotal));
  if (Number.isFinite(r.liveTotal)) {
    console.log('live total: ' + fmt(r.liveTotal, 1));
    console.log('market implied remaining: ' + fmt(r.marketImpliedRemaining));
    console.log('EDGE_POINTS=' + signed(r.edgePoints));
    console.log('over prob=' + fmt(100 * r.overProb, 1) + '%  under prob=' + fmt(100 * r.underProb, 1) +
      '%  residual SD=' + fmt(r.residualSd, 1));
    console.log('VERDICT=' + r.verdict);
  }
  console.log('Paper only: live edge still needs recorder prices and forward proof.');
} catch (e) {
  console.error(e.message);
  console.error('Usage: node model/intra-game/live-fair-total.js --closing 200 --q1 60 --live 225 --margin 0');
  process.exit(1);
}
