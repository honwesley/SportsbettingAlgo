#!/usr/bin/env node
// Re-test the Quarter Pace signals against REAL Kalshi prices at each quarter break (Wesley 2026-12-17).
//   C = Q3 blowout Under: after Q3, |margin| >= 20 and Q3 scored 8-15 under the close's quarter pace -> Under
//   D = reset-line gap: live line sits 4+ (Q1) / 3+ (half, Q3) above the reset line -> Under; that far below -> Over
// Needs: model/intra-game/kalshi-history/ (node model/intra-game/kalshi-history.js), data/clean/nba/games.csv,
//        model/intra-game/quarters.csv, ESPN summaries (data/raw/espn/nba/<season>/summary/<id>.json.gz) for the
//        wall-clock time of each quarter end.
// Price at a break = the 1-minute candle ending ~90 s after the quarter ended (5 min at halftime), i.e. the settled
// break line. Buying Over = yes ask; buying Under = no ask = 1 - yes bid. Cost includes the Robinhood fee.
//   node model/intra-game/kalshi-backtest.js   -> results/kalshi-backtest.md
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const L = require('../combined/lib.js'), { ok, mean } = L;
const argDir = process.argv.indexOf('--dir'), DRY = process.argv.includes('--dry'); // --dir <folder> --dry: test without writing
const ROOT = path.join(__dirname, '..', '..'), KH = argDir > 0 ? process.argv[argDir + 1] : path.join(__dirname, 'kalshi-history');
const CURVE = require('./models/reset-curve.json');
const KX2ESPN = { GSW: 'GS', NYK: 'NY', SAS: 'SA', NOP: 'NO', UTA: 'UTAH', WAS: 'WSH', PHO: 'PHX', BRK: 'BKN', CHO: 'CHA' };
const MON = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
const fee = p => L.rhFee(p);
const envN = (k, d) => process.env[k] != null ? +process.env[k] : d; // robustness runs: DELAY=120 MAX_SPREAD=0.03
const THR = { 1: 4, 2: 3, 3: 3 }, DELAY = { 1: envN('DELAY', 90), 2: envN('DELAY_HALF', 300), 3: envN('DELAY', 90) }, MAX_SPREAD = envN('MAX_SPREAD', 0.06);

if (!fs.existsSync(KH)) { console.log('No kalshi-history/ yet: run node model/intra-game/kalshi-history.js first.'); process.exit(1); }
const games = L.readCsv(path.join(ROOT, 'data/clean/nba/games.csv')).filter(g => g.completed === 'true');
const quarters = new Map(L.readCsv(path.join(__dirname, 'quarters.csv')).map(q => [q.game_id, q]));
const espnDirs = fs.readdirSync(path.join(ROOT, 'data/raw/espn/nba')).map(s => path.join(ROOT, 'data/raw/espn/nba', s, 'summary'));
function breakTimes(id) {
  for (const d of espnDirs) { const f = path.join(d, id + '.json.gz'); if (!fs.existsSync(f)) continue;
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()), t = {};
    for (const p of j.plays || []) { const m = /End of the (1st|2nd|3rd) Quarter/i.exec(p.text || ''); if (m && p.wallclock) t[{ '1st': 1, '2nd': 2, '3rd': 3 }[m[1]]] = Date.parse(p.wallclock) / 1000; }
    return t; }
  return null;
}
function matchGame(ev) { // KXNBATOTAL-26DEC16LALMIN
  const m = /-(\d\d)([A-Z]{3})(\d\d)([A-Z]+)$/.exec(ev); if (!m) return null;
  const day = Date.UTC(2000 + +m[1], MON[m[2]], +m[3]), teams = m[4];
  for (let cut = 2; cut <= 4; cut++) { // away code is 2-4 letters
    const a = teams.slice(0, cut), h = teams.slice(cut), A = KX2ESPN[a] || a, H = KX2ESPN[h] || h;
    const g = games.find(g => g.home_team === H && g.away_team === A && Math.abs(Date.parse(g.kickoff_utc) - day) < 1.5 * 864e5);
    if (g) return g;
  }
  return null;
}
// candles are only written for minutes where something changed, so the quote in force at ts is the last candle at or
// before ts (up to 30 minutes old) with both a bid and an ask
function quoteAt(strike, ts) {
  let best = null; for (const c of strike.candles) { if (c[0] > ts + 60) break; if (c[0] >= ts - 1800 && ok(c[1]) && ok(c[2]) && c[1] > 0 && c[2] < 1) best = c; }
  return best ? { bid: best[1], ask: best[2], mid: (best[1] + best[2]) / 2 } : null;
}
function curveOver(stage, gap) { const st = CURVE.stages[stage], g = Math.max(-15, Math.min(15, gap)), i = (g + 15) * 2, lo = Math.floor(i), hi = Math.min(CURVE.gaps.length - 1, lo + 1), t = i - lo; return 1 - (st.under[lo] * (1 - t) + st.under[hi] * t); }

