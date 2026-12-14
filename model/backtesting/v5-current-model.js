#!/usr/bin/env node
// Backtest the CURRENT market-anchored model (js/core/model.js) on the NFL and
// college football game tables. Pregame inputs only: scores are used to settle
// bets and to fit a walk-forward recalibration on earlier seasons, never as a
// feature of the game being priced. Run from the repo root:
//   node model/backtesting/v5-current-model.js
//   node model/backtesting/v5-current-model.js --sport nfl
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('../build/common.js');
const M = require('../../js/core/model.js');

const SEED = 20261214;
const BOOT_N = 1000;
const MIN_HISTORY = 200;
const DEFAULT_FROM = 2011;
const LAST_COMPLETE_SEASON = 2025;
const SUSPECT_PRICE_GAP = 0.10;
const MIN_PS = [
  { minP: 0.60, policy: 'win-first-60' },
  { minP: 0.65, policy: 'win-first-65' },
  { minP: 0.70, policy: 'win-first-70' }
];
const ASSUMPTIONS = [
  'Assumptions: spread and total priced at -110 both sides (free data has no spread or total prices); moneylines use the recorded odds; fee 0; flat 1-unit stakes; a push returns the stake; ROI = units / bets (pushes included); a win at odds o pays (o<0 ? 100/-o : o/100); a tie (margin 0) pushes the moneyline and is left out of calibration; every bet is at the closing price.',
  'Win-first is moneyline only. For each season, fit p\' = sigmoid(a + b*logit(p)) on decided games from earlier seasons only, and skip a season with fewer than 200 earlier games. floor = p\' - 0.02 (away uses p\' of 1 - home win probability). Eligible when floor >= minP, floor - cost >= -0.05 and cost <= 0.80. One bet per game: highest floor, then highest floor - cost. minP is 60%, 65% and 70%. Buckets: positive edge, 0 to -2 pts, -2 to -5 pts. A negative-edge bucket with ROI below 0 is labeled high hit rate / negative expected value.',
  'A moneyline bet is reported as suspect price (check data) when model probability differs from the market de-vigged probability by more than 10 points. Suspect-price bets are excluded from headline, by-season and SUMMARY results.',
  'Win rate = wins/(wins+losses). Average price is the break-even win rate. Bootstrap: 1,000 resamples, seed 20261214, 2.5th and 97.5th percentiles. A result whose 95% ROI range includes zero is labeled not proven. Drawdown is the worst peak-to-trough drop in units, in kickoff order. This tests the current market-anchored model only. It is not measured performance of a future fitted model. Closing prices are not the prices you would have been offered earlier, and a small bet count means a wide ROI range.'
];

// Missing odds are null in the CSV. isFinite(null) is true, so null must become NaN
// before it reaches the model or amP.
function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (v == null || v === '') return NaN;
  const x = Number(v);
  return Number.isFinite(x) ? x : NaN;
}

function amP(o) {
  const x = num(o);
  if (!Number.isFinite(x)) return NaN;
  return x < 0 ? -x / (-x + 100) : 100 / (x + 100);
}

function payout(o) {
  const x = num(o);
  if (!Number.isFinite(x) || x === 0) return NaN;
  return x < 0 ? 100 / -x : x / 100;
}

function unitProfit(odds, result) {
  if (result === 'push') return 0;
  if (result === 'loss') return -1;
  if (result === 'win') {
    const pay = payout(odds);
    if (!Number.isFinite(pay)) throw new Error('win without American odds');
    return pay;
  }
  throw new Error('bad result: ' + result);
}

// Home spread: margin + spread > 0 covers. Moneyline tie (margin 0) pushes.
// A total that lands on the line pushes both over and under.
function settle(side, g) {
  const m = num(g.margin_home);
  const tot = num(g.total_points);
  const sp = num(g.spread_home);
  const line = num(g.total_line);
  if (side === 'mlH' || side === 'mlA') {
    if (!Number.isFinite(m)) return null;
    if (m === 0) return 'push';
    const homeWon = m > 0;
    return side === 'mlH' ? (homeWon ? 'win' : 'loss') : (homeWon ? 'loss' : 'win');
  }
  if (side === 'spH' || side === 'spA') {
    if (!Number.isFinite(m) || !Number.isFinite(sp)) return null;
    const x = m + sp;
    if (Math.abs(x) <= 1e-9) return 'push';
    return side === 'spH' ? (x > 0 ? 'win' : 'loss') : (x < 0 ? 'win' : 'loss');
  }
  if (side === 'ov' || side === 'un') {
    if (!Number.isFinite(tot) || !Number.isFinite(line)) return null;
    if (Math.abs(tot - line) <= 1e-9) return 'push';
    return side === 'ov' ? (tot > line ? 'win' : 'loss') : (tot < line ? 'win' : 'loss');
  }
  return null;
}

