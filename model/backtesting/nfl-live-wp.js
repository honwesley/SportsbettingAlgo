#!/usr/bin/env node
'use strict';
// NFL live win-probability backtest ("win first": who wins, how sure).
//
//   node model/backtesting/nfl-live-wp.js            test with saved settings -> results/nfl-live-wp.md/json
//   node model/backtesting/nfl-live-wp.js --tune     re-pick settings on 2015-2020 only (slow, ~20 min)
//   options: --every N (use every Nth play, default 3)  --sims N (default 500)
//
// Train/tune: 2015-2020. Test: 2021-2026 (never used for tuning).
// Possession tables for season Y use seasons Y-7..Y-1 only; team ratings use
// only games already played. Nothing from the test game's future is used.
const fs = require('fs');
const path = require('path');
const S = require('../live/nfl-pbp-states.js');
const M = require('../live/nfl-live-sim.js');

const ROOT = path.join(__dirname, '..', '..');
const PARAMS = path.join(ROOT, 'model', 'live', 'nfl-live-params.json');
const OUT = path.join(__dirname, 'results');
const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf('--' + name); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

const TUNE = [2015, 2016, 2017, 2018, 2019, 2020];
const TEST = [2021, 2022, 2023, 2024, 2025, 2026];
const CHECKPOINTS = [
  ['Kickoff', 3600], ['End of Q1', 2700], ['Halftime', 1800], ['Start of Q4', 900],
  ['5 min left', 300], ['2 min left', 120],
];
const BANDS = [0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99];

function loadData(cache) {
  if (cache && fs.existsSync(cache)) { const D = require('v8').deserialize(fs.readFileSync(cache)); return { games: new Map(D.games.map(g => [g.id, g])), plays: D.plays, drives: D.drives }; }
  const years = []; for (let y = 2011; y <= 2026; y++) years.push(y);
  const d = S.load(years);
  if (cache) fs.writeFileSync(cache, require('v8').serialize({ games: [...d.games.values()], plays: d.plays, drives: d.drives }));
  return d;
}

function setup(D) {
  // League yardstick from 2011-2014 only (before any tune/test season).
  const expected = M.expectedTable(D.drives.filter(d => d.season <= 2014));
  const ratings = M.walkRatings(D.games, D.drives, expected);
  const drivesByGame = new Map();
  for (const d of D.drives) { if (!drivesByGame.has(d.g)) drivesByGame.set(d.g, []); drivesByGame.get(d.g).push(d); }
  const tables = new Map();
  const tableFor = y => { if (!tables.has(y)) tables.set(y, M.buildTables(D.plays.filter(p => p.season < y && p.season >= y - 7))); return tables.get(y); };
  return { expected, ratings, drivesByGame, tableFor };
}

// Win probability for the home team at play p, under settings P.
function predict(ctx, D, p, P, rand) {
  const g = D.games.get(p.g);
  const r = ctx.ratings.get(g.id);
  const er = M.edgeFromRatings(r), es = M.edgeFromSpread(g.spread);
  let edge, home;
  if (P.source === 'spread' && es) { edge = es; home = 0; }
  else if (P.source === 'blend' && es) { edge = { home: (er.home + es.home) / 2, away: (er.away + es.away) / 2 }; home = P.home / 2; }
  else { edge = er; home = P.home; }
  if (P.formW) {
    const f = M.inGameForm(ctx.drivesByGame.get(g.id) || [], p.seq, g.home, ctx.expected);
    edge = { home: edge.home + P.formW * f.home, away: edge.away + P.formW * f.away };
  }
  const state = { half: p.half, t: p.t, diff: p.diff, yard: p.yard, down: p.down, togo: p.togo, offHome: p.home, toDef: p.toDef, recv2Home: g.recv2 == null ? null : g.recv2 === g.home };
  return M.simulate(ctx.tableFor(g.season), state, edge, { ...M.SIM, k: P.k, sigma: P.sigma, home, n: P.n }, rand);
}

