#!/usr/bin/env node
// Node wrapper around js/core/halftime-projection.js + walk-forward
// bucket fitting (adj from prior seasons only, no leakage).
// CLI: node model/intra-game/halftime-projection.js <halfTotal> <halfMarginHome> [pregameTotal] [pregameSpreadHome]
'use strict';
const HP = require('../../js/core/halftime-projection.js');
function fitBuckets(rows) { // rows: {half_total, half_margin_abs, second_half_total}
  const agg = {};
  for (const r of rows) {
    const b = HP.bucket(Math.abs(r.half_margin_abs)).label;
    const a = agg[b] = agg[b] || { n: 0, d: 0 };
    a.n++; a.d += r.second_half_total - r.half_total;
  }
  const adj = {};
  for (const k of Object.keys(agg)) adj[k] = agg[k].n >= 50 ? agg[k].d / agg[k].n : null;
  return adj;
}
if (require.main === module) {
  const [halfTotal, halfMarginHome, pregameTotal, pregameSpreadHome] =
    process.argv.slice(2).map(Number);
  if (!isFinite(halfTotal)) {
    console.log('usage: node model/intra-game/halftime-projection.js <halfTotal> <halfMarginHome> [pregameTotal] [pregameSpreadHome]');
    process.exit(1);
  }
  console.log(JSON.stringify(HP.project({ halfTotal, halfMarginHome: halfMarginHome || 0,
    pregameTotal: isFinite(pregameTotal) ? pregameTotal : null,
    pregameSpreadHome: isFinite(pregameSpreadHome) ? pregameSpreadHome : null }), null, 2));
}
module.exports = { ...HP, fitBuckets };
