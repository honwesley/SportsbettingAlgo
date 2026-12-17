#!/usr/bin/env node
// Quarter Pace watcher: finds quarter breaks in the recorder's LiveOdds archive and logs a Quarter Pace snapshot at each one.
// Usage:
//   node model/intra-game/quarter-break-check.js             one check of today (PT)
//   node model/intra-game/quarter-break-check.js --watch     poll every 30s, log each break once (run-quarter-pace-watch.command)
//   node model/intra-game/quarter-break-check.js --backfill  rebuild the dataset for every day in LiveOdds/ (plain and .gz)
//   add --no-kalshi to skip the Kalshi alternate-total ladder (see alt-ladder.js)
// At each break (while it is happening) the watcher also prices the alternate-total ladder (2-point strikes) from
// Kalshi's public order book, prints "take at or under" caps and a joint-Kelly paper split across the strikes with an
// edge, and saves the order book to quarter-pace-data/kalshi-YYYY-MM-DD.jsonl so the logged break row carries it.
// Reads LiveOdds/YYYY-MM-DD.jsonl (today) and .jsonl.gz (finished days) written by tools/record-picks.js. Paper only.
//
// THE DATA (what the pace model trains and forward-tests on):
//   model/intra-game/quarter-pace-data/YYYY-MM-DD.jsonl   one line per game per break (endQ1, halftime, endQ3)
//                                                         plus one {type:"final"} line per game when it ends
//   model/intra-game/forward-log-YYYY-MM-DD.md            the same breaks, human-readable
//   model/intra-game/.quarter-pace-watch-YYYY-MM-DD.json  only "already logged" flags, not data (gitignored)
//
// A break is CLEAN only if the recorder saw it: a row at "End of ..."/"Halftime", or the next quarter's first row
// came within 25 minutes of the quarter's last row (the recorder writes on every score/price change). If the recorder had a gap across the break,
// the break is logged with clean:false and NO fair total or verdict, because the score would include later points.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { fairLiveTotal } = require('../../js/core/quarter-pace.js');
const { priceLadder, renderLadder, marketFromLadder } = require('./alt-ladder.js');
const ROOT = path.join(__dirname, '..', '..');
const LIVE = path.join(ROOT, 'LiveOdds');
const DATA = path.join(__dirname, 'quarter-pace-data');
const WATCH = process.argv.includes('--watch');
const BACKFILL = process.argv.includes('--backfill');
const NO_KALSHI = process.argv.includes('--no-kalshi');
// threshold = how far (points) the live line must sit from the reset line before a side is taken
const STAGES = [{ k: 1, stage: 'endQ1', threshold: 4 }, { k: 2, stage: 'halftime', threshold: 3 }, { k: 3, stage: 'endQ3', threshold: 3 }];
// RESET-LINE GAP (Wesley 2026-12-17). Reset line = banked + close x quarters left / 4 + the typical miss (from
// models/reset-curve.json, built by qp-reset-curve.js on 13,221 games). Gap = live line - reset line. History: when
// the line sits 3 above the reset the Under won 57-62%, 6 above 64-74% (fit 2016-22, held 2023-26). That assumes the
// book's gap is noise; on the first 31 fresh recorded breaks it was not (curve Brier 0.268 vs coin 0.250), so the
// probability is still shrunk by calibrate() until a few hundred recorded breaks say otherwise.
const CURVE = JSON.parse(fs.readFileSync(path.join(__dirname, 'models', 'reset-curve.json'), 'utf8'));
function resetCurve(stage, banked, closing, live) {
  const st = CURVE.stages[stage], k = { endQ1: 1, halftime: 2, endQ3: 3 }[stage];
  const resetLine = banked + closing * (4 - k) / 4 + st.shift, gap = live - resetLine;
  const g = Math.max(-15, Math.min(15, gap)), i = (g + 15) * 2, lo = Math.floor(i), hi = Math.min(CURVE.gaps.length - 1, lo + 1), t = i - lo;
  const pUnder = st.under[lo] * (1 - t) + st.under[hi] * t; // linear between half-point steps
  return { resetLine, gap, overProb: 1 - pUnder, sd: st.sd };
}
const MAX_PRICE_PCT = 80;
// The live total in the ESPN/DraftKings feed can sit unchanged for minutes while points go up (2026-12-16: GS@IND held
// 227.5 through 18+ points). A line that has not moved while STALE_PTS points were scored is treated as stale: no call.
const STALE_PTS = 10;
// Calibration: on the first 55 clean recorded breaks the calculator's raw Over probability scored worse than a coin
// (Brier 0.265 vs 0.250), so it is shrunk hard toward 50% until a few hundred breaks can fit the real slope.
const SHRINK = 0.3, PROB_MIN = 0.35, PROB_MAX = 0.65, FEE_PCT = 2;
const calibrate = p => Math.min(PROB_MAX, Math.max(PROB_MIN, 0.5 + SHRINK * (p - 0.5)));
function secondsLeft(clk) { // "1:20 - 3rd" -> 80, "27.4 - 3rd" -> 27.4, "End of 3rd"/"Halftime" -> 0
  const c = String(clk || ''); if (/end of|halftime/i.test(c)) return 0;
  const m = /^(\d+):(\d+)/.exec(c); if (m) return 60 * +m[1] + +m[2];
  const x = parseFloat(c); return Number.isFinite(x) ? x : NaN; }

