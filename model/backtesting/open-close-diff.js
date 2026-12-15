// Opening vs closing line movement: how different are they?
// Run: node model/backtesting/open-close-diff.js
// Sources: data/clean/nba/open_lines.csv (same-book open/close, Betfair
// excluded, same sanity filters as build-features.js) joined to
// data/clean/nba/games.csv for actual total/margin.
// move_total  = total_close  - total_open   (+ = market moved total up)
// move_spread = spread_close - spread_open  (home spread; - = home steamed)
// actual diff = total_points - total_open   (what opening total missed by)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');

function readCsv(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map(l => {
    const c = l.split(','), o = {};
    head.forEach((h, i) => { o[h] = c[i]; });
    return o;
  });
}
const num = v => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };

const games = new Map(readCsv(GAMES).map(g => [g.game_id, g]));
const byGame = new Map(); // last same-book row wins, as in build-features.js
for (const o of readCsv(OPEN)) {
  if (/betfair/i.test(o.book || '')) continue;
  const to = num(o.total_open), tc = num(o.total_close);
  const so = num(o.spread_open), sc = num(o.spread_close);
  if (to == null || tc == null || Math.abs(to - tc) > 10 || to < 150) continue;
  byGame.set(o.game_id, { season: num(o.season), to, tc, so, sc });
}
const rows = [];
for (const [id, o] of byGame) {
  const g = games.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points), mh = num(g.margin_home);
  rows.push({
    season: o.season,
    moveTotal: o.tc - o.to,
    moveSpread: o.so != null && o.sc != null ? o.sc - o.so : null,
    actualDiff: tp != null ? tp - o.to : null,
    // home cover vs opening spread: margin + spread_open > 0
    coverDiff: mh != null && o.so != null ? mh + o.so : null,
  });
}

function stats(xs) {
  xs = xs.filter(x => x != null && isFinite(x));
  const n = xs.length; if (!n) return null;
  const mean = xs.reduce((a, x) => a + x, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  const s = [...xs].sort((a, b) => a - b);
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const mae = xs.reduce((a, x) => a + Math.abs(x), 0) / n;
  const moved = xs.filter(x => x !== 0).length / n * 100;
  const up = xs.filter(x => x > 0).length / n * 100;
  const down = xs.filter(x => x < 0).length / n * 100;
  return { n, mean, sd, median, mae, moved, up, down };
}
function corr(pairs) {
  pairs = pairs.filter(([a, b]) => a != null && b != null && isFinite(a) && isFinite(b));
  const n = pairs.length; if (n < 3) return { n, r: null };
  const ma = pairs.reduce((a, p) => a + p[0], 0) / n;
  const mb = pairs.reduce((a, p) => a + p[1], 0) / n;
  let numr = 0, da = 0, db = 0;
  for (const [a, b] of pairs) { numr += (a - ma) * (b - mb); da += (a - ma) ** 2; db += (b - mb) ** 2; }
  return { n, r: da && db ? numr / Math.sqrt(da * db) : null };
}
const f2 = v => (v >= 0 ? '+' : '') + v.toFixed(2);
function row(label, st) {
  if (!st) return label + ': no rows';
  return `${label.padEnd(26)} n=${String(st.n).padStart(5)}  mean=${f2(st.mean)}  SD=${st.sd.toFixed(2)}` +
    `  median=${f2(st.median)}  MAE=${st.mae.toFixed(2)}  moved=${st.moved.toFixed(1)}%` +
    `  up=${st.up.toFixed(1)}%  down=${st.down.toFixed(1)}%`;
}
const seasons = [...new Set(rows.map(r => r.season))].sort((a, b) => a - b);

console.log('Closing - opening line movement (points), same-book, Betfair excluded');
console.log('Total: + = close higher than open. Spread: home spread, - = home steamed.\n');
console.log('TOTAL move (total_close - total_open):');
console.log(row('OVERALL', stats(rows.map(r => r.moveTotal))));
for (const s of seasons)
  console.log(row('  season ' + s, stats(rows.filter(r => r.season === s).map(r => r.moveTotal))));
console.log('\nSPREAD move (spread_close - spread_open, home):');
console.log(row('OVERALL', stats(rows.map(r => r.moveSpread))));
for (const s of seasons)
  console.log(row('  season ' + s, stats(rows.filter(r => r.season === s).map(r => r.moveSpread))));

const cT = corr(rows.map(r => [r.moveTotal, r.actualDiff]));
const cS = corr(rows.map(r => [r.moveSpread, r.coverDiff]));
console.log('\nDoes the move predict the result? (correlation, descriptive)');
console.log(`corr(total move, actual - opening total)  n=${cT.n}  r=${cT.r == null ? 'n/a' : cT.r.toFixed(3)}`);
console.log(`corr(spread move, home cover margin vs open) n=${cS.n}  r=${cS.r == null ? 'n/a' : cS.r.toFixed(3)}`);
console.log('r near 0 = move is noise vs result; |r| large = closing line knew something.');
for (const thr of [1, 2, 3]) {
  const big = rows.filter(r => Math.abs(r.moveTotal) >= thr && r.actualDiff !== 0 && r.actualDiff != null);
  const wins = big.filter(r => Math.sign(r.actualDiff) === Math.sign(r.moveTotal)).length;
  console.log(`|total move|>=${thr}: n=${big.length}, actual went move direction ${big.length ? (wins / big.length * 100).toFixed(1) : 'n/a'}%`);
}
