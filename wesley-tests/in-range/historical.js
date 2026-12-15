// In-Range historical distribution — how often the final total lands
// inside +/-X of the listed total, and the breakeven combined price.
//
// Run from repo root:
//   node wesley-tests/in-range/historical.js
// Options:
//   --no-write        print only; do not write historical.csv/.json
//   --out <dir>       write graph data to <dir> instead of this folder
//   --help            show this help
//
// Series (diff = actual total - listed total):
//   closing_all       data/clean/nba/games.csv total_line, all seasons
//   closing_same_book data/clean/nba/open_lines.csv total_close joined to
//                     games.csv (same-book, Betfair excluded, sane lines)
//   opening_same_book same join, total_open
//   opening_features  model/nn-aspects/features.csv target
//                     (= total_points - total_open, 2023+)
//
// Availability: closing lines every year 2016-2026 (games.csv);
// opening lines only 2023+ (open_lines.csv / features.csv) — no
// opening data exists before 2023, so those years cannot be shown.
//
// For X = 1..25, overall and PER YEAR (full X table each year):
// n, mean, SD, median, MAE, P(inside +/-X), P(outside),
// breakeven combined = 100% + P(inside)
// (pre-fee, equal contracts: payout 2 inside, 1 outside, so expected
// payout per pair = 1 + P(inside)), plus the Normal(mean, SD) inside
// probability for comparison.
//
// IMPORTANT: this is a distribution study, NOT a price backtest. We have
// no historical alternate-total prices (Over listed-X / Under listed+X
// quotes), so historical EV/profit cannot be computed. Breakeven here is
// the quoted combined a forward price must beat (after fees) to have edge.
// Paper forward test only.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');
const OPEN = path.join(ROOT, 'data', 'clean', 'nba', 'open_lines.csv');
const FEATURES = path.join(ROOT, 'model', 'nn-aspects', 'features.csv');
const X_MAX = 25;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(fs.readFileSync(__filename, 'utf8')
    .split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
  process.exit(0);
}
const noWrite = args.includes('--no-write');
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 && args[outIdx + 1]
  ? path.resolve(args[outIdx + 1]) : __dirname;

// Minimal CSV reader (quoted fields, commas/newlines inside quotes).
function readCsv(file) {
  if (!fs.existsSync(file)) { console.warn('missing: ' + file); return []; }
  const text = fs.readFileSync(file, 'utf8');
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const head = rows[0];
  return rows.slice(1).map(cells => {
    const o = {}; head.forEach((h, i) => { o[h] = cells[i]; }); return o;
  });
}
const num = v => {
  const n = Number(v);
  return v !== '' && v != null && isFinite(n) ? n : null;
};
const erf = z => {
  const s = z < 0 ? -1 : 1; z = Math.abs(z);
  const t = 1 / (1 + 0.3275911 * z);
  return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t
    - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z));
};
const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
const round = (v, d) => v == null ? null : +v.toFixed(d == null ? 6 : d);