const outcome = g => (g.hs > g.as ? 1 : g.hs < g.as ? 0 : 0.5);
function sampleStates(D, seasons, every) {
  const want = new Set(seasons);
  return D.plays.filter(p => want.has(p.season) && p.half <= 2).filter((p, i) => i % every === 0);
}

function score(rows) {
  let ll = 0, br = 0, n = 0;
  for (const r of rows) { const q = Math.min(0.999, Math.max(0.001, r.p)); ll -= r.y * Math.log(q) + (1 - r.y) * Math.log(1 - q); br += (r.p - r.y) ** 2; n++; }
  return { n, logLoss: ll / n, brier: br / n };
}

function tune(D, ctx) {
  const every = +opt('every', 12), sims = +opt('sims', 200);
  const states = sampleStates(D, TUNE, every);
  const results = [];
  for (const source of ['ratings', 'spread', 'blend'])
    for (const k of [1, 1.5, 2])
      for (const sigma of [0.6, 0.9, 1.2])
        for (const formW of [0, 0.5, 1]) {
          const P = { source, k, sigma, formW, home: M.SIM.home, n: sims };
          const rand = M.rng(11); // same random numbers for every setting
          const rows = states.map(p => ({ p: predict(ctx, D, p, P, rand), y: outcome(D.games.get(p.g)) }));
          const s = score(rows); results.push({ ...P, logLoss: s.logLoss, brier: s.brier });
          console.log(source, 'k', k, 'sigma', sigma, 'form', formW, 'logloss', s.logLoss.toFixed(4), 'brier', s.brier.toFixed(4));
        }
  const best = {};
  for (const r of results) if (!best[r.source] || r.logLoss < best[r.source].logLoss) best[r.source] = r;
  const saved = { tunedOn: TUNE, states: states.length, sims, picked: best, main: Object.values(best).sort((a, b) => a.logLoss - b.logLoss)[0].source, note: 'Picked by lowest log loss on 2015-2020 states. Do not re-tune on test seasons.' };
  fs.writeFileSync(PARAMS, JSON.stringify(saved, null, 2) + '\n');
  console.log('saved', path.relative(ROOT, PARAMS), JSON.stringify(best));
}

function pct(x) { return (100 * x).toFixed(1) + '%'; }
function bandOf(c) { let b = BANDS[0]; for (const x of BANDS) if (c >= x) b = x; return b; }
function bandName(b) { const i = BANDS.indexOf(b); return i === BANDS.length - 1 ? '99%+' : `${Math.round(b * 100)}-${Math.round(BANDS[i + 1] * 100)}%`; }

// Confident-call table: in each confidence band, how often the called team won.
function hitTable(rows, key = 'p') {
  const m = new Map();
  for (const r of rows) {
    if (r.y === 0.5 || r[key] == null) continue;
    const pHome = r[key], conf = Math.max(pHome, 1 - pHome), won = pHome >= 0.5 ? r.y : 1 - r.y;
    const b = bandOf(conf); const e = m.get(b) || { n: 0, conf: 0, won: 0 }; e.n++; e.conf += conf; e.won += won; m.set(b, e);
  }
  return BANDS.filter(b => m.has(b)).map(b => { const e = m.get(b); return { band: bandName(b), n: e.n, said: e.conf / e.n, won: e.won / e.n }; });
}
// At or above a threshold.
function atLeast(rows, th, key = 'p') {
  let n = 0, won = 0;
  for (const r of rows) { if (r.y === 0.5 || r[key] == null) continue; const c = Math.max(r[key], 1 - r[key]); if (c < th) continue; n++; won += r[key] >= 0.5 ? r.y : 1 - r.y; }
  return { n, won: n ? won / n : null };
}