const files = fs.readdirSync(KH).filter(f => f.endsWith('.json.gz'));
const rows = []; let noGame = 0, noTimes = 0, noQ = 0, thin = 0, pre = 0;
for (const f of files) {
  const ev = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(KH, f))).toString());
  const g = matchGame(ev.event); if (!g) { noGame++; continue; }
  if (g.season_type && !/regular|post/.test(g.season_type)) { pre++; continue; }
  const q = quarters.get(g.game_id); if (!q) { noQ++; continue; }
  const bt = breakTimes(g.game_id.replace('nba:', '')); if (!bt || !bt[1]) { noTimes++; continue; }
  const close = +g.total_line, F = +g.total_points, qs = [1, 2, 3].map(n => +q['home_q' + n] + +q['away_q' + n]);
  for (const k of [1, 2, 3]) {
    if (!bt[k]) continue;
    const stage = ['', 'endQ1', 'halftime', 'endQ3'][k], ts = bt[k] + DELAY[k];
    // tradeable quotes only: a strike with a 0.14 / 0.94 book is not a line anyone can bet
    const quotes = ev.strikes.map(s => ({ strike: s.strike, result: s.result, q: quoteAt(s, ts) })).filter(x => x.q && ok(x.strike) && x.q.ask - x.q.bid <= MAX_SPREAD);
    if (!quotes.length) { thin++; continue; }
    // main line = the strike the market treats as the 50/50 total, read from the ladder: interpolate where the mids cross 50c
    const srt = quotes.slice().sort((a, b) => a.strike - b.strike);
    const main = srt.slice().sort((a, b) => Math.abs(a.q.mid - 0.5) - Math.abs(b.q.mid - 0.5))[0];
    if (Math.abs(main.q.mid - 0.5) > 0.2) { thin++; continue; }
    const banked = qs.slice(0, k).reduce((a, b) => a + b, 0), reset = banked + close * (4 - k) / 4 + CURVE.stages[stage].shift;
    let mh = 0; for (let n = 1; n <= k; n++) mh += +q['home_q' + n] - +q['away_q' + n];
    rows.push({ ev: ev.event, game: g.away_team + '@' + g.home_team, date: g.kickoff_utc.slice(0, 10), season: +g.season, k, stage, F, close, banked, reset,
      main: main.strike, mainMid: main.q.mid, gap: main.strike - reset, margin: Math.abs(mh), q3pace: k === 3 ? qs[2] - close / 4 : null, quotes });
  }
}
const won = (side, strike, F) => F === strike ? null : side > 0 ? F > strike : F < strike;
function bet(rowsIn, pick) { // pick(row) -> {side, strike, price} or null
  const b = []; for (const r of rowsIn) { const p = pick(r); if (!p) continue; const w = won(p.side, p.strike, r.F); if (w == null) continue; b.push({ ...p, w, cost: p.price + fee(p.price), r }); }
  const n = b.length, wins = b.filter(x => x.w).length, staked = b.reduce((s, x) => s + x.cost, 0), pnl = b.reduce((s, x) => s + (x.w ? 1 : 0) - x.cost, 0);
  return { n, wins, pct: n ? wins / n : NaN, avgCost: n ? staked / n : NaN, roi: staked ? pnl / staked : NaN, pnl, bets: b };
}
const atMain = side => r => { const m = r.quotes.find(x => x.strike === r.main); const price = side > 0 ? m.q.ask : 1 - m.q.bid; return price > 0.02 && price < 0.98 ? { side, strike: r.main, price } : null; };
const pc = x => ok(x) ? (100 * x).toFixed(1) + '%' : '-', ro = x => ok(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) + '%' : '-';
const dates = rows.map(r => r.date).sort();
const out = ['# Quarter Pace signals vs real Kalshi prices', '', 'Generated ' + new Date().toISOString() + ' by model/intra-game/kalshi-backtest.js.', '',
  files.length + ' Kalshi games downloaded; ' + new Set(rows.map(r => r.ev)).size + ' matched to box scores with quarter-end clock times (' + (dates[0] || '-') + ' to ' + (dates[dates.length - 1] || '-') + '). Unmatched: ' + noGame + ' no game (preseason/exhibition), ' + pre + ' not regular/postseason, ' + noQ + ' no quarters, ' + noTimes + ' no ESPN clock; ' + thin + ' breaks skipped for no tradeable quote (spread > 6c or nothing near 50c).', '',
  'Price = Kalshi order book ~90 s after the quarter ended (5 min at half). Main line = the strike closest to 50¢. Cost includes the Robinhood fee (about 2¢). Breakeven ≈ cost.', ''];
