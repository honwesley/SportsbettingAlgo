#!/usr/bin/env node
// Reproducible small-sample benchmark for the CURRENT Sports Algo model.
// This does not test the proposed neural networks; they have not been trained.
// It selects the 15 most recent completed, non-cancelled games with retrievable
// ESPN/DraftKings pregame odds in each modeled league, ending on 2026-12-12.

const fs = require('fs');
const path = require('path');
const { GL } = require('../../js/core/loader.js');
const M = require('../../js/core/model.js');

const OUTDIR = path.join(__dirname, 'results');
const END = '2026-12-12';
const COUNT = 15;
const PATHS = {
  nba: 'basketball/nba/scoreboard?limit=100&',
  cbb: 'basketball/mens-college-basketball/scoreboard?groups=50&limit=400&',
  nfl: 'football/nfl/scoreboard?limit=100&',
  cfb: 'football/college-football/scoreboard?groups=80&limit=300&',
  nhl: 'hockey/nhl/scoreboard?limit=100&',
  mlb: 'baseball/mlb/scoreboard?limit=100&'
};
const CORE = {
  nba: 'basketball/leagues/nba', cbb: 'basketball/leagues/mens-college-basketball',
  nfl: 'football/leagues/nfl', cfb: 'football/leagues/college-football',
  nhl: 'hockey/leagues/nhl', mlb: 'baseball/leagues/mlb'
};
const DAYS = { nba: 14, cbb: 7, nfl: 45, cfb: 35, nhl: 14, mlb: 55 };
const ENDS = { nba: END, cbb: END, nfl: END, cfb: END, nhl: END, mlb: '2026-10-31' };

const day = (s, minus) => {
  const [y, m, d] = s.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d - minus));
  return x.toISOString().slice(0, 10);
};
const compact = s => s.replace(/-/g, '');
const n = v => { const x = Number(String(v ?? '').replace(/[+−]/g, m => m === '−' ? '-' : '')); return Number.isFinite(x) ? x : NaN; };
const p = v => GL.amP(v);
const clamp = x => Math.max(1e-9, Math.min(1 - 1e-9, x));
const r4 = x => Number.isFinite(x) ? +x.toFixed(4) : null;
const pct = (a, b) => b ? `${(100 * a / b).toFixed(1)}%` : 'n/a';

async function json(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'SportsAlgoBacktest/1.0' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function mapLimit(items, limit, fn) {
  let i = 0;
  const out = new Array(items.length);
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k], k); } catch (e) { out[k] = null; } }
  }));
  return out;
}

async function candidates(sp) {
  if (sp === 'cfb') {
    const weeks = [15, 14, 13, 12, 11, 10];
    const pages = await mapLimit(weeks, 6, async week => {
      const u = `https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?groups=80&limit=300&dates=2026&seasontype=2&week=${week}`;
      return GL.parse(await json(u)).filter(g => g.st === 'post' && g.a.score != null && g.h.score != null && !/postpon|cancel/i.test(g.sd));
    });
    const seen = new Set();
    return pages.flat().filter(Boolean).filter(g => !seen.has(g.id) && seen.add(g.id))
      .sort((a, b) => String(b.t).localeCompare(String(a.t)) || String(a.id).localeCompare(String(b.id)));
  }
  const ds = Array.from({ length: DAYS[sp] }, (_, i) => day(ENDS[sp], i));
  const pages = await mapLimit(ds, 6, async d => {
    const u = `https://site.api.espn.com/apis/site/v2/sports/${PATHS[sp]}dates=${compact(d)}`;
    return GL.parse(await json(u)).filter(g => g.st === 'post' && g.a.score != null && g.h.score != null && !/postpon|cancel/i.test(g.sd));
  });
  const seen = new Set();
  return pages.flat().filter(Boolean).filter(g => !seen.has(g.id) && seen.add(g.id))
    .sort((a, b) => String(b.t).localeCompare(String(a.t)) || String(a.id).localeCompare(String(b.id)));
}