function summarize(diffs) {
  const n = diffs.length;
  if (!n) return null;
  const mean = diffs.reduce((a, x) => a + x, 0) / n;
  const sd = n > 1
    ? Math.sqrt(diffs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  const s = [...diffs].sort((a, b) => a - b);
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const mae = diffs.reduce((a, x) => a + Math.abs(x), 0) / n;
  const byX = [];
  for (let x = 1; x <= X_MAX; x++) {
    const inside = diffs.filter(d => Math.abs(d) <= x).length;
    const pIn = inside / n;
    const pNormal = sd > 0
      ? normCdf((x - mean) / sd) - normCdf((-x - mean) / sd) : null;
    byX.push({
      x, inside_n: inside, outside_n: n - inside,
      p_inside: round(pIn), p_outside: round(1 - pIn),
      breakeven_combined_pct: round(100 * (1 + pIn), 2),
      p_inside_normal: round(pNormal),
      empirical_minus_normal_pts: pNormal == null ? null
        : round(100 * (pIn - pNormal), 2),
    });
  }
  return {
    n, mean: round(mean, 3), sd: round(sd, 3), median: round(median, 2),
    mae: round(mae, 3), by_x: byX,
  };
}

function seriesResult(label, rows) {
  // rows: [{season, diff}]
  const seasons = [...new Set(rows.map(r => r.season).filter(s => s != null))]
    .sort((a, b) => a - b);
  return {
    label,
    overall: summarize(rows.map(r => r.diff)),
    by_season: seasons.map(season => ({
      season,
      ...summarize(rows.filter(r => r.season === season).map(r => r.diff)),
    })).filter(s => s.n),
  };
}

// --- load series ---
const games = readCsv(GAMES);
const gameById = new Map(games.map(g => [g.game_id, g]));

const closingAll = games
  .filter(g => g.completed === 'true')
  .map(g => {
    const tp = num(g.total_points), tl = num(g.total_line);
    return tp == null || tl == null
      ? null : { season: num(g.season), diff: tp - tl };
  }).filter(Boolean);

const byGame = new Map();
for (const o of readCsv(OPEN)) {
  if (/betfair/i.test(o.book || '')) continue;
  const to = num(o.total_open), tc = num(o.total_close);
  if (to == null || tc == null || Math.abs(to - tc) > 10 || to < 150) continue;
  byGame.set(o.game_id, { season: num(o.season), to, tc });
}
const openingSameBook = [], closingSameBook = [];
for (const [id, o] of byGame) {
  const g = gameById.get(id);
  if (!g || g.completed !== 'true') continue;
  const tp = num(g.total_points);
  if (tp == null) continue;
  openingSameBook.push({ season: o.season, diff: tp - o.to });
  closingSameBook.push({ season: o.season, diff: tp - o.tc });
}

const openingFeatures = readCsv(FEATURES)
  .map(r => {
    const t = num(r.target);
    return t == null ? null : { season: num(r.season), diff: t };
  }).filter(Boolean);

const yearsOf = rows => [...new Set(rows.map(r => r.season).filter(s => s != null))]
  .sort((a, b) => a - b);
const result = {
  generated_at: new Date().toISOString(),
  availability: {
    closing_years: yearsOf(closingAll),
    opening_years: yearsOf(openingSameBook),
    note: 'Closing lines available every year 2016-2026. Opening ' +
      'lines only 2023+ in our data; earlier opening years do not exist.',
  },
  note: 'Distribution only. No historical alternate-total prices exist, ' +
    'so this cannot backtest In-Range EV/profit. Breakeven combined ' +
    '= 100% + P(inside), pre-fee, equal contracts.',
  x_range: [1, X_MAX],
  series: {
    closing_all: seriesResult('Closing total, all seasons (games.csv total_line)', closingAll),
    closing_same_book: seriesResult('Closing total, same-book sample (open_lines.csv)', closingSameBook),
    opening_same_book: seriesResult('Opening total, same-book sample (open_lines.csv)', openingSameBook),
    opening_features: seriesResult('Opening total, features.csv target (2023+)', openingFeatures),
  },
};

// --- console report ---
const pct = v => v == null ? 'n/a' : (v * 100).toFixed(1) + '%';
const f2 = v => (v >= 0 ? '+' : '') + v.toFixed(2);
function printXTable(g, indent) {
  console.log(indent + 'X   P(inside)  P(outside)  breakeven combined  Normal P(inside)');
  for (const r of g.by_x)
    console.log(indent + `${String(r.x).padStart(3)}   ${pct(r.p_inside).padStart(8)}` +
      `  ${pct(r.p_outside).padStart(9)}  ${r.breakeven_combined_pct.toFixed(1).padStart(16)}%` +
      `  ${pct(r.p_inside_normal).padStart(15)}`);
}
function printSeries(key, perYear) {
  const s = result.series[key];
  console.log('\n' + s.label);
  if (!s.overall) { console.log('  no rows'); return; }
  const o = s.overall;
  console.log(`  OVERALL n=${o.n}  mean=${f2(o.mean)}  SD=${o.sd.toFixed(2)}` +
    `  median=${f2(o.median)}  MAE=${o.mae.toFixed(2)}`);
  printXTable(o, '  ');
  for (const ss of s.by_season) {
    console.log(`\n  ${ss.season}  n=${ss.n}  mean=${f2(ss.mean)}` +
      `  SD=${ss.sd.toFixed(2)}  median=${f2(ss.median)}  MAE=${ss.mae.toFixed(2)}`);
    if (perYear) printXTable(ss, '    ');
    else console.log(`    inside±4=${pct(ss.by_x[3].p_inside)}` +
      `  inside±10=${pct(ss.by_x[9].p_inside)}` +
      `  breakeven±10=${ss.by_x[9].breakeven_combined_pct.toFixed(1)}%`);
  }
}
console.log('In-Range historical: P(final total inside +/-X of listed total)');
console.log('Breakeven combined = 100% + P(inside), pre-fee. A forward quote');
console.log('must beat it after fees to have edge. No historical alternate');
console.log('prices exist, so EV cannot be backtested — distribution only.');
console.log('Availability: closing ' +
  result.availability.closing_years.join(', ') +
  '; opening only ' + result.availability.opening_years.join(', ') +
  ' (no opening data before 2023).');
// Primary: closing every year + opening every available year, each
// with its full per-year X table. Same-book/features series are
// cross-checks (summary per year; full tables in CSV/JSON).
printSeries('closing_all', true);
printSeries('opening_same_book', true);
printSeries('closing_same_book', false);
printSeries('opening_features', false);

// --- graph data outputs ---
if (!noWrite) {
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, 'historical.json');
  fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2) + '\n');
  const lines = ['series,season,n,mean,sd,median,mae,x,inside_n,outside_n,' +
    'p_inside,p_outside,breakeven_combined_pct,p_inside_normal,' +
    'empirical_minus_normal_pts'];
  for (const [key, s] of Object.entries(result.series)) {
    const groups = [{ season: 'ALL', ...s.overall }, ...s.by_season];
    for (const g of groups) {
      if (!g || !g.by_x) continue;
      for (const r of g.by_x)
        lines.push([key, g.season, g.n, g.mean, g.sd, g.median, g.mae,
          r.x, r.inside_n, r.outside_n, r.p_inside, r.p_outside,
          r.breakeven_combined_pct, r.p_inside_normal,
          r.empirical_minus_normal_pts].join(','));
    }
  }
  const csvPath = path.join(outDir, 'historical.csv');
  fs.writeFileSync(csvPath, lines.join('\n') + '\n');
  console.log('\nWrote graph data:\n  ' + csvPath + '\n  ' + jsonPath);
}