// how the real Kalshi line sits vs the reset line
out.push('## Where Kalshi\'s live line sits vs the reset line', '', '| break | n | avg gap | sd of gap | Kalshi mid Brier | reset-curve Brier |', '|---|---|---|---|---|---|');
for (const k of [1, 2, 3]) { const R = rows.filter(r => r.k === k); if (!R.length) continue;
  const bk = R.map(r => { const o = r.F > r.main ? 1 : 0; return [(r.mainMid - o) ** 2, (curveOver(r.stage, r.gap) - o) ** 2]; }).filter((x, i) => R[i].F !== R[i].main);
  out.push('| ' + R[0].stage + ' | ' + R.length + ' | ' + mean(R.map(r => r.gap)).toFixed(2) + ' | ' + L.sd(R.map(r => r.gap)).toFixed(2) + ' | ' + mean(bk.map(x => x[0])).toFixed(4) + ' | ' + mean(bk.map(x => x[1])).toFixed(4) + ' |'); }
out.push('', 'If the reset-curve Brier is not lower than Kalshi\'s own price, the curve knows less than the market.', '');
// D: reset-line gap
out.push('## D: reset-line gap, bet at the real main line', '', '| break | rule | bets | won | win % | avg cost | ROI |', '|---|---|---|---|---|---|---|');
for (const k of [1, 2, 3]) for (const t of [2, 3, 4, 6]) {
  const R = rows.filter(r => r.k === k), res = bet(R, r => r.gap >= t ? atMain(-1)(r) : r.gap <= -t ? atMain(1)(r) : null);
  out.push('| ' + ['', 'after Q1', 'halftime', 'after Q3'][k] + ' | |gap| ≥ ' + t + (t === THR[k] ? ' (live rule)' : '') + ' | ' + res.n + ' | ' + res.wins + ' | ' + pc(res.pct) + ' | ' + pc(res.avgCost) + ' | ' + ro(res.roi) + ' |'); }
// D on any strike where curve prob beats ask + fee by 2c (what the ladder would do)
out.push('', '### D on the whole ladder: best strike where the reset curve beats the ask by 2¢+ after the fee', '', '| break | bets | won | win % | avg cost | ROI |', '|---|---|---|---|---|---|');
for (const k of [1, 2, 3]) {
  const R = rows.filter(r => r.k === k), res = bet(R, r => { let best = null;
    for (const x of r.quotes) { const po = curveOver(r.stage, x.strike - r.reset);
      for (const [side, p, price] of [[1, po, x.q.ask], [-1, 1 - po, 1 - x.q.bid]]) { if (!(price > 0.05 && price < 0.95)) continue; const e = p - price - fee(price); if (e >= 0.02 && (!best || e > best.e)) best = { side, strike: x.strike, price, e }; } }
    return best; });
  out.push('| ' + ['', 'after Q1', 'halftime', 'after Q3'][k] + ' | ' + res.n + ' | ' + res.wins + ' | ' + pc(res.pct) + ' | ' + pc(res.avgCost) + ' | ' + ro(res.roi) + ' |'); }
// robustness of the after-Q3 gap rule: by side and by season
{ const R = rows.filter(r => r.k === 3), res = bet(R, r => r.gap >= 3 ? atMain(-1)(r) : r.gap <= -3 ? atMain(1)(r) : null);
  out.push('', '### After Q3, |gap| ≥ 3, split', '', '| split | bets | won | win % | avg cost | ROI |', '|---|---|---|---|---|---|');
  const sub = (lab, f) => { const b = res.bets.filter(f), n = b.length, w = b.filter(x => x.w).length, st = b.reduce((s, x) => s + x.cost, 0), pnl = b.reduce((s, x) => s + (x.w ? 1 : 0) - x.cost, 0);
    out.push('| ' + lab + ' | ' + n + ' | ' + w + ' | ' + pc(n ? w / n : NaN) + ' | ' + pc(n ? st / n : NaN) + ' | ' + ro(st ? pnl / st : NaN) + ' |'); };
  sub('Under (line above reset)', x => x.side < 0); sub('Over (line below reset)', x => x.side > 0);
  sub('2025-26 season', x => x.r.date < '2026-07-01'); sub('2026-27 season', x => x.r.date >= '2026-07-01'); }
// C: Q3 blowout Under
const C = bet(rows.filter(r => r.k === 3 && r.margin >= 20 && r.q3pace > -15 && r.q3pace <= -8), atMain(-1));
out.push('', '## C: Q3 blowout Under at the real main line', '', C.n + ' bets, ' + C.wins + ' won (' + pc(C.pct) + '), average cost ' + pc(C.avgCost) + ', ROI ' + ro(C.roi) + '.', '');
for (const b of C.bets) out.push('- ' + b.r.date + ' ' + b.r.game + ': Under ' + b.strike + ' at ' + (100 * b.price).toFixed(0) + '¢, final ' + b.r.F + (b.w ? ' WON' : ' lost'));
out.push('', 'Small samples: with n bets the win % is uncertain by about ±' + (C.n ? (100 / Math.sqrt(C.n)).toFixed(0) : '-') + ' points for C.', '');
if (!DRY) { fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'results', 'kalshi-backtest.md'), out.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'results', 'kalshi-breaks.json'), JSON.stringify(rows.map(r => ({ ...r, quotes: r.quotes.map(x => [x.strike, x.q.bid, x.q.ask, x.result]) }))) + '\n'); }
console.log(out.join('\n'));