async function odds(sp, id) {
  const u = `https://sports.core.api.espn.com/v2/sports/${CORE[sp]}/events/${id}/competitions/${id}/odds`;
  return GL.parseOdds(await json(u)).pre;
}

function input(sp, o, rounds = 3) {
  const c = M.SPORTS[sp];
  const sh = n(o.spH), total = n(o.tot);
  return {
    hs: 0, as: 0, period: 0, clock: 0, poss: 0, ytg: 75, down: NaN, dist: NaN,
    runH: 0, runA: 0, runMin: 0, pp: 2, rounds,
    preSp: sh, preTot: total, preMLh: p(o.mlH), preMLa: p(o.mlA),
    mlH: p(o.mlH), mlA: p(o.mlA), spLine: sh, spH: p(o.spHo), spA: p(o.spAo),
    totLine: total, ov: p(o.ov), un: p(o.un), dsY: NaN, dsN: NaN,
    mom: .4, thresh: .03, fee: 0, maxP: .7, bank: 1000, kelly: .25,
    sdM: c.sdM, sdT: c.sdT, blow: true
  };
}

function evaluateGame(sp, g, o, extra = {}) {
  const I = input(sp, o, extra.rounds || 3);
  const model = M.model(I, M.SPORTS[sp]);
  const wH = model.mma ? model.wH : M.sumIf(model.D.pm, x => x > 0) + (model.D.pm.get(0) || 0) / 2;
  const actualH = extra.drawOrNc ? null : g.h.win ? 1 : g.a.win ? 0 : g.h.score > g.a.score ? 1 : 0;
  const mlPick = wH >= .5 ? 'home' : 'away';
  const mlCorrect = actualH == null ? null : (mlPick === 'home') === !!actualH;
  let ats = null, total = null;
  if (sp !== 'mma' && Number.isFinite(I.preSp)) {
    const margin = g.h.score - g.a.score, homeResult = margin + I.preSp;
    const homeCoverP = M.sumIf(model.D.pm, x => x + I.preSp > 0);
    const awayCoverP = M.sumIf(model.D.pm, x => x + I.preSp < 0);
    const pickHome = homeCoverP >= awayCoverP;
    ats = { pick: pickHome ? 'home' : 'away', probability: r4(Math.max(homeCoverP, awayCoverP)), result: homeResult === 0 ? 'push' : ((homeResult > 0) === pickHome ? 'win' : 'loss') };
  }
  if (sp !== 'mma' && Number.isFinite(I.preTot)) {
    const finalTotal = g.h.score + g.a.score;
    const overP = M.sumIf(model.D.pt, x => x > I.preTot), underP = M.sumIf(model.D.pt, x => x < I.preTot);
    const over = overP >= underP;
    total = { pick: over ? 'over' : 'under', probability: r4(Math.max(overP, underP)), result: finalTotal === I.preTot ? 'push' : ((finalTotal > I.preTot) === over ? 'win' : 'loss') };
  }
  return {
    league: sp, game_id: String(g.id), start: g.t, away: g.a.loc || g.a.name, home: g.h.loc || g.h.name,
    away_score: g.a.score, home_score: g.h.score, provider: o.prov || null,
    odds: { ml_away: o.mlA, ml_home: o.mlH, home_spread: o.spH, total: o.tot },
    model: { home_win_probability: r4(wH), pick: mlPick, correct: mlCorrect }, ats, total,
    note: extra.note || null
  };
}

async function regularLeague(sp) {
  const games = await candidates(sp), selected = [];
  const checked = await mapLimit(games.slice(0, 80), 8, async g => {
    const o = await odds(sp, g.id);
    if (!o || (!Number.isFinite(p(o.mlH)) && !Number.isFinite(n(o.spH)))) return null;
    return evaluateGame(sp, g, o);
  });
  for (const x of checked) if (x && selected.length < COUNT) selected.push(x);
  return { games: selected, candidates: games.length, checked: Math.min(80, games.length) };
}