// What betting the call would have returned, priced off nflverse's market-based
// win chance (vegas_wp) plus a 4.5% sportsbook cut. There is no free archive of
// real live moneylines; this is a stand-in, not real prices.
function betReturn(rows, th, vig = 0.045) {
  let n = 0, profit = 0;
  for (const r of rows) {
    if (r.y === 0.5 || r.vhwp == null) continue;
    const c = Math.max(r.p, 1 - r.p); if (c < th) continue;
    const homeSide = r.p >= 0.5, mkt = homeSide ? r.vhwp : 1 - r.vhwp;
    const implied = Math.min(0.995, mkt * (1 + vig)); if (implied <= 0) continue;
    const dec = 1 / implied; const won = homeSide ? r.y : 1 - r.y;
    profit += won ? dec - 1 : -1; n++;
  }
  return { n, roi: n ? profit / n : null };
}

function test(D, ctx, params) {
  const every = +opt('every', 3), sims = +opt('sims', 500);
  const states = sampleStates(D, TEST, every);
  const variants = Object.keys(params.picked);
  const rows = [];
  const rands = Object.fromEntries(variants.map(v => [v, M.rng(23)]));
  const t0 = Date.now();
  for (const p of states) {
    const g = D.games.get(p.g);
    const row = { g: p.g, season: p.season, gt: p.gt, half: p.half, y: outcome(g), hwp: p.hwp, vhwp: p.vhwp };
    for (const v of variants) row[v] = predict(ctx, D, p, { ...params.picked[v], n: sims }, rands[v]);
    row.p = row[params.main];
    rows.push(row);
  }
  const secs = (Date.now() - t0) / 1000;
  // Checkpoints: first state at/after each moment in each game.
  const byGame = new Map(); for (const r of rows) { if (!byGame.has(r.g)) byGame.set(r.g, []); byGame.get(r.g).push(r); }
  const checkpoint = {};
  for (const [name, gt] of CHECKPOINTS) {
    checkpoint[name] = [];
    for (const list of byGame.values()) { const r = list.find(x => x.gt <= gt); if (r && gt - r.gt < 240) checkpoint[name].push(r); }
  }
  const variantScores = Object.fromEntries([...variants, 'hwp', 'vhwp'].map(v => [v, score(rows.filter(r => r[v] != null).map(r => ({ p: r[v], y: r.y })))]));
  const res = {
    generated: new Date().toISOString(), testSeasons: TEST, states: rows.length, games: byGame.size, every, sims, seconds: secs,
    params, variantScores,
    hitAll: hitTable(rows), hitAllMarket: hitTable(rows, 'vhwp'), hitAllRatings: hitTable(rows, 'ratings'),
    checkpoints: Object.fromEntries(Object.entries(checkpoint).map(([k, list]) => [k, {
      n: list.length, score: score(list.map(r => ({ p: r.p, y: r.y }))),
      callRight: atLeast(list, 0.5), at70: atLeast(list, 0.7), at80: atLeast(list, 0.8), at90: atLeast(list, 0.9),
    }])),
    q4Hits: hitTable(rows.filter(r => r.gt <= 900)),
    bets: Object.fromEntries([0.7, 0.8, 0.9].map(th => [th, betReturn(rows, th)])),
    bySeason: Object.fromEntries(TEST.map(y => [y, { ...score(rows.filter(r => r.season === y)), at80: atLeast(rows.filter(r => r.season === y), 0.8) }])),
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'nfl-live-wp.json'), JSON.stringify(res, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'nfl-live-wp.md'), report(res));
  console.log(report(res));
}

