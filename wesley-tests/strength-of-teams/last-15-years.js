// Strength of Teams: last 15 years of closing totals.
// Wesley asked for true % based on the last 15 years, not the last 5 seasons.
// Exact tier logic reused from historical.js:
//   top = pregame rank 1-8, middle = 9-22, bottom/under = 23-30
//   rank by current-season win% BEFORE tip, both teams >= 10 games
//   records/ranks use only prior games (no leakage), records update after
//   total_diff = actual total_points - closing total_line
// Run: node wesley-tests/strength-of-teams/last-15-years.js
// Prints top-vs-top Under, bottom-home-vs-top Over, top-home-vs-bottom Over:
// n, hits, pushes, hit%, mean total_diff, by-season breakdown, suggested
// true% and price caps (breakeven quoted = true% - 2 Gold fees,
// paper take = breakeven - 2). Paper only. Does not edit model.js/page.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const GAMES = path.join(ROOT, 'data', 'clean', 'nba', 'games.csv');
const MIN_GAMES = 10;
const YEARS = 15;

function readCsv(file) {
  if (!fs.existsSync(file)) { console.error('missing ' + file); process.exit(1); }
  const text = fs.readFileSync(file, 'utf8'), rows = [];
  let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { f += '"'; i++; }
      else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); f = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  if (!rows.length) return [];
  const h = rows[0];
  return rows.slice(1).map(cells => { const o = {}; h.forEach((k, i) => o[k] = cells[i]); return o; });
}
const num = v => { const n = Number(v); return v !== '' && v != null && isFinite(n) ? n : null; };
const tier = r => r <= 8 ? 'top' : (r >= 23 ? 'bottom' : 'middle');

// --- build pregame rows (same logic as historical.js) ---
const games = readCsv(GAMES).filter(g => g.completed === 'true')
  .sort((a, b) => String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)));
const rec = new Map(); // season|team -> {w,l}
const rows = [];
for (const g of games) {
  const season = num(g.season), home = g.home_team, away = g.away_team;
  const key = t => season + '|' + t;
  const rh = rec.get(key(home)) || { w: 0, l: 0 }, ra = rec.get(key(away)) || { w: 0, l: 0 };
  const gh = rh.w + rh.l, ga = ra.w + ra.l;
  let rankH = null, rankA = null;
  if (gh >= MIN_GAMES && ga >= MIN_GAMES) {
    const table = [];
    for (const [k, v] of rec) {
      const [s, t] = k.split('|'); if (+s !== season) continue;
      const gp = v.w + v.l; if (gp >= MIN_GAMES) table.push({ t, wp: v.w / gp, w: v.w });
    }
    table.sort((x, y) => y.wp - x.wp || y.w - x.w || x.t.localeCompare(y.t));
    rankH = table.findIndex(x => x.t === home) + 1 || null;
    rankA = table.findIndex(x => x.t === away) + 1 || null;
  }
  const hs = num(g.home_score), as = num(g.away_score);
  const tl = num(g.total_line), tp = num(g.total_points);
  if (rankH && rankA && hs != null && as != null && tl != null && tp != null) {
    rows.push({
      season, date: g.kickoff_utc, home, away,
      combo: tier(rankH) + '_' + tier(rankA),
      rank_home: rankH, rank_away: rankA,
      total_line: tl, total_points: tp, total_diff: tp - tl,
    });
  }
  // update AFTER (no leakage)
  const upd = (t, won) => {
    const r = rec.get(key(t)) || { w: 0, l: 0 };
    won ? r.w++ : r.l++; rec.set(key(t), r);
  };
  if (hs != null && as != null) { upd(home, hs > as); upd(away, as > hs); }
}

// --- season window: last 15 season labels actually in the data ---
const allSeasons = [...new Set(games.map(g => num(g.season)).filter(s => s != null))].sort((a, b) => a - b);
const windowSeasons = allSeasons.slice(-YEARS);
const inWindow = new Set(windowSeasons);
// Latest season is partial if its last completed game is before June of that
// season label year (season ends in June; Dec games = season in progress).
const latest = allSeasons[allSeasons.length - 1];
const latestDates = games.filter(g => num(g.season) === latest).map(g => String(g.kickoff_utc)).sort();
const latestLast = latestDates[latestDates.length - 1] || '';
const latestPartial = latestLast.slice(0, 4) < String(latest) || +latestLast.slice(5, 7) < 6;
const completeSeasons = windowSeasons.filter(s => !(latestPartial && s === latest));