async function mmaLeague() {
  const all = [];
  for (const feed of GL.MMA_LG) {
    const u = `https://site.api.espn.com/apis/site/v2/sports/mma/${feed}/scoreboard?dates=20260101-20261212`;
    const page = await json(u);
    all.push(...GL.parseMMA(page, feed).filter(g => g.st === 'post' && g.a && g.h && g.mma));
  }
  const seen = new Set(), fights = all.filter(g => !seen.has(g.mma.cid) && seen.add(g.mma.cid))
    .sort((a, b) => String(b.t).localeCompare(String(a.t)) || String(a.id).localeCompare(String(b.id)));
  const checked = await mapLimit(fights.slice(0, 120), 8, async g => {
    const m = g.mma;
    const u = `https://sports.core.api.espn.com/v2/sports/mma/leagues/${m.feed}/events/${m.ev}/competitions/${m.cid}/odds`;
    const raw = await json(u), item = raw.items && raw.items[0], h = item && item.homeAthleteOdds || {}, a = item && item.awayAthleteOdds || {};
    const ml = x => x.moneyLine != null ? String(x.moneyLine) : x.close && x.close.moneyLine && (x.close.moneyLine.alternateDisplayValue || x.close.moneyLine.american) || null;
    const o = item && { prov: item.provider && item.provider.name || 'DraftKings', mlH: ml(h), mlA: ml(a), spH: item.spread != null ? String(item.spread) : null,
      spHo: h.spreadOdds != null ? String(h.spreadOdds) : null, spAo: a.spreadOdds != null ? String(a.spreadOdds) : null,
      tot: item.overUnder != null ? String(item.overUnder) : null, ov: item.overOdds != null ? String(item.overOdds) : null, un: item.underOdds != null ? String(item.underOdds) : null };
    if (!o || !Number.isFinite(p(o.mlH)) || !Number.isFinite(p(o.mlA))) return null;
    return evaluateGame('mma', g, o, { rounds: m.R, drawOrNc: !!(m.x && (m.x.draw || m.x.nc)), note: m.x && m.x.how });
  });
  return { games: checked.filter(Boolean).slice(0, COUNT), candidates: fights.length, checked: Math.min(120, fights.length) };
}

function summarize(games) {
  const decided = games.filter(x => x.model.correct != null), wins = decided.filter(x => x.model.correct).length;
  const brier = decided.length ? decided.reduce((s, x) => s + (x.model.home_win_probability - (x.model.correct ? (x.model.pick === 'home' ? 1 : 0) : (x.model.pick === 'home' ? 0 : 1))) ** 2, 0) / decided.length : NaN;
  // Reconstruct actual home outcome directly from pick correctness.
  const logLoss = decided.length ? decided.reduce((s, x) => {
    const y = x.model.correct ? (x.model.pick === 'home' ? 1 : 0) : (x.model.pick === 'home' ? 0 : 1);
    const q = clamp(x.model.home_win_probability); return s - y * Math.log(q) - (1 - y) * Math.log(1 - q);
  }, 0) / decided.length : NaN;
  const market = kind => {
    const xs = games.filter(x => x[kind] && x[kind].result !== 'push');
    return { n: xs.length, wins: xs.filter(x => x[kind].result === 'win').length, pushes: games.filter(x => x[kind] && x[kind].result === 'push').length };
  };
  return { n: games.length, decided: decided.length, wins, accuracy: decided.length ? wins / decided.length : null, brier: r4(brier), log_loss: r4(logLoss), ats: market('ats'), total: market('total') };
}