function report(r) {
  const L = [];
  const names = { ratings: 'Team scoring ability only (no betting line)', spread: 'Pregame betting line only', blend: 'Both', hwp: 'nflverse WP, no line (reference)', vhwp: 'nflverse WP with line (reference)' };
  L.push('# NFL live win probability: backtest', '');
  L.push(`Generated ${r.generated.slice(0, 10)}. Test seasons ${r.testSeasons[0]}-${r.testSeasons[r.testSeasons.length - 1]} (2026 through the latest week), ${r.games} games, ${r.states} game moments (every ${r.every}th play), ${r.sims} simulated finishes per moment. Settings were picked on 2015-2020 only.`, '');
  L.push('How it works: from any moment, play the rest of the game out possession by possession many times. Each possession is drawn from real NFL possessions that started in the same spot (half, clock, score, field position, down) and tilted by how well this offense scores and this defense stops drives (points per drive above average, from games already played), plus how each offense has done so far today.', '');
  L.push('## Accuracy by model', '', '| Model | Log loss | Brier |', '|---|---|---|');
  for (const [k, s] of Object.entries(r.variantScores)) L.push(`| ${names[k] || k}${k === r.params.main ? ' **(main model)**' : ''} | ${s.logLoss.toFixed(4)} | ${s.brier.toFixed(4)} |`);
  L.push('', 'Lower is better. The two nflverse rows were fit on data that includes the test seasons, so they have a small head start.', '');
  L.push('"Pregame betting line" only sets how good each team is before kickoff. After that, everything comes from the game itself (score, clock, ball, field position, down, timeouts) and how each offense has done today.', '');
  L.push('## When it says X%, how often does that team win? (every moment, main model)', '', '| Confidence | Moments | Said | Won |', '|---|---|---|---|');
  for (const h of r.hitAll) L.push(`| ${h.band} | ${h.n} | ${pct(h.said)} | ${pct(h.won)} |`);
  L.push('', '## Same, 4th quarter only', '', '| Confidence | Moments | Said | Won |', '|---|---|---|---|');
  for (const h of r.q4Hits) L.push(`| ${h.band} | ${h.n} | ${pct(h.said)} | ${pct(h.won)} |`);
  L.push('', '## One call per game at fixed moments', '', '| Moment | Games | Picked winner | Calls 70%+ (won) | Calls 80%+ (won) | Calls 90%+ (won) |', '|---|---|---|---|---|---|');
  const f = a => (a.n ? `${a.n} (${pct(a.won)})` : '0');
  for (const [k, c] of Object.entries(r.checkpoints)) L.push(`| ${k} | ${c.n} | ${pct(c.callRight.won)} | ${f(c.at70)} | ${f(c.at80)} | ${f(c.at90)} |`);
  L.push('', '## By season (main model)', '', '| Season | Log loss | Calls 80%+ (won) |', '|---|---|---|');
  for (const [y, s] of Object.entries(r.bySeason)) L.push(`| ${y} | ${s.n ? s.logLoss.toFixed(4) : '-'} | ${f(s.at80)} |`);
  L.push('', '## If you bet every call (stand-in prices)', '');
  L.push('No free archive of real live moneylines exists, so prices here come from nflverse\'s line-based win chance plus a 4.5% sportsbook cut. Treat this as a rough guide only.', '', '| Bet when model is at least | Bets | Return per $1 |', '|---|---|---|');
  for (const [th, b] of Object.entries(r.bets)) L.push(`| ${Math.round(th * 100)}% | ${b.n} | ${b.roi == null ? '-' : (b.roi >= 0 ? '+' : '') + (100 * b.roi).toFixed(1) + '%'} |`);
  L.push('');
  return L.join('\n') + '\n';
}

function main() {
  const t0 = Date.now();
  const D = loadData(opt('cache', null));
  console.error(`loaded ${D.games.size} games, ${D.plays.length} plays in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const ctx = setup(D);
  if (opt('tune', false)) return tune(D, ctx);
  if (!fs.existsSync(PARAMS)) { console.error('No settings yet: run with --tune first.'); process.exit(1); }
  test(D, ctx, JSON.parse(fs.readFileSync(PARAMS, 'utf8')));
}

if (require.main === module) {
  if (opt('report-only', false)) { const r = JSON.parse(fs.readFileSync(path.join(OUT, 'nfl-live-wp.json'), 'utf8')); fs.writeFileSync(path.join(OUT, 'nfl-live-wp.md'), report(r)); console.log(report(r)); }
  else main();
}
module.exports = { predict, setup, hitTable, atLeast, betReturn, score, outcome };