console.log('Strength of Teams — last ' + YEARS + ' years of closing totals');
console.log('Data seasons available: ' + allSeasons[0] + '-' + latest +
  ' (' + allSeasons.length + ' seasons in games.csv)');
if (allSeasons.length < YEARS) {
  console.log('NOTE: data only starts in ' + allSeasons[0] + ', so "last 15 years" = all ' +
    allSeasons.length + ' seasons available: ' + windowSeasons.join(', '));
} else {
  console.log('Window seasons: ' + windowSeasons.join(', '));
}
console.log('Latest season ' + latest + (latestPartial
  ? ' looks PARTIAL (last completed game ' + latestLast.slice(0, 10) + '); suggested true% below uses complete seasons only, with incl-current shown too.'
  : ' looks complete.'));
console.log('Tiers: top=rank1-8 middle=9-22 bottom=23-30, pregame win%, both >=' + MIN_GAMES +
  ' games, total_diff=actual-closing. Paper only.\n');

const SCENARIOS = [
  { combo: 'top_top', side: 'Under', label: 'Top vs top -> Under', hit: d => d < 0 },
  { combo: 'bottom_top', side: 'Over', label: 'Bottom home vs top -> Over', hit: d => d > 0 },
  { combo: 'top_bottom', side: 'Over', label: 'Top home vs bottom -> Over', hit: d => d > 0 },
];

function summarize(list, hitFn) {
  const n = list.length;
  const hits = list.filter(r => hitFn(r.total_diff)).length;
  const pushes = list.filter(r => r.total_diff === 0).length;
  const mean = n ? list.reduce((s, r) => s + r.total_diff, 0) / n : null;
  return {
    n, hits, pushes,
    hitPct: n ? 100 * hits / n : null,                       // strict, pushes in n (matches prior 52.0%)
    decidedPct: n - pushes ? 100 * hits / (n - pushes) : null,
    mean,
  };
}
const fmt = (v, d = 1) => v == null ? 'n/a' : v.toFixed(d);
const signed = v => v == null ? 'n/a' : (v >= 0 ? '+' : '') + v.toFixed(2);

for (const sc of SCENARIOS) {
  const all = rows.filter(r => r.combo === sc.combo && inWindow.has(r.season));
  const complete = all.filter(r => completeSeasons.includes(r.season));
  const a = summarize(all, sc.hit), c = summarize(complete, sc.hit);
  console.log('=== ' + sc.label + ' (' + sc.combo + ') ===');
  console.log(' ALL window seasons:      n=' + a.n + ' hits=' + a.hits + ' pushes=' + a.pushes +
    ' hit%=' + fmt(a.hitPct) + '% decided%=' + fmt(a.decidedPct) + '% mean total_diff=' + signed(a.mean));
  console.log(' COMPLETE seasons only:   n=' + c.n + ' hits=' + c.hits + ' pushes=' + c.pushes +
    ' hit%=' + fmt(c.hitPct) + '% decided%=' + fmt(c.decidedPct) + '% mean total_diff=' + signed(c.mean));
  console.log(' By season:');
  for (const s of windowSeasons) {
    const v = summarize(all.filter(r => r.season === s), sc.hit);
    if (!v.n) { console.log('  ' + s + ' n=0'); continue; }
    console.log('  ' + s + (latestPartial && s === latest ? ' (partial)' : '') +
      ' n=' + v.n + ' hits=' + v.hits + ' pushes=' + v.pushes +
      ' hit%=' + fmt(v.hitPct) + '% mean total_diff=' + signed(v.mean));
  }
  // Suggested true% = complete-seasons strict hit% (falls back to all if none complete)
  const sug = c.n ? c : a;
  const truePct = sug.hitPct;
  const breakeven = truePct == null ? null : truePct - 2;   // Gold fees ~2c
  const paperTake = breakeven == null ? null : breakeven - 2;
  console.log(' SUGGESTED true%=' + fmt(truePct) + '%  breakeven quoted <=' + fmt(breakeven) +
    'c  paper take <=' + fmt(paperTake) + 'c   (Gold fees: breakeven=true%-2, take=breakeven-2)');
  console.log(' VERDICT ' + sc.combo + ' true_pct=' + fmt(truePct) +
    ' breakeven_c=' + fmt(breakeven) + ' paper_take_c=' + fmt(paperTake) + ' n=' + sug.n + '\n');
}
console.log('Discovery only (D-024): not confirmed. Do not edit model.js/page until Wesley reviews this output.');