function mdReport(result) {
  const lines = [
    '# Fifteen-game-per-league current-model baseline', '',
    `Generated: ${result.generated_at}`, '',
    '## What this report does and does not test', '',
    'This is a reproducible **small-sample smoke test of the current deterministic Sports Algo pregame model**, not a backtest of the proposed neural networks. Those networks have not been implemented or trained. The current model is heavily anchored to the DraftKings pregame market, so its moneyline result is close to a market-favorite baseline. Fifteen games cannot establish accuracy, calibration, profitability, or a betting edge.', '',
    `Selection rule: the ${COUNT} most recent completed games/fights with retrievable ESPN/DraftKings pregame odds, searched backward from each league's fixed end date. No game was selected based on its result.`, '',
    '## Summary', '',
    '| League | Games | Moneyline | Brier | Log loss | ATS | Totals |',
    '|---|---:|---:|---:|---:|---:|---:|'
  ];
  for (const sp of result.order) {
    const x = result.leagues[sp].summary;
    lines.push(`| ${sp.toUpperCase()} | ${x.n} | ${x.wins}/${x.decided} (${pct(x.wins, x.decided)}) | ${x.brier ?? 'n/a'} | ${x.log_loss ?? 'n/a'} | ${x.ats.wins}/${x.ats.n}${x.ats.pushes ? ` + ${x.ats.pushes} push` : ''} | ${x.total.wins}/${x.total.n}${x.total.pushes ? ` + ${x.total.pushes} push` : ''} |`);
  }
  lines.push('', '## Interpretation', '',
    '- A league result above 50% in 15 games is not proof that the model is accurate; the binomial sampling interval is extremely wide.',
    '- Moneyline accuracy is naturally boosted by selecting favorites and must be compared with average price and log loss, not read alone.',
    '- ATS and total predictions at pregame are close to 50/50 by construction because the current model uses those market lines as its fair baseline.',
    '- No ROI is reported because this smoke test does not reconstruct executable timestamped prices, fees, line shopping, or slippage.',
    '- The future neural models must be evaluated on thousands of out-of-time games and timestamped live snapshots.', '');
  for (const sp of result.order) {
    const L = result.leagues[sp];
    lines.push(`## ${sp.toUpperCase()} games`, '', `Coverage: selected ${L.games.length}; found ${L.candidates} completed candidates and inspected up to ${L.checked} for odds.`, '',
      '| Date | Away at home | Final | Model home P | Pick | Result | Home spread | Total |',
      '|---|---|---:|---:|---|---|---:|---:|');
    for (const g of L.games) lines.push(`| ${g.start.slice(0, 10)} | ${g.away} at ${g.home} | ${g.away_score}-${g.home_score} | ${(100 * g.model.home_win_probability).toFixed(1)}% | ${g.model.pick} | ${g.model.correct == null ? 'void' : g.model.correct ? 'win' : 'loss'} | ${g.odds.home_spread ?? '—'} | ${g.odds.total ?? '—'} |`);
    lines.push('');
  }
  lines.push('## Accuracy conclusion', '',
    'This run is useful only as a pipeline and sanity check. It is **not sufficient to call the model accurate or inaccurate**. The decisive evaluation must use rolling season splits, thousands of games/snapshots, calibration curves, Brier/log-loss comparison with the no-vig market, and realistic delayed execution. See `../MODEL_BACKTESTING_PLAN.md` and the sport specifications.', '');
  return lines.join('\n');
}

(async () => {
  const order = ['nba', 'cbb', 'nfl', 'cfb', 'nhl', 'mlb', 'mma'];
  const leagues = {};
  for (const sp of order) {
    process.stdout.write(`Collecting ${sp.toUpperCase()}...\n`);
    const x = sp === 'mma' ? await mmaLeague() : await regularLeague(sp);
    x.summary = summarize(x.games); leagues[sp] = x;
  }
  const result = { generated_at: new Date().toISOString(), fixed_data_end: END, sample_rule: 'most recent completed games with retrievable pregame odds', count_requested: COUNT, order, leagues };
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(path.join(OUTDIR, '15-game-baseline.json'), JSON.stringify(result, null, 2) + '\n');
  fs.writeFileSync(path.join(OUTDIR, '15-game-baseline.md'), mdReport(result));
  process.stdout.write(`Wrote ${path.join(OUTDIR, '15-game-baseline.md')}\n`);
})().catch(e => { console.error(e.stack || e); process.exit(1); });