// ---- Kalshi alternate-total ladder (public market data, no key; Robinhood's prediction markets trade on Kalshi) ----
const { KX } = require('../../js/core/kalshi.js');
const { TEAMDATA } = require('../../js/data/teamdata.js');
const NBA = new Map(TEAMDATA.nba.split(';').map(x => x.split('|')).map(([loc, nick, abbr]) => [nick, { loc, short: nick, name: loc + ' ' + nick, disp: loc + ' ' + nick, abbr }]));
const kalshiPath = date => path.join(DATA, 'kalshi-' + date + '.jsonl');
let SNAPS = new Map(); // gid:stage -> latest ladder snapshot taken during that break
function loadSnaps(date) {
  SNAPS = new Map();
  try { for (const l of fs.readFileSync(kalshiPath(date), 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); SNAPS.set(r.gid + ':' + r.stage, r); } } catch (_) {}
}
const eventCache = new Map();
async function fetchKalshiLadder(g) {
  const h = NBA.get(g.home), a = NBA.get(g.away); if (!h || !a) throw new Error('team not in teamdata: ' + g.key);
  let ev = eventCache.get(g.gid);
  if (!ev) { ev = await KX.locate('nba', { date: g.start, h, a }); if (!ev) throw new Error('no Kalshi market found'); eventCache.set(g.gid, ev); }
  const mkts = await (await fetch(KX.url.event(KX.series('nba', 'TOTAL') + '-' + ev.tail), { cache: 'no-store' })).json();
  const c = v => { const x = parseFloat(v); return Number.isFinite(x) && x >= 0.01 && x <= 0.99 ? Math.round(x * 100) : null; };
  const strikes = (mkts.markets || []).filter(m => (!m.status || /^(active|open)$/.test(m.status)) && (!m.strike_type || /greater/.test(m.strike_type)))
    .map(m => { const yb = c(m.yes_bid_dollars), ya = c(m.yes_ask_dollars), na = c(m.no_ask_dollars);
      const mid = yb != null && ya != null ? (yb + ya) / 200 : ya != null && na != null ? (ya + 100 - na) / 200 : NaN;
      return { strike: parseFloat(m.floor_strike), over_ask: ya, under_ask: na, mid, ticker: m.ticker }; })
    .filter(k => Number.isFinite(k.strike)).sort((x, y) => x.strike - y.strike);
  if (!strikes.length) throw new Error('Kalshi total ladder is empty');
  return { strikes, market: marketFromLadder(strikes), event: ev.event };
}
// the ladder for one break: Kalshi asks if a snapshot was taken during the break, else "take at" prices around the feed line
function ladderFor(g, b) {
  const snap = SNAPS.get(g.gid + ':' + b.stage);
  if (snap && snap.market) {
    const L = priceLadder({ fair: b.reset.resetLine, sd: b.reset.sd, market: snap.market, strikes: snap.strikes });
    return { ...L, src: 'kalshi', snap_at: snap.t };
  }
  const L = priceLadder({ fair: b.reset.resetLine, sd: b.reset.sd, market: { mu: b.live, sigma: NaN }, strikes: [] });
  return { ...L, src: b.stale ? 'feed line (STALE: centre unreliable)' : 'feed line', snap_at: null };
}
async function kalshiPass(date, games) {
  if (NO_KALSHI) return;
  for (const g of games) for (const b of g.breaks) {
    if (!b.provisional || !b.calc) continue;
    try {
      const k = await fetchKalshiLadder(g);
      const snap = { t: new Date().toISOString(), gid: g.gid, game: g.key, stage: b.stage, score: b.cum, event: k.event, market: k.market, strikes: k.strikes };
      fs.mkdirSync(DATA, { recursive: true }); fs.appendFileSync(kalshiPath(date), JSON.stringify(snap) + '\n');
      SNAPS.set(g.gid + ':' + b.stage, snap);
      b.ladder = ladderFor(g, b);
      console.log(g.key + ' ' + b.stage + ' (AT THE BREAK NOW) Kalshi ladder ' + new Date().toLocaleTimeString() + ':\n' + renderLadder(b.ladder));
    } catch (e) { console.log(g.key + ' ' + b.stage + ': Kalshi ladder unavailable (' + e.message + '); using the "take at" prices above'); }
  }
}

function ptDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function readDay(date) { // today's plain file and/or the packed .gz (a day can briefly have both after a restart)
  const rows = [];
  for (const f of [date + '.jsonl.gz', date + '.jsonl']) {
    const p = path.join(LIVE, f);
    if (!fs.existsSync(p)) continue;
    let txt = '';
    try { const b = fs.readFileSync(p); txt = (f.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString(); } catch (e) { console.log('could not read ' + f + ': ' + e.message); continue; }
    for (const line of txt.split('\n')) { if (!line.trim()) continue; try { rows.push(JSON.parse(line)); } catch (_) {} }
  }
  rows.sort((a, b) => String(a.t).localeCompare(String(b.t)));
  return rows;
}
function americanToPct(x) {
  const v = Number(x);
  if (!Number.isFinite(v) || v === 0) return NaN;
  return v < 0 ? 100 * (-v) / ((-v) + 100) : 100 * 100 / (v + 100);
}
const fmt = (x, d = 2) => Number.isFinite(Number(x)) ? Number(x).toFixed(d) : 'n/a';
const signed = (x, d = 2) => Number.isFinite(Number(x)) ? (Number(x) >= 0 ? '+' : '') + Number(x).toFixed(d) : 'n/a';
const round = (x, d = 2) => Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null;
const statePath = date => path.join(__dirname, '.quarter-pace-watch-' + date + '.json');
function loadState(date) { try { return JSON.parse(fs.readFileSync(statePath(date), 'utf8')); } catch (_) { return {}; } }
function saveState(date, s) { fs.writeFileSync(statePath(date), JSON.stringify(s, null, 2) + '\n'); }

// every break of one game, from that game's rows in time order
function analyzeGame(gameRows, { provisional = false } = {}) {
  const live = gameRows.filter(r => r.type !== 'final');
  const fin = gameRows.find(r => r.type === 'final');
  if (!live.length) return null;
  const pre = (live.find(r => r.pre) || {}).pre || {};
  const closing = Number(pre.tot), spread = Number(pre.sp_h);
  const g = { gid: live[0].gid, key: live[0].away + ' @ ' + live[0].home, away: live[0].away, home: live[0].home, closing, spread, latest: live[live.length - 1], start: live[0].t, final: fin || null, breaks: [] };
  let prevCum = 0, exact = true;
  const quarterTotals = [];
  for (const s of STAGES) {
    // the recorder writes a row on every score or price change, so while it is running the last row of quarter k
    // holds the score and the line at the break. A long silence across the break means it was not running.
    const before = live.filter(r => Number(r.per) === s.k).pop();
    const after = live.find(r => Number(r.per) > s.k);
    // wait for the next quarter's first row, so the break's LAST (settled) line is used, not the first one posted
    // during the break itself (watch mode) the game's latest row sits at 0:00 of quarter k: price it now, log it later
    // (the recorder only writes on score/price changes, so also accept <= 30 s left with no new row for a minute)
    const atBreakNow = provisional && !after && before && before === live[live.length - 1] &&
      (secondsLeft(before.clk) === 0 || (secondsLeft(before.clk) <= 30 && Date.now() - Date.parse(before.t) > 6e4));
    if (!after && !atBreakNow) { g.breaks.push({ ...s, reached: false }); continue; }
    const gapMin = atBreakNow ? 0 : before ? (Date.parse(after.t) - Date.parse(before.t)) / 6e4 : NaN;
    const cumOf = r => Number(r.as) + Number(r.hs);
    // clean = the quarter's last row is at the very end of the quarter (<= 30 s left) and the recorder kept running
    const clean = !!before && secondsLeft(before.clk) <= 30 && gapMin <= 25;
    const row = clean ? before : after; // unclean: score already includes points from the next quarter
    const cum = cumOf(row);
    if (!clean) exact = false;
    const qTotal = exact ? cum - prevCum : NaN;
    quarterTotals.push(qTotal);
    prevCum = cum;
    // how long the line has been frozen: walk back while total and prices are unchanged
    const idx = live.indexOf(row); let j = idx;
    while (j > 0 && live[j - 1].tot === row.tot && live[j - 1].ov === row.ov && live[j - 1].un === row.un) j--;
    const lineAgeMin = (Date.parse(row.t) - Date.parse(live[j].t)) / 6e4, ptsSinceLine = cum - cumOf(live[j]);
    const b = { ...s, reached: true, provisional: atBreakNow, clean, gapMin: round(gapMin, 1), row, cum, quarterTotals: quarterTotals.slice(), exact,
      live: Number(row.tot), margin: Math.abs(Number(row.hs) - Number(row.as)), calc: null,
      lineAgeMin: round(lineAgeMin, 1), ptsSinceLine, stale: ptsSinceLine >= STALE_PTS };
    if (clean && Number.isFinite(b.live) && Number.isFinite(closing)) {
      // a missed earlier break leaves the quarter split unknown; spread banked points evenly (pace carry is ~0 anyway)
      const qs = exact ? quarterTotals : Array(s.k).fill(cum / s.k);
      b.calc = fairLiveTotal({ closingTotal: closing, q1Total: qs[0], q2Total: qs[1], q3Total: qs[2], margin: b.margin, spreadHome: spread, liveTotal: b.live });
      b.reset = resetCurve(s.stage, cum, closing, b.live);
      b.overProb = calibrate(b.reset.overProb);
      b.ladder = ladderFor(g, b);
      // line ABOVE the reset -> Under, BELOW -> Over
      const side = b.reset.gap <= -s.threshold ? 'OVER' : b.reset.gap >= s.threshold ? 'UNDER' : 'PASS';
      const price = side === 'OVER' ? americanToPct(row.ov) : side === 'UNDER' ? americanToPct(row.un) : NaN;
      const pSide = side === 'OVER' ? b.overProb : 1 - b.overProb;
      b.side = side;
      b.verdict = side === 'PASS' ? 'PASS' : b.stale ? side + ' LEAN, STALE LINE' :
        !(Number.isFinite(price) && price <= MAX_PRICE_PCT) ? side + ' LEAN, PRICE FAIL' :
        100 * pSide < price + FEE_PCT ? side + ' LEAN, NO EDGE AT PRICE' : side + ' PAPER';
    } else b.verdict = clean ? 'NO LINE' : Number.isFinite(gapMin) ? 'MISSED (recorder gap ' + fmt(gapMin, 0) + ' min)' : 'MISSED (recorder was not running)';
    g.breaks.push(b);
  }
  return g;
}
function dataRow(date, g, b) {
  return { type: 'break', logged: new Date().toISOString(), date, gid: g.gid, game: g.key, stage: b.stage, clean: b.clean, gap_min: b.gapMin,
    at: b.row.t, per: b.row.per, clk: b.row.clk, away_score: Number(b.row.as), home_score: Number(b.row.hs), banked: b.cum,
    quarter_totals: b.exact ? b.quarterTotals : null, margin: b.margin, closing_total: Number.isFinite(g.closing) ? g.closing : null,
    spread_home: Number.isFinite(g.spread) ? g.spread : null, live_total: Number.isFinite(b.live) ? b.live : null,
    over_american: b.row.ov ?? null, under_american: b.row.un ?? null, over_pct: round(americanToPct(b.row.ov), 1), under_pct: round(americanToPct(b.row.un), 1),
    fair_total: b.calc ? round(b.calc.fairTotal) : null, edge_points: b.calc ? round(b.calc.edgePoints) : null,
    // over_prob = calibrated reset-gap probability (what paper bets are sized from); raw_over_prob = the historical
    // curve at this gap before calibration; qp_raw_over_prob = the old Quarter Pace normal model, for comparison
    over_prob: b.calc ? round(b.overProb, 4) : null, raw_over_prob: b.calc ? round(b.reset.overProb, 4) : null,
    qp_raw_over_prob: b.calc ? round(b.calc.overProb, 4) : null,
    reset_line: b.reset ? round(b.reset.resetLine, 1) : null, reset_gap: b.reset ? round(b.reset.gap, 1) : null,
    signal_q3_blowout: q3BlowoutSignal(g, b),
    line_age_min: b.lineAgeMin, pts_since_line_move: b.ptsSinceLine, stale_line: b.stale, verdict: b.verdict, src: b.row.src || null,
    // alternate-total ladder: per-strike calibrated P(over), "take at or under" caps (cents, after the 2c fee), Kalshi asks
    // when a snapshot was taken during the break, and the joint-Kelly paper split across every strike with an edge
    ladder_src: b.ladder ? b.ladder.src : null, ladder_at: b.ladder ? b.ladder.snap_at : null,
    ladder_center: b.ladder ? b.ladder.mu : null, ladder_sd: b.ladder ? b.ladder.sigma : null,
    ladder: b.ladder ? b.ladder.rows : null,
    ladder_paper: b.ladder && b.clean && b.ladder.src === 'kalshi' ? b.ladder.stakes : [],
    research_flags: researchFlags(g, b) };
}
// research slices that survived a held-out test (results/qp-research-2026-12-17.md). Logged for paper tracking only:
// 'blowout-cold-q3-under' = after Q3, |margin| >= 20 and Q3 scored 8-15 points under the close's quarter pace
// (2016-22: 61-63% Under on 150 breaks; 2023-26 held out: 63-66% on 76; about 1 lucky survivor was expected by chance).
// the blowout-cold-Q3 slice as its own paper signal: Under the live line at its price (paper only, tracked separately)
function q3BlowoutSignal(g, b) {
  if (!researchFlags(g, b).includes('blowout-cold-q3-under') || !Number.isFinite(b.live)) return null;
  return { side: 'under', line: b.live, price_pct: round(americanToPct(b.row.un), 1), stale_line: b.stale, note: 'research slice: 63% Under on 76 held-out games; may be luck' };
}
function researchFlags(g, b) {
  const f = [];
  if (b.stage === 'endQ3' && b.clean && b.exact && Number.isFinite(g.closing)) {
    const q3pace = b.quarterTotals[2] - g.closing / 4;
    if (b.margin >= 20 && q3pace > -15 && q3pace <= -8) f.push('blowout-cold-q3-under');
  }
  return f;
}
function render(date, g) {
  const out = [], l = g.latest;
  out.push(g.key + ' latest: per=' + l.per + ' clk=' + (l.clk || '') + ' score=' + l.as + '-' + l.hs + ' liveTot=' + (l.tot || 'n/a') +
    ' closing=' + fmt(g.closing, 1) + ' spreadHome=' + fmt(g.spread, 1) + (g.final ? ' FINAL ' + g.final.as + '-' + g.final.hs : ''));
  for (const b of g.breaks) {
    if (!b.reached) { out.push('  ' + b.stage + ': not reached yet'); continue; }
    out.push('  ' + b.stage + ': ' + (b.clean ? 'clean' : 'NOT CLEAN') + ' score=' + b.row.as + '-' + b.row.hs + ' banked=' + b.cum +
      (b.exact ? ' quarterTotals=' + b.quarterTotals.join('/') : '') + ' liveTot=' + fmt(b.live, 1) +
      ' ovPct=' + fmt(americanToPct(b.row.ov), 1) + ' unPct=' + fmt(americanToPct(b.row.un), 1));
    if (b.provisional) out.push('    AT THE BREAK NOW (logged once the next quarter starts)');
    if (b.calc) out.push('    reset line=' + fmt(b.reset.resetLine, 1) + ' live is ' + signed(b.reset.gap, 1) + ' vs reset  history: Over ' + fmt(100 * b.reset.overProb, 0) + '% -> calibrated ' + fmt(100 * b.overProb, 1) + '%  (QP fair=' + fmt(b.calc.fairTotal) + ') line unchanged ' + fmt(b.lineAgeMin, 1) + ' min/' + b.ptsSinceLine + ' pts verdict=' + b.verdict);
    else out.push('    ' + b.verdict);
    if (b.provisional && b.ladder && b.ladder.src !== 'kalshi') out.push(renderLadder(b.ladder) + '\n    (centre: ' + b.ladder.src + ')');
  }
  return out.join('\n');
}
function mdEntry(g, b) {
  const r = b.row;
  return '\n### Auto-logged ' + new Date().toISOString() + ' — ' + g.key + ' ' + b.stage + (b.clean ? '' : ' (NOT CLEAN)') + '\n' +
    '- Score: ' + r.as + '-' + r.hs + '  Banked: ' + b.cum + (b.exact ? '  Quarter totals: ' + b.quarterTotals.join('/') : '  Quarter split unknown (missed break)') + '\n' +
    '- Closing total: ' + fmt(g.closing, 1) + '  Live total: ' + fmt(b.live, 1) + '\n' +
    '- Over/Under American: ' + (r.ov || 'n/a') + ' / ' + (r.un || 'n/a') + '\n' +
    (b.calc ? '- Fair total: ' + fmt(b.calc.fairTotal) + '  Edge points: ' + signed(b.calc.edgePoints) + '\n' +
      '- Reset line: ' + fmt(b.reset.resetLine, 1) + '  Live vs reset: ' + signed(b.reset.gap, 1) + '  History Over: ' + fmt(100 * b.reset.overProb, 1) + '%  Calibrated: ' + fmt(100 * b.overProb, 1) + '%  line unchanged for ' + b.ptsSinceLine + ' pts\n' : '') +
    (q3BlowoutSignal(g, b) ? '- SIGNAL q3-blowout: UNDER ' + fmt(b.live, 1) + ' (research slice, paper only)\n' : '') +
    '- Verdict: ' + b.verdict + ' (paper only; check the Robinhood price)\n' +
    (b.ladder ? '```\n' + renderLadder(b.ladder, { indent: '' }) + '\n```\n' : '');
}
function nbaGames(rows, opts) {
  const byGame = new Map();
  for (const r of rows.filter(x => x.sp === 'nba' && x.gid)) { if (!byGame.has(r.gid)) byGame.set(r.gid, []); byGame.get(r.gid).push(r); }
  return [...byGame.values()].map(gr => analyzeGame(gr, opts)).filter(Boolean);
}
function checkOnce(date = ptDate(), { log = true } = {}) {
  loadSnaps(date);
  const rows = readDay(date), state = loadState(date), games = nbaGames(rows, { provisional: !BACKFILL && date === ptDate() }), add = [];
  if (log) console.log('\nQUARTER BREAK CHECK ' + date + ' ' + new Date().toISOString() + '  LiveOdds rows=' + rows.length);
  if (log && !games.length) console.log('No NBA games in LiveOdds yet');
  for (const g of games) {
    if (log) console.log(render(date, g));
    for (const b of g.breaks) {
      const key = g.gid + ':' + b.stage;
      if (!b.reached || b.provisional || state[key]) continue;
      state[key] = true; add.push(dataRow(date, g, b));
      if (WATCH) fs.appendFileSync(path.join(__dirname, 'forward-log-' + date + '.md'), mdEntry(g, b));
    }
    if (g.final && !state[g.gid + ':final']) { state[g.gid + ':final'] = true;
      add.push({ type: 'final', logged: new Date().toISOString(), date, gid: g.gid, game: g.key, away_score: g.final.as, home_score: g.final.hs, total: g.final.as + g.final.hs }); }
  }
  // stalled recorder: games in progress but nothing written for 10+ minutes
  const liveNow = games.filter(g => !g.final), newest = rows.length ? Date.parse(rows[rows.length - 1].t) : NaN;
  if (log && liveNow.length && Date.now() - newest > 10 * 6e4 && date === ptDate())
    console.log('WARNING: recorder has written nothing for ' + Math.round((Date.now() - newest) / 6e4) + ' min while ' + liveNow.length +
      ' NBA game(s) are unfinished. Check the recorder Terminal and that the Mac is awake (lid open, plugged in).');
  if (add.length) { fs.mkdirSync(DATA, { recursive: true }); fs.appendFileSync(path.join(DATA, date + '.jsonl'), add.map(r => JSON.stringify(r)).join('\n') + '\n');
    if (log) console.log('logged ' + add.length + ' row(s) to model/intra-game/quarter-pace-data/' + date + '.jsonl'); }
  if (WATCH || BACKFILL) saveState(date, state);
  LAST = { date, games };
  return add;
}

let LAST = { date: null, games: [] };
if (BACKFILL) {
  const days = [...new Set(fs.readdirSync(LIVE).map(n => (/^(\d{4}-\d{2}-\d{2})\.jsonl(\.gz)?$/.exec(n) || [])[1]).filter(Boolean))].sort();
  for (const d of days) { // rebuild from scratch: drop that day's dataset and flags (forward-log .md files are left alone)
    try { fs.unlinkSync(path.join(DATA, d + '.jsonl')); } catch (_) {}
    try { fs.unlinkSync(statePath(d)); } catch (_) {}
    const rows = checkOnce(d, { log: false });
    const br = rows.filter(r => r.type === 'break');
    console.log(d + ': ' + br.length + ' breaks (' + br.filter(r => r.clean).length + ' clean), ' + rows.filter(r => r.type === 'final').length + ' finals');
  }
} else {
  checkOnce(); kalshiPass(LAST.date, LAST.games);
  if (WATCH) {
    console.log('\nWatching every 30s. Ctrl+C stops. Recorder must stay running in its own Terminal.');
    let day = ptDate();
    setInterval(() => {
      const now = ptDate();
      if (now !== day) { checkOnce(day, { log: false }); day = now; } // finish yesterday's late games (finals) before switching
      try { checkOnce(); kalshiPass(LAST.date, LAST.games).catch(e => console.log('Kalshi check failed: ' + e.message)); } catch (e) { console.log('check failed: ' + e.message); }
    }, 30000);
  }
}