function homeLabel(g) {
  const m = num(g.margin_home);
  if (!Number.isFinite(m) || m === 0) return null;
  return m > 0 ? 1 : 0;
}

function logit(p) {
  const x = Math.min(1 - 1e-6, Math.max(1e-6, p));
  return Math.log(x / (1 - x));
}

function sigmoid(z) {
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

// Logistic recalibration p' = sigmoid(a + b * logit(p)). Newton's method on the
// negative log likelihood. A 1e-8 ridge keeps the 2x2 Hessian invertible when the
// probabilities in a sample barely vary. A non-finite step falls back to identity.
function fitLogistic(rows) {
  let a = 0, b = 1;
  for (let it = 0; it < 25; it++) {
    let ga = 0, gb = 0, haa = 1e-8, hab = 0, hbb = 1e-8;
    for (const r of rows) {
      const z = a + b * r.x;
      const p = sigmoid(z > 30 ? 30 : z < -30 ? -30 : z);
      const w = p * (1 - p);
      const e = p - r.y;
      ga += e;
      gb += e * r.x;
      haa += w;
      hab += w * r.x;
      hbb += w * r.x * r.x;
    }
    const det = haa * hbb - hab * hab;
    const da = (hbb * ga - hab * gb) / det;
    const db = (haa * gb - hab * ga) / det;
    if (!Number.isFinite(da) || !Number.isFinite(db)) return { a: 0, b: 1, fallback: true };
    a -= da;
    b -= db;
    if (Math.abs(da) + Math.abs(db) < 1e-10) break;
  }
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { a: 0, b: 1, fallback: true };
  return { a, b, fallback: false };
}

function calibrate(p, fit) {
  if (!fit || !Number.isFinite(p)) return NaN;
  return sigmoid(fit.a + fit.b * logit(p));
}

// 1e-9 absorbs a 1-ulp miss such as 0.75 - 0.80 === -0.050000000000000044.
function eligible(floor, cost, minP) {
  return floor >= minP - 1e-9 && (floor - cost) >= -0.05 - 1e-9 && cost <= 0.80 + 1e-9;
}

function pickWinFirst(sides, minP) {
  const ok = [];
  for (const s of sides) {
    if (!Number.isFinite(s.floor) || !Number.isFinite(s.cost)) continue;
    if (!eligible(s.floor, s.cost, minP)) continue;
    ok.push(Object.assign({}, s, { edge: s.floor - s.cost }));
  }
  ok.sort((a, b) => (b.floor - a.floor) || (b.edge - a.edge));
  return ok[0] || null;
}

function edgeBucket(edge) {
  if (!Number.isFinite(edge)) return null;
  if (edge > 0) return 'positive edge';
  if (edge >= -0.02 - 1e-9) return '0 to -2 pts';
  if (edge >= -0.05 - 1e-9) return '-2 to -5 pts';
  return null;
}

function bucketNote(negative, roi) {
  if (negative && Number.isFinite(roi) && roi < 0) return 'high hit rate / negative expected value';
  return '';
}

function marketProbability(g, side) {
  if (!Number.isFinite(g.market)) return NaN;
  if (side === 'mlH') return g.market;
  if (side === 'mlA') return 1 - g.market;
  return NaN;
}

function suspectPrice(modelP, marketP) {
  return Number.isFinite(modelP) && Number.isFinite(marketP)
    && Math.abs(modelP - marketP) > SUSPECT_PRICE_GAP + 1e-12;
}

function winFirstSides(g, pHome, fit) {
  const sides = [];
  const add = (side, pSide, odds) => {
    const o = num(odds);
    const cost = amP(o);
    const modelP = calibrate(pSide, fit);
    if (!Number.isFinite(o) || !Number.isFinite(cost) || !Number.isFinite(modelP)) return;
    const marketP = marketProbability(g, side);
    sides.push({
      side, floor: modelP - 0.02, cost, odds: o, model_p: modelP, price: cost,
      market_p: marketP, suspect_price: suspectPrice(modelP, marketP)
    });
  };
  add('mlH', pHome, g.ml_home);
  add('mlA', 1 - pHome, g.ml_away);
  return sides;
}

function specsOf(minPs) {
  const src = minPs || MIN_PS;
  return src.map(x => typeof x === 'number' ? { minP: x, policy: 'win-first-' + Math.round(x * 100) } : x);
}

// Fit each season on strictly earlier seasons. Later results cannot move an
// earlier season's coefficients or its bets.
function walkForward(games, opts = {}) {
  const minHistory = opts.minHistory == null ? MIN_HISTORY : opts.minHistory;
  const specs = specsOf(opts.minPs);
  const items = games.map(g => Object.assign({}, g, { season: num(g.season) }));
  const seasons = [...new Set(items.map(g => g.season))].filter(s => Number.isFinite(s)).sort((a, b) => a - b);
  const out = {};
  for (const season of seasons) {
    const prior = items.filter(g => g.season < season);
    const rows = [];
    for (const g of prior) {
      const y = homeLabel(g);
      if (y == null || !Number.isFinite(g.p)) continue;
      rows.push({ x: logit(g.p), y });
    }
    const fit = prior.length >= minHistory && rows.length >= 2 ? fitLogistic(rows) : null;
    const bets = {};
    for (const spec of specs) bets[spec.policy] = [];
    if (fit) {
      for (const g of items) {
        if (g.season !== season || !Number.isFinite(g.p)) continue;
        for (const spec of specs) {
          const pick = pickWinFirst(winFirstSides(g, g.p, fit), spec.minP);
          if (!pick) continue;
          const result = settle(pick.side, g);
          if (!result) continue;
          bets[spec.policy].push({
            game_id: g.game_id, season: g.season, kickoff_utc: g.kickoff_utc || '',
            policy: spec.policy, side: pick.side, model_p: pick.model_p, price: pick.cost,
            edge: pick.edge, odds: pick.odds, result,
            market_p: pick.market_p, suspect_price: pick.suspect_price
          });
        }
      }
    }
    out[season] = { fit, prior: prior.length, bets };
  }
  return { seasons: out, minPs: specs, minHistory };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function quantile(sorted, p) {
  if (!sorted.length) return NaN;
  const x = (sorted.length - 1) * p;
  const i = Math.floor(x), j = Math.ceil(x);
  if (i === j) return sorted[i];
  return sorted[i] * (j - x) + sorted[j] * (x - i);
}

function bootstrapRoi(profits, opts = {}) {
  const n = profits.length;
  if (!n) return { lo: NaN, hi: NaN };
  const reps = opts.n == null ? BOOT_N : opts.n;
  const rng = mulberry32(opts.seed == null ? SEED : opts.seed);
  const rois = new Array(reps);
  for (let i = 0; i < reps; i++) {
    let s = 0;
    for (let k = 0; k < n; k++) s += profits[(rng() * n) | 0];
    rois[i] = s / n;
  }
  rois.sort((a, b) => a - b);
  return { lo: quantile(rois, 0.025), hi: quantile(rois, 0.975) };
}

function maxDrawdown(profits) {
  let cum = 0, peak = 0, worst = 0;
  for (const u of profits) {
    cum += u;
    if (cum > peak) peak = cum;
    const dd = peak - cum;
    if (dd > worst) worst = dd;
  }
  return worst;
}

function betStats(bets, opts = {}) {
  let wins = 0, losses = 0, pushes = 0, units = 0, model = 0, price = 0, nModel = 0, nPrice = 0;
  const profits = [];
  for (const b of bets) {
    const u = unitProfit(b.odds, b.result);
    profits.push(u);
    units += u;
    if (b.result === 'win') wins++;
    else if (b.result === 'loss') losses++;
    else if (b.result === 'push') pushes++;
    if (Number.isFinite(b.model_p)) { model += b.model_p; nModel++; }
    if (Number.isFinite(b.price)) { price += b.price; nPrice++; }
  }
  const n = bets.length;
  const decided = wins + losses;
  const boot = n && opts.bootstrap !== false ? bootstrapRoi(profits, opts) : { lo: NaN, hi: NaN };
  return {
    n, wins, losses, pushes,
    winRate: decided ? wins / decided : NaN,
    avgModel: nModel ? model / nModel : NaN,
    avgPrice: nPrice ? price / nPrice : NaN,
    units, roi: n ? units / n : NaN,
    roiLo: boot.lo, roiHi: boot.hi,
    drawdown: n ? maxDrawdown(profits) : 0
  };
}

function pregameInput(sport, g) {
  const c = M.SPORTS[sport];
  const j = amP(-110);
  const spread = num(g.spread_home);
  const total = num(g.total_line);
  const mlH = amP(g.ml_home);
  const mlA = amP(g.ml_away);
  return {
    hs: 0, as: 0, period: 0, clock: 0, poss: 0, ytg: 75, down: NaN, dist: NaN,
    runH: 0, runA: 0, runMin: 0, pp: 2, rounds: 3,
    preSp: spread, preTot: total, preMLh: mlH, preMLa: mlA,
    mlH, mlA, spLine: spread, spH: j, spA: j,
    totLine: total, ov: j, un: j, dsY: NaN, dsN: NaN,
    mom: .4, thresh: .03, fee: 0, maxP: .70, bank: 1000, kelly: .25,
    sdM: c.sdM, sdT: c.sdT, blow: true
  };
}

// Result columns stay on `g` for settlement. The model sees the pregame row only.
function scoreGame(sport, g) {
  const pre = C.pregame(g);
  const I = pregameInput(sport, pre);
  const r = M.model(I, M.SPORTS[sport]);
  const P = M.price(I, r, { h: pre.home_team, a: pre.away_team });
  const best = M.recommend(P, I).best;
  const pair = M.pair(I.mlH, I.mlA);
  return {
    game_id: pre.game_id, season: num(pre.season), kickoff_utc: pre.kickoff_utc,
    p: P.wH, y: homeLabel(g), market: pair && pair.both ? pair.fa : NaN,
    margin_home: num(g.margin_home), total_points: num(g.total_points),
    spread_home: num(pre.spread_home), total_line: num(pre.total_line),
    ml_home: num(pre.ml_home), ml_away: num(pre.ml_away),
    edge: best ? { key: best.key, mp: best.mp, cost: best.cost, edge: best.edge } : null
  };
}

function keepGame(sport, g, fromSeason = DEFAULT_FROM, throughSeason = LAST_COMPLETE_SEASON) {
  if (!g || g.completed !== true) return false;
  if (!Number.isFinite(num(g.spread_home))) return false;
  const season = num(g.season);
  if (!Number.isFinite(season) || season < fromSeason || season > throughSeason) return false;
  if (sport === 'cfb') {
    // The requested range begins in 2011, but the clean college table has no
    // lines in 2011-12. Retain the brief's explicit no-lines safeguard.
    if (season < 2013) return false;
    if (g.home_level !== 'fbs' && g.away_level !== 'fbs') return false;
  }
  return true;
}

function edgeBetsFrom(rows) {
  const out = [];
  for (const g of rows) {
    if (!g.edge) continue;
    const side = g.edge.key;
    const odds = side === 'mlH' ? g.ml_home : side === 'mlA' ? g.ml_away : -110;
    if ((side === 'mlH' || side === 'mlA') && !Number.isFinite(num(odds))) continue;
    const result = settle(side, g);
    if (!result) continue;
    const marketP = marketProbability(g, side);
    out.push({
      game_id: g.game_id, season: g.season, kickoff_utc: g.kickoff_utc || '',
      policy: 'edge-first', side, model_p: g.edge.mp, price: g.edge.cost,
      edge: g.edge.edge, odds: num(odds), result,
      market_p: marketP, suspect_price: suspectPrice(g.edge.mp, marketP)
    });
  }
  return out;
}

function edgePriceBand(price) {
  if (!Number.isFinite(price)) return null;
  if (price < 0.20) return 'Price under 20%';
  if (price < 0.30) return 'Price 20-30%';
  if (price < 0.40) return 'Price 30-40%';
  if (price <= 0.70 + 1e-9) return 'Price 40-70%';
  return null;
}

function brierOf(rows) {
  let s = 0;
  for (const r of rows) s += (r.p - r.y) ** 2;
  return s / rows.length;
}

function logLossOf(rows) {
  let s = 0;
  for (const r of rows) {
    const p = Math.min(1 - 1e-15, Math.max(1e-15, r.p));
    s += -(r.y * Math.log(p) + (1 - r.y) * Math.log(1 - p));
  }
  return s / rows.length;
}

function calibrationBins(rows) {
  const bins = [];
  for (let i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, sumY: 0 });
  for (const r of rows) {
    let i = Math.floor(r.p * 10);
    if (i < 0) i = 0;
    if (i > 9) i = 9;
    bins[i].n++;
    bins[i].sumP += r.p;
    bins[i].sumY += r.y;
  }
  return bins.map(b => ({
    lo: b.lo, hi: b.hi, n: b.n,
    avg: b.n ? b.sumP / b.n : NaN,
    actual: b.n ? b.sumY / b.n : NaN
  }));
}

function buildReport(sport, scored, wf, opts = {}) {
  const decided = scored.filter(g => g.y === 0 || g.y === 1);
  const paired = decided.filter(g => Number.isFinite(g.market));
  const allEdgeBets = edgeBetsFrom(scored);
  const edgeBets = allEdgeBets.filter(b => !b.suspect_price);
  const suspectEdgeBets = allEdgeBets.filter(b => b.suspect_price);
  const seasons = [...new Set(scored.map(g => g.season))].filter(s => Number.isFinite(s)).sort((a, b) => a - b);
  const modelRows = decided.map(g => ({ p: g.p, y: g.y }));
  const pairedModel = paired.map(g => ({ p: g.p, y: g.y }));
  const pairedMarket = paired.map(g => ({ p: g.market, y: g.y }));
  const winFirst = wf.minPs.map(spec => {
    const allBets = [];
    for (const season of seasons) {
      const block = wf.seasons[season];
      if (block) allBets.push(...block.bets[spec.policy]);
    }
    const bets = allBets.filter(b => !b.suspect_price);
    const suspectBets = allBets.filter(b => b.suspect_price);
    const buckets = [
      { name: 'positive edge', negative: false },
      { name: '0 to -2 pts', negative: true },
      { name: '-2 to -5 pts', negative: true }
    ].map(b => ({ name: b.name, negative: b.negative, stats: betStats(bets.filter(x => edgeBucket(x.edge) === b.name)) }));
    return {
      minP: spec.minP, policy: spec.policy, all: betStats(bets),
      suspect: betStats(suspectBets), buckets, bets: allBets
    };
  });
  const skipped = [], unfit = [];
  for (const season of seasons) {
    const block = wf.seasons[season];
    if (!block || block.prior < wf.minHistory) skipped.push(season);
    else if (!block.fit) unfit.push(season);
  }
  const bySeason = seasons.map(season => {
    const gs = scored.filter(g => g.season === season);
    const dec = gs.filter(g => g.y === 0 || g.y === 1).map(g => ({ p: g.p, y: g.y }));
    const st = betStats(edgeBets.filter(b => b.season === season), { bootstrap: false });
    const block = wf.seasons[season];
    return {
      season, games: gs.length, decided: dec.length,
      brier: dec.length ? brierOf(dec) : NaN, n: st.n, roi: st.roi,
      prior: block ? block.prior : 0, fit: block ? block.fit : null
    };
  });
  const years = seasons;
  const bets = allEdgeBets.concat(...winFirst.map(w => w.bets)).map(b => Object.assign({ sport }, b));
  const priceBandNames = ['Price under 20%', 'Price 20-30%', 'Price 30-40%', 'Price 40-70%'];
  return {
    sport, missing: false, games: scored.length,
    rangeFrom: opts.fromSeason == null ? DEFAULT_FROM : opts.fromSeason,
    rangeTo: opts.throughSeason == null ? LAST_COMPLETE_SEASON : opts.throughSeason,
    yearMin: years.length ? years[0] : null, yearMax: years.length ? years[years.length - 1] : null,
    model: {
      n: modelRows.length,
      brier: modelRows.length ? brierOf(modelRows) : NaN,
      logLoss: modelRows.length ? logLossOf(modelRows) : NaN
    },
    paired: {
      n: paired.length,
      modelBrier: pairedModel.length ? brierOf(pairedModel) : NaN,
      marketBrier: pairedMarket.length ? brierOf(pairedMarket) : NaN,
      modelLog: pairedModel.length ? logLossOf(pairedModel) : NaN,
      marketLog: pairedMarket.length ? logLossOf(pairedMarket) : NaN
    },
    bins: calibrationBins(modelRows),
    edge: {
      all: betStats(edgeBets),
      suspect: betStats(suspectEdgeBets),
      moneyline: betStats(edgeBets.filter(b => b.side === 'mlH' || b.side === 'mlA')),
      spread: betStats(edgeBets.filter(b => b.side === 'spH' || b.side === 'spA')),
      total: betStats(edgeBets.filter(b => b.side === 'ov' || b.side === 'un')),
      priceBands: priceBandNames.map(name => ({
        name, stats: betStats(edgeBets.filter(b => edgePriceBand(b.price) === name))
      }))
    },
    winFirst, skipped, unfit, minHistory: wf.minHistory, bySeason, bets,
    predictions: scored.map(g => ({ game_id: g.game_id, season: g.season, p: g.p, y: g.y, market: g.market }))
  };
}

function pad(s, n) { s = String(s); return s.length >= n ? s : ' '.repeat(n - s.length) + s; }
function padEnd(s, n) { s = String(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); }
function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function f3(x) { return Number.isFinite(x) ? x.toFixed(3) : 'n/a'; }
function pct(x) { return Number.isFinite(x) ? (100 * x).toFixed(1) + '%' : 'n/a'; }
function pctSigned(x) {
  if (!Number.isFinite(x)) return 'n/a';
  return (x > 0 ? '+' : '') + (100 * x).toFixed(1) + '%';
}
function unitsText(x) {
  if (!Number.isFinite(x)) return 'n/a';
  return (x > 0 ? '+' : '') + x.toFixed(3);
}
function binLabel(b) { return Math.round(b.lo * 100) + '-' + Math.round(b.hi * 100) + '%'; }

function isNotProven(s) {
  return Number.isFinite(s.roiLo) && Number.isFinite(s.roiHi) && s.roiLo <= 0 && s.roiHi >= 0;
}

function resultNote(s, note) {
  const notes = [];
  if (isNotProven(s)) notes.push('not proven');
  if (note) notes.push(note);
  return notes.join('; ');
}

function formatGroup(label, s, note) {
  const rec = s.wins + '-' + s.losses + '-' + s.pushes;
  const range = Number.isFinite(s.roiLo) ? pctSigned(s.roiLo) + ' to ' + pctSigned(s.roiHi) : 'n/a';
  const dd = Number.isFinite(s.drawdown) ? s.drawdown.toFixed(2) : 'n/a';
  let line = '  ' + padEnd(label, 16) + ' n=' + pad(s.n, 5)
    + '  ' + padEnd(rec, 14)
    + '  win ' + padEnd(pct(s.winRate), 6)
    + '  model ' + padEnd(pct(s.avgModel), 6)
    + '  price ' + padEnd(pct(s.avgPrice), 6)
    + '  units ' + padEnd(unitsText(s.units), 9)
    + '  ROI ' + padEnd(pctSigned(s.roi), 8)
    + '  (95% ' + range + ')'
    + '  drawdown ' + dd;
  const fullNote = resultNote(s, note);
  if (fullNote) line += '  ' + fullNote;
  return line;
}

function summaryLine(rep) {
  const e = rep.edge.all;
  const w = rep.winFirst.find(x => x.policy === 'win-first-65') || rep.winFirst[1];
  const modelBrier = rep.paired.n ? rep.paired.modelBrier : rep.model.brier;
  const marketBrier = rep.paired.n ? rep.paired.marketBrier : NaN;
  const range = Number.isFinite(e.roiLo) ? pctSigned(e.roiLo) + ' to ' + pctSigned(e.roiHi) : 'n/a';
  return 'SUMMARY ' + rep.sport + ': model Brier ' + f3(modelBrier) + ' vs market ' + f3(marketBrier)
    + '; edge-first ' + e.n + ' bets ROI ' + pctSigned(e.roi) + ' (range ' + range + ')' + (isNotProven(e) ? ' not proven' : '')
    + '; win-first-65 ' + w.all.n + ' bets win ' + pct(w.all.winRate) + ' at avg price ' + pct(w.all.avgPrice)
    + ', ROI ' + pctSigned(w.all.roi) + (isNotProven(w.all) ? ' not proven' : '');
}

function textReport(rep) {
  const name = rep.sport === 'nfl' ? 'NFL' : 'CFB';
  const span = ' ' + rep.rangeFrom + '-' + rep.rangeTo;
  const lines = [
    '=== ' + name + span + ': ' + commas(rep.games) + ' games with a spread ===',
    ...ASSUMPTIONS, '',
    'Win probability: model Brier ' + f3(rep.model.brier) + ', log loss ' + f3(rep.model.logLoss) + ' (n=' + commas(rep.model.n) + ')',
    'Same games with moneylines: model Brier ' + f3(rep.paired.modelBrier) + ' vs market ' + f3(rep.paired.marketBrier)
      + ' | log loss ' + f3(rep.paired.modelLog) + ' vs ' + f3(rep.paired.marketLog) + ' (n=' + commas(rep.paired.n) + ')',
    '',
    'Calibration (model home-win probability on decided games):',
    '  bin          n    avg predicted   actual'
  ];
  for (const b of rep.bins) lines.push('  ' + padEnd(binLabel(b), 10) + pad(commas(b.n), 7) + '   ' + padEnd(pct(b.avg), 14) + '  ' + pct(b.actual));
  lines.push('', 'Edge-first (site pick: edge >= 3 pts, EV > 0, price <= 70%):');
  lines.push(formatGroup('All', rep.edge.all));
  lines.push(formatGroup('Moneyline', rep.edge.moneyline));
  lines.push(formatGroup('Spread', rep.edge.spread));
  lines.push(formatGroup('Total', rep.edge.total));
  for (const b of rep.edge.priceBands) lines.push(formatGroup(b.name, b.stats));
  lines.push(formatGroup('suspect price (check data)', rep.edge.suspect));
  lines.push('');
  if (rep.skipped.length) lines.push('Walk-forward skipped seasons with fewer than ' + rep.minHistory + ' earlier games: ' + rep.skipped.join(', ') + '.');
  else lines.push('Walk-forward: every season had at least ' + rep.minHistory + ' earlier games.');
  if (rep.unfit.length) lines.push('No recalibration (fewer than 2 earlier decided games): ' + rep.unfit.join(', ') + '.');
  for (const w of rep.winFirst) {
    lines.push('Win-first ' + Math.round(w.minP * 100) + '%:');
    lines.push(formatGroup('All', w.all));
    for (const b of w.buckets) lines.push(formatGroup(b.name, b.stats, bucketNote(b.negative, b.stats.roi)));
    lines.push(formatGroup('suspect price (check data)', w.suspect));
  }
  lines.push('', 'By season:', '  season   games   Brier   edge n      ROI');
  for (const s of rep.bySeason) {
    lines.push('  ' + padEnd(String(s.season), 8) + pad(commas(s.games), 6) + '   ' + padEnd(f3(s.brier), 7) + '  ' + pad(String(s.n), 6) + '   ' + pctSigned(s.roi));
  }
  lines.push('', 'CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (tools/live-odds.js) going forward.');
  return lines.join('\n');
}

function mdGroupRows(groups) {
  return groups.map(g => '| ' + g.label + ' | ' + g.stats.n + ' | ' + g.stats.wins + '-' + g.stats.losses + '-' + g.stats.pushes
    + ' | ' + pct(g.stats.winRate) + ' | ' + pct(g.stats.avgModel) + ' | ' + pct(g.stats.avgPrice)
    + ' | ' + unitsText(g.stats.units) + ' | ' + pctSigned(g.stats.roi)
    + ' | ' + (Number.isFinite(g.stats.roiLo) ? pctSigned(g.stats.roiLo) + ' to ' + pctSigned(g.stats.roiHi) : 'n/a')
    + ' | ' + (Number.isFinite(g.stats.drawdown) ? g.stats.drawdown.toFixed(2) : 'n/a')
    + ' | ' + resultNote(g.stats, g.note) + ' |').join('\n');
}

function markdown(reports, summaries) {
  const lines = [
    '# v5 current-model backtest', '',
    'Current market-anchored model in `js/core/model.js`, priced from the closing spread, total and moneyline before kickoff. This is not measured performance of a future fitted model.',
    ''
  ];
  lines.push(...ASSUMPTIONS.map(a => a), '');
  for (const rep of reports) {
    if (rep.missing) { lines.push('## ' + rep.sport, '', rep.message, ''); continue; }
    const name = rep.sport === 'nfl' ? 'NFL' : 'CFB';
    const span = ' ' + rep.rangeFrom + '-' + rep.rangeTo;
    lines.push('## ' + name + span + ': ' + commas(rep.games) + ' games with a spread', '');
    lines.push('Win probability: model Brier ' + f3(rep.model.brier) + ', log loss ' + f3(rep.model.logLoss) + ' (n=' + commas(rep.model.n) + ').');
    lines.push('');
    lines.push('Same games with moneylines (n=' + commas(rep.paired.n) + '): model Brier ' + f3(rep.paired.modelBrier) + ' vs market ' + f3(rep.paired.marketBrier) + '; log loss ' + f3(rep.paired.modelLog) + ' vs ' + f3(rep.paired.marketLog) + '.');
    lines.push('', '| bin | n | avg predicted | actual home win rate |', '|---|---:|---:|---:|');
    for (const b of rep.bins) lines.push('| ' + binLabel(b) + ' | ' + b.n + ' | ' + pct(b.avg) + ' | ' + pct(b.actual) + ' |');
    lines.push('', '### Edge-first', '', '| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |', '|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|');
    lines.push(mdGroupRows([
      { label: 'All', stats: rep.edge.all },
      { label: 'Moneyline', stats: rep.edge.moneyline },
      { label: 'Spread', stats: rep.edge.spread },
      { label: 'Total', stats: rep.edge.total },
      ...rep.edge.priceBands.map(b => ({ label: b.name, stats: b.stats })),
      { label: 'suspect price (check data)', stats: rep.edge.suspect }
    ]));
    if (rep.skipped.length) lines.push('', 'Walk-forward skipped seasons with fewer than ' + rep.minHistory + ' earlier games: ' + rep.skipped.join(', ') + '.');
    else lines.push('', 'Walk-forward: every season had at least ' + rep.minHistory + ' earlier games.');
    if (rep.unfit.length) lines.push('', 'No recalibration (fewer than 2 earlier decided games): ' + rep.unfit.join(', ') + '.');
    for (const w of rep.winFirst) {
      lines.push('', '### Win-first ' + Math.round(w.minP * 100) + '%', '', '| group | n | W-L-P | win rate | model | price | units | ROI | 95% range | drawdown | note |', '|---|---:|---|---:|---:|---:|---:|---:|---|---:|---|');
      const groups = [{ label: 'All', stats: w.all }]
        .concat(w.buckets.map(b => ({ label: b.name, stats: b.stats, note: bucketNote(b.negative, b.stats.roi) })))
        .concat([{ label: 'suspect price (check data)', stats: w.suspect }]);
      lines.push(mdGroupRows(groups));
    }
    lines.push('', '### By season', '', '| season | games | model Brier | edge-first n | ROI |', '|---|---:|---:|---:|---:|');
    for (const s of rep.bySeason) lines.push('| ' + s.season + ' | ' + s.games + ' | ' + f3(s.brier) + ' | ' + s.n + ' | ' + pctSigned(s.roi) + ' |');
    lines.push('', 'CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (`tools/live-odds.js`) going forward.', '');
  }
  if (summaries.length) {
    lines.push('## Summary', '');
    for (const s of summaries) lines.push(s);
    lines.push('');
  }
  return lines.join('\n');
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function fmtCsv(x) {
  if (!Number.isFinite(x)) return '';
  if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
  return String(Math.round(x * 1e6) / 1e6);
}
function toCsv(bets) {
  const order = { 'edge-first': 0, 'win-first-60': 1, 'win-first-65': 2, 'win-first-70': 3 };
  const rows = bets.slice().sort((a, b) => (a.season - b.season) || String(a.kickoff_utc).localeCompare(String(b.kickoff_utc))
    || String(a.game_id).localeCompare(String(b.game_id)) || ((order[a.policy] ?? 9) - (order[b.policy] ?? 9)) || String(a.side).localeCompare(String(b.side)));
  const lines = ['game_id,season,policy,side,model_p,price,edge,odds,result'];
  for (const b of rows) lines.push([csvCell(b.game_id), b.season, b.policy, b.side, fmtCsv(b.model_p), fmtCsv(b.price), fmtCsv(b.edge), fmtCsv(b.odds), b.result].join(','));
  return lines.join('\n') + '\n';
}

function byKick(a, b) {
  return String(a.kickoff_utc).localeCompare(String(b.kickoff_utc)) || String(a.game_id).localeCompare(String(b.game_id));
}

function loadSport(sport, fromSeason = DEFAULT_FROM, throughSeason = LAST_COMPLETE_SEASON) {
  const file = path.join(C.DATA, 'clean', sport, 'games.csv');
  if (!fs.existsSync(file)) return null;
  return C.readGames(file).filter(g => keepGame(sport, g, fromSeason, throughSeason)).sort(byKick);
}

function optionsFromArgv(argv) {
  const args = argv.slice(2);
  let sport = null, fromSeason = DEFAULT_FROM;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--sport') sport = args[++i];
    else if (args[i].startsWith('--sport=')) sport = args[i].slice('--sport='.length);
    else if (args[i] === '--from') fromSeason = Number(args[++i]);
    else if (args[i].startsWith('--from=')) fromSeason = Number(args[i].slice('--from='.length));
    else { console.error('Unknown argument: ' + args[i]); process.exit(1); }
  }
  if (!Number.isInteger(fromSeason) || fromSeason > LAST_COMPLETE_SEASON) {
    console.error('Invalid --from season: ' + fromSeason + '. Use an integer no later than ' + LAST_COMPLETE_SEASON + '.');
    process.exit(1);
  }
  const sports = sport == null ? ['nfl', 'cfb'] : [sport];
  if (sport != null && sport !== 'nfl' && sport !== 'cfb') {
    console.error('Unknown sport: ' + sport + '. Use nfl or cfb.');
    process.exit(1);
  }
  return { sports, fromSeason, throughSeason: LAST_COMPLETE_SEASON };
}

function writeOutputs(reports, summaries) {
  const mdPath = path.join(__dirname, 'results', 'v5-current-model.md');
  const jsonPath = path.join(__dirname, 'results', 'v5-current-model.json');
  const csvPath = path.join(C.DATA, 'backtests', 'v5-current-model-bets.csv');
  const replacer = (k, v) => typeof v === 'number' && !Number.isFinite(v) ? null : v;
  const body = {
    generated_at: new Date().toISOString(),
    seed: SEED,
    bootstrap_resamples: BOOT_N,
    assumptions: ASSUMPTIONS,
    clv: 'CLV is not measurable here, because every bet is at the closing line. Real CLV comes from the live odds log (tools/live-odds.js) going forward.',
    summaries,
    sports: reports
  };
  fs.mkdirSync(path.dirname(mdPath), { recursive: true });
  fs.writeFileSync(mdPath, markdown(reports, summaries));
  fs.writeFileSync(jsonPath, JSON.stringify(body, replacer, 2) + '\n');
  const bets = [];
  for (const rep of reports) if (rep.bets) bets.push(...rep.bets);
  fs.mkdirSync(path.dirname(csvPath), { recursive: true });
  fs.writeFileSync(csvPath, toCsv(bets));
}

function main() {
  const texts = [], reports = [];
  const opts = optionsFromArgv(process.argv);
  for (const sport of opts.sports) {
    const games = loadSport(sport, opts.fromSeason, opts.throughSeason);
    if (games == null) {
      const message = 'No data/clean/' + sport + '/games.csv yet: run node model/build/' + sport + '.js';
      console.log(message);
      reports.push({ sport, missing: true, message });
      continue;
    }
    const scored = games.map(g => scoreGame(sport, g));
    const rep = buildReport(sport, scored, walkForward(scored), opts);
    reports.push(rep);
    texts.push(textReport(rep));
  }
  if (texts.length) console.log(texts.join('\n\n'));
  const summaries = reports.filter(r => !r.missing).map(summaryLine);
  if (summaries.length) console.log(summaries.join('\n'));
  writeOutputs(reports, summaries);
}

module.exports = {
  amP, payout, num, settle, homeLabel, logit, sigmoid, fitLogistic, calibrate,
  pickWinFirst, edgeBucket, bucketNote, walkForward, bootstrapRoi, betStats,
  maxDrawdown, unitProfit, pregameInput, scoreGame, keepGame, buildReport,
  marketProbability, suspectPrice, edgePriceBand, isNotProven, optionsFromArgv,
  textReport, summaryLine, markdown
};

if (require.main === module) main();
