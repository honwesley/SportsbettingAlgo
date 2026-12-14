#!/usr/bin/env node
// NFL v6.3 robustness checks: EXPLORATION ONLY. Nothing here changes the pre-registered v6.3 rules, the champion
// (v6.2), or the paper tracker. It re-runs the ridge totals walk-forward under variations to see how fragile the lead is.
// Run from the repository root (about 1-2 minutes):
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/nfl-v6.3-robust.js            # writes model/backtesting/results/nfl-v6.3-robust.md
//   node model/backtesting/nfl-v6.3-robust.js --quick    # 300 bootstrap resamples instead of 1000
'use strict';

const fs = require('fs');
const path = require('path');
const V63 = require('./nfl-v6.3.js');
const Confirm = require('./v6.2-confirm.js');
const V5 = require('./v5-current-model.js');

const QUICK = process.argv.includes('--quick');
const REPS = QUICK ? 300 : 1000;
const FROZEN = { halfLife: 8, lambda: 3000 }; // chosen by the v6.3 tuning run on 2012-2015
const TEST = { start: 2016, end: 2025, holdout: 2026 };
const OPEN_SEASONS = [2016, 2023, 2024, 2025];
const QB = ['qb_change_count', 'qb_downgrade_sum', 'qb_epa_sum', 'qb_rookie_count'];
const finite = V63.finite;

function clonePrior(prior, edit) { const copy = JSON.parse(JSON.stringify(prior)); if (edit) edit(copy); return copy; }

// Ridge-only walk-forward for one market. Returns one prediction row per game and mode (close/open).
function walk(rows, openers, prior, lambda, market = 'total', omit = new Set(), seasons = [TEST.start, TEST.holdout]) {
  const out = [];
  for (let season = seasons[0]; season <= seasons[1]; season++) {
    const model = V63.fitRidgeMarket(rows, market, season, lambda, prior, omit); if (!model) continue;
    const means = V63.trainingMeans(rows, season);
    for (const row of rows.filter(r => r.season === season && r.game.completed)) {
      const close = market === 'total' ? row.game.total_line : row.game.spread_home;
      if (finite(close)) {
        const c = V63.clipCorrection(V63.predictRidge(model, row, close, 'close', means, prior), prior);
        out.push({ row, season, week: row.week, mode: 'close', line: close, close, c, actual: V63.target(row, market, close), qbChange: row.nfl.qb_home_change + row.nfl.qb_away_change > 0 });
      }
      const op = openers.get(row.game_id), open = op ? op[market] : NaN;
      if (finite(open)) {
        const c = V63.clipCorrection(V63.predictRidge(model, row, open, 'open', means, prior), prior);
        out.push({ row, season, week: row.week, mode: 'open', line: open, close, c, actual: V63.target(row, market, open), qbChange: row.nfl.qb_home_change + row.nfl.qb_away_change > 0 });
      }
    }
  }
  return out;
}

function bets(preds, market, threshold) {
  const list = [];
  for (const p of preds) {
    if (!finite(p.c) || Math.abs(p.c) < threshold) continue;
    const side = market === 'total' ? (p.c > 0 ? 'ov' : 'un') : (p.c > 0 ? 'spH' : 'spA');
    const result = Confirm.settleAtLine(p.row.game, side, p.line);
    list.push({ season: p.season, week: p.week, result, profit: V5.unitProfit(-110, result), clv: p.mode === 'open' ? Confirm.clvPoints(market, side, p.line, p.close) : NaN });
  }
  return list;
}

const boot = (rows, stat) => V63.blockBootstrap(rows, stat, { reps: REPS });
const slopeStat = rows => V63.slope(rows, 'c', 'actual');
const meanOf = key => rows => V63.mean(rows.map(r => r[key]));
function f(x, d = 3) { return finite(x) ? x.toFixed(d) : 'n/a'; }
function pct(x) { return finite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(1) + '%' : 'n/a'; }
function ci(s, d = 3) { return f(s.estimate, d) + ' (' + f(s.lo, d) + ' to ' + f(s.hi, d) + ')'; }
function ciPct(s) { return pct(s.estimate) + ' (' + pct(s.lo) + ' to ' + pct(s.hi) + ')'; }
function label(s) { return finite(s.lo) && s.lo > 0 ? 'positive' : finite(s.hi) && s.hi < 0 ? 'NEGATIVE' : 'not proven'; }

// One summary line for a variant: closing slope 2016-25, opening CLV on openers, bets at 1.8.
function summarize(name, preds, market, threshold = 1.8) {
  const close = preds.filter(p => p.mode === 'close' && p.season <= TEST.end), open = preds.filter(p => p.mode === 'open' && OPEN_SEASONS.includes(p.season));
  const s = boot(close, slopeStat), openBets = bets(open, market, threshold), clv = boot(openBets, meanOf('clv')), closeBets = bets(close, market, threshold), roi = boot(closeBets, meanOf('profit'));
  return name.padEnd(38) + ' slope ' + ci(s).padEnd(26) + label(s).padEnd(11) + '| open CLV ' + ci(clv).padEnd(26) + 'n=' + String(openBets.length).padEnd(4) + label(clv).padEnd(11) + '| close ROI ' + ciPct(roi) + ' n=' + closeBets.length;
}

async function main() {
  const t0 = Date.now(), { prior, sha256 } = V63.loadPrior();
  const data = await V63.loadData({ prior, sha256 });
  const rows = data.allByHalfLife.get(FROZEN.halfLife), openers = data.openers, out = [];
  const say = line => { out.push(line); console.log(line); };
  say('=== NFL v6.3 ROBUSTNESS (exploration only; champion rules unchanged) ===');
  say('PRIOR SHA-256: ' + sha256 + ' | frozen settings: half-life ' + FROZEN.halfLife + ', lambda ' + FROZEN.lambda + ' | bootstrap ' + REPS + ' week-block resamples');
  say('Nothing below is a headline test. Many variants are tried, so a single "positive" line here proves nothing by itself.');
  say('');

  // 1. Base model, per season.
  const base = walk(rows, openers, prior, FROZEN.lambda);
  say('--- 1. Ridge totals by season (base model) ---');
  say('season  games  close slope (95%)              bets@1.8  ROI     | openers  open bets  mean CLV  CLV>0');
  for (let season = TEST.start; season <= TEST.holdout; season++) {
    const close = base.filter(p => p.mode === 'close' && p.season === season), open = base.filter(p => p.mode === 'open' && p.season === season);
    const s = boot(close, slopeStat), b = bets(close, 'total', 1.8), ob = bets(open, 'total', 1.8);
    const roi = b.length ? V63.mean(b.map(x => x.profit)) : NaN, clv = ob.length ? V63.mean(ob.map(x => x.clv)) : NaN, pos = ob.length ? ob.filter(x => x.clv > 0).length / ob.length : NaN;
    say(String(season).padEnd(8) + String(close.length).padEnd(7) + ci(s).padEnd(33) + String(b.length).padEnd(10) + pct(roi).padEnd(8) + '| ' + String(open.length).padEnd(9) + String(ob.length).padEnd(11) + f(clv).padEnd(10) + (finite(pos) ? (100 * pos).toFixed(0) + '%' : 'n/a') + (season === TEST.holdout ? '  (holdout)' : ''));
  }
  const eras = [['2016-2020', 2016, 2020], ['2021-2025', 2021, 2025]];
  for (const [name, a, b] of eras) { const close = base.filter(p => p.mode === 'close' && p.season >= a && p.season <= b); say('era ' + name + ': close slope ' + ci(boot(close, slopeStat)) + ', n=' + close.length); }
  say('');

  // 2. Opening vs closing on the same games, and the bet threshold.
  say('--- 2. Opening vs closing line, same games (seasons with openers: ' + OPEN_SEASONS.join(', ') + ') ---');
  const openGames = new Set(base.filter(p => p.mode === 'open' && OPEN_SEASONS.includes(p.season)).map(p => p.row.game_id));
  for (const mode of ['close', 'open']) { const set = base.filter(p => p.mode === mode && openGames.has(p.row.game_id)); say(mode.padEnd(6) + 'slope ' + ci(boot(set, slopeStat)) + ', n=' + set.length + ', mean |correction| ' + f(V63.mean(set.map(p => Math.abs(p.c))), 2)); }
  const moves = base.filter(p => p.mode === 'open' && OPEN_SEASONS.includes(p.season)).map(p => ({ ...p, move: p.close - p.line }));
  say('does the correction predict the line MOVE (close - open) on every game, bet or not? slope ' + ci(boot(moves, rows => V63.slope(rows, 'c', 'move'))) + ', n=' + moves.length);
  say('threshold sweep at the open (fixed rule is 1.8; others shown only to see the shape):');
  for (const th of [0.5, 1.0, 1.5, 1.8, 2.5, 3.0]) {
    const open = base.filter(p => p.mode === 'open' && OPEN_SEASONS.includes(p.season)), ob = bets(open, 'total', th), clv = boot(ob, meanOf('clv')), roi = boot(ob, meanOf('profit'));
    say('  >= ' + String(th).padEnd(4) + ' bets ' + String(ob.length).padEnd(5) + ' CLV ' + ci(clv).padEnd(26) + ' ROI at open ' + ciPct(roi));
  }
  say('');

  // 3. QB lead sensitivity.
  say('--- 3. How much rides on the QB features (totals) ---');
  say(summarize('base (all features)', base, 'total'));
  say(summarize('drop all QB features', walk(rows, openers, prior, FROZEN.lambda, 'total', new Set(QB)), 'total'));
  const nonQb = prior.total.filter(item => !QB.includes(item.name) && item.name !== 'intercept').map(item => item.name);
  say(summarize('QB features only (+ intercept)', walk(rows, openers, prior, FROZEN.lambda, 'total', new Set(nonQb)), 'total'));
  for (const name of QB) say(summarize('drop ' + name, walk(rows, openers, prior, FROZEN.lambda, 'total', new Set([name])), 'total'));
  say(summarize('zero priors (all starts 0, same fences)', walk(rows, openers, clonePrior(prior, p => p.total.forEach(item => { item.start = Math.max(item.min, Math.min(item.max, 0)); })), FROZEN.lambda), 'total'));
  say(summarize('no fences (+/-100), same priors', walk(rows, openers, clonePrior(prior, p => p.total.forEach(item => { item.min = -100; item.max = 100; })), FROZEN.lambda), 'total'));
  say(summarize('QB change prior doubled (-1.6)', walk(rows, openers, clonePrior(prior, p => { p.total.find(i => i.name === 'qb_change_count').start = -1.6; }), FROZEN.lambda), 'total'));
  say(summarize('drop line_level', walk(rows, openers, prior, FROZEN.lambda, 'total', new Set(['line_level'])), 'total'));
  const closeAll = base.filter(p => p.mode === 'close' && p.season <= TEST.end);
  for (const [name, set] of [['games WITH a QB change', closeAll.filter(p => p.qbChange)], ['games WITHOUT a QB change', closeAll.filter(p => !p.qbChange)]]) {
    const b = bets(set, 'total', 1.8), roi = boot(b, meanOf('profit'));
    say('at close, ' + name.padEnd(26) + ': n=' + String(set.length).padEnd(5) + ' slope ' + ci(boot(set, slopeStat)).padEnd(26) + ' mean correction ' + f(V63.mean(set.map(p => p.c)), 2) + ', bets ' + b.length + ', ROI ' + ciPct(roi));
  }
  say('');

  // 3b. If not QB, then what? Drop one feature group at a time.
  say('--- 3b. Drop one group at a time (totals) ---');
  const GROUPS = { efficiency_pace: ['off_epa_sum', 'def_epa_sum', 'pace_sum', 'pass_rate_sum'], streaks: ['ou_resid_sum'], weather_context: ['ctx_wind15', 'ctx_cold32', 'ctx_dome', 'short_rest_count', 'ctx_division', 'ctx_postseason', 'early_season'], injuries: ['inj_ol_sum', 'inj_skill_sum', 'inj_def_sum'], dome_only: ['ctx_dome'], division_only: ['ctx_division'] };
  for (const [name, list] of Object.entries(GROUPS)) say(summarize('drop ' + name, walk(rows, openers, prior, FROZEN.lambda, 'total', new Set(list)), 'total'));
  for (const [name, keep] of Object.entries({ 'efficiency+pace only': GROUPS.efficiency_pace, 'weather/context only': GROUPS.weather_context })) {
    const omit = new Set(prior.total.map(i => i.name).filter(n => n !== 'intercept' && !keep.includes(n)));
    say(summarize(name + ' (+ intercept)', walk(rows, openers, prior, FROZEN.lambda, 'total', omit), 'total'));
  }
  // 2014-2015 have openers too, but sit in the tuning window (lambda/half-life were picked on their closing MSE).
  const early = walk(rows, openers, prior, FROZEN.lambda, 'total', new Set(), [2014, 2015]).filter(p => p.mode === 'open'), eb = bets(early, 'total', 1.8);
  say('2014-2015 openers (tuning window, so only semi-fresh): bets ' + eb.length + ', CLV ' + ci(boot(eb, meanOf('clv'))) + ', line-move slope ' + ci(boot(early.map(p => ({ ...p, move: p.close - p.line })), r => V63.slope(r, 'c', 'move'))));
  say('');

  // 4. Tuning sensitivity: lambda and half-life (the frozen pair was chosen on 2012-2015 only).
  say('--- 4. Tuning sensitivity (frozen: half-life ' + FROZEN.halfLife + ', lambda ' + FROZEN.lambda + ') ---');
  for (const lambda of [100, 1000, 3000, 10000, 30000]) say(summarize('lambda ' + lambda + ', half-life ' + FROZEN.halfLife, walk(rows, openers, prior, lambda), 'total'));
  for (const hl of [4, 6, 12]) { const r = data.allByHalfLife.get(hl); if (r) say(summarize('half-life ' + hl + ', lambda ' + FROZEN.lambda, walk(r, openers, prior, FROZEN.lambda), 'total')); }
  say('');

  // 5. Spreads, for completeness.
  say('--- 5. Spreads (expected: nothing) ---');
  say(summarize('ridge spreads, base', walk(rows, openers, prior, FROZEN.lambda, 'spread'), 'spread'));
  say('');
  say('Runtime ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s.');

  const file = path.resolve(__dirname, 'results', 'nfl-v6.3-robust.md');
  fs.writeFileSync(file, '# NFL v6.3 robustness (exploration)\n\n```text\n' + out.join('\n') + '\n```\n');
  console.log('Wrote ' + file);
}

module.exports = { walk, bets, summarize };
if (require.main === module) main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
