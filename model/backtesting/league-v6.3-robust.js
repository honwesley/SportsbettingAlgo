#!/usr/bin/env node
// Robustness checks for league v6.3 (exploration only: nothing here picks a model or changes the frozen verdicts).
// Uses the settings chosen by the main run (results/<league>-v6.3.json) and the same walk-forward.
//   node model/backtesting/league-v6.3-robust.js --league cfb      -> results/<league>-v6.3-robust.md
// Sections: per-season signs, period splits, permutation test, bet-threshold sweep, at-open corrections vs open and
// close results, correction buckets, subsets, ridge-only lambda sweep, single-group models, rolling 4-season window.
'use strict';

const fs = require('fs');
const path = require('path');
const E = require('./league-v6.3.js');

const RESULTS = path.join(__dirname, 'results');
const finite = E.finite;
function mean(a) { const c = a.filter(finite); return c.length ? c.reduce((x, y) => x + y, 0) / c.length : NaN; }
function f3(v) { return finite(v) ? v.toFixed(3) : 'n/a'; }
function pct(v) { return finite(v) ? (100 * v).toFixed(1) + '%' : 'n/a'; }
function ci(s) { return f3(s.estimate) + ' (' + f3(s.lo) + ' to ' + f3(s.hi) + ')' + (s.lo > 0 ? ' +' : s.hi < 0 ? ' -' : ''); }
function binomUpper(k, n) { let p = 0; const c = (n, r) => { let x = 1; for (let i = 0; i < r; i++) x = x * (n - i) / (i + 1); return x; }; for (let i = k; i <= n; i++) p += c(n, i) / 2 ** n; return p; }

function boot(cfg, rows, stat, reps = 1000) { return E.blockBootstrap(rows, stat, { ...cfg, bootstrap: reps }); }
function slopeOf(rows, x, y) { return E.slope(rows, x, y); }

function ridgeWalk(rows, cfg, lambda, opts = {}) {
  const preds = [];
  for (let season = cfg.test_start; season <= cfg.test_end; season++) {
    const train = opts.window ? rows.filter(r => r.season >= season - opts.window) : rows;
    for (const market of Object.keys(cfg.markets)) {
      const m = E.fitRidge(train, market, season, lambda, cfg, opts.omit || new Set()); if (!m) continue;
      for (const r of rows.filter(x => x.season === season && x.completed)) for (const mode of ['close', 'open']) {
        if (!finite(E.baseline(r, market, mode, cfg))) continue;
        const c = Math.max(-cfg.markets[market].clip, Math.min(cfg.markets[market].clip, E.predictRidge(m, r, mode, cfg)));
        const p = { season, block: r.block, mode, market, c, y: E.target(r, market, mode, cfg) };
        if (mode === 'open') { const mk = r.markets[market], t = cfg.markets[market].type; p.move = t === 'ml' ? 100 * (mk.close_p - mk.open_p) : t === 'total' ? mk.close - mk.open : mk.open - mk.close; p.yClose = E.target(r, market, 'close', cfg); }
        preds.push(p);
      }
    }
  }
  return preds;
}

function run(league) {
  const { prior } = E.loadPrior(), cfg = E.leagueConfig(prior, league), rows = E.loadRows(league).rows.filter(r => r.season >= cfg.train_start);
  const main = JSON.parse(fs.readFileSync(path.join(RESULTS, league + '-v6.3.json'), 'utf8')), settings = main.settings;
  const L = ['# ' + league.toUpperCase() + ' v6.3 robustness (exploration only)', '', 'Settings from the main run: lambda ' + settings.lambda + ', MLP decay ' + settings.decay + '. Test seasons ' + cfg.test_start + '-' + cfg.test_end + '. Bootstrap 1,000 week blocks. "+" = 95% interval above 0, "-" = below 0.', '', '```text'];
  const log = s => { L.push(s); console.error(s); };
  const walked = E.walkForward(rows, cfg, settings), P = walked.predictions.filter(p => p.season >= cfg.test_start && p.season <= cfg.test_end);
  const markets = Object.keys(cfg.markets);

  for (const market of markets) {
    const type = cfg.markets[market].type, hasOpen = P.some(p => p.mode === 'open' && finite(p['move_' + market]));
    log('==== ' + market + ' ====');
    for (const model of ['ridge', 'mlp']) {
      const x = model + '_' + market, close = P.filter(p => p.mode === 'close' && finite(p[x]) && finite(p['target_' + market])), open = P.filter(p => p.mode === 'open' && finite(p[x]) && finite(p['move_' + market]));
      // 1. per-season signs
      const seasons = [...new Set(close.map(p => p.season))].sort();
      const per = seasons.map(s => ({ s, close: slopeOf(close.filter(p => p.season === s), x, 'target_' + market), move: hasOpen ? slopeOf(open.filter(p => p.season === s), x, 'move_' + market) : NaN }));
      const pos = per.filter(r => r.close > 0).length;
      log(model + ' per-season closing slope: ' + per.map(r => r.s + ' ' + f3(r.close)).join(', ') + ' -> ' + pos + '/' + per.length + ' positive (sign-test p ' + f3(binomUpper(pos, per.length)) + ')');
      if (hasOpen) { const mv = per.filter(r => finite(r.move)); const mp = mv.filter(r => r.move > 0).length; log(model + ' per-season move slope: ' + mv.map(r => r.s + ' ' + f3(r.move)).join(', ') + ' -> ' + mp + '/' + mv.length + ' positive (sign-test p ' + f3(binomUpper(mp, mv.length)) + ')'); }
      // 2. period splits
      const mid = Math.floor((cfg.test_start + cfg.test_end) / 2);
      for (const [name, f] of [['first half ' + cfg.test_start + '-' + mid, p => p.season <= mid], ['second half ' + (mid + 1) + '-' + cfg.test_end, p => p.season > mid], ['without 2020', p => p.season !== 2020]]) {
        const c = boot(cfg, close.filter(f), r => slopeOf(r, x, 'target_' + market)), o = hasOpen ? boot(cfg, open.filter(f), r => slopeOf(r, x, 'move_' + market)) : null;
        log('  ' + model + ' ' + name + ': closing slope ' + ci(c) + (o ? ', move slope ' + ci(o) : ''));
      }
      // 3. permutation: shuffle corrections within each season
      if (model === 'ridge') {
        const rng = E.mulberry32 ? E.mulberry32(7) : (() => { let a = 7; return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; })();
        const realC = slopeOf(close, x, 'target_' + market), realM = hasOpen ? slopeOf(open, x, 'move_' + market) : NaN; let geC = 0, geM = 0; const N = 500;
        const shuffle = rows0 => { const out = rows0.map(p => ({ ...p })); for (const s of seasons) { const block = out.filter(p => p.season === s), v = block.map(p => p[x]); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } block.forEach((p, i) => { p[x] = v[i]; }); } return out; };
        for (let k = 0; k < N; k++) { if (slopeOf(shuffle(close), x, 'target_' + market) >= realC) geC++; if (hasOpen && slopeOf(shuffle(open), x, 'move_' + market) >= realM) geM++; }
        log('  ridge permutation (500 shuffles within season): closing slope p ' + f3((geC + 1) / (N + 1)) + (hasOpen ? ', move slope p ' + f3((geM + 1) / (N + 1)) : ''));
      }
      // 4. threshold sweep (reported only)
      const base = cfg.markets[market].threshold, steps = [0.25, 0.5, 0.75, 1, 1.5, 2];
      for (const mode of hasOpen ? ['close', 'open'] : ['close']) {
        const parts = [];
        for (const k of steps) {
          const c2 = { ...cfg, markets: { ...cfg.markets, [market]: { ...cfg.markets[market], threshold: base * k } } };
          const b = E.bets(P.filter(p => p.mode === mode), model, market, c2).filter(z => finite(z.profit));
          parts.push('thr ' + +(base * k).toFixed(3) + ': ' + b.length + ' bets ROI ' + pct(mean(b.map(z => z.profit))) + (mode === 'open' ? ' CLV ' + f3(mean(b.map(z => z.clv))) : ''));
        }
        log('  ' + model + ' threshold sweep at ' + mode + ': ' + parts.join(' | '));
      }
      // 5. correction buckets (quintiles): mean correction vs mean result-minus-line
      const sorted = close.slice().sort((a, b) => a[x] - b[x]), q = 5, buckets = [];
      for (let i = 0; i < q; i++) { const part = sorted.slice(Math.floor(i * sorted.length / q), Math.floor((i + 1) * sorted.length / q)); buckets.push(f3(mean(part.map(p => p[x]))) + '->' + f3(mean(part.map(p => p['target_' + market])))); }
      log('  ' + model + ' quintiles (mean correction -> mean result minus close): ' + buckets.join(', '));
    }
    // 6. at-open corrections: do they predict the result against the open line, and is anything left against the close?
    if (hasOpen) {
      const open = P.filter(p => p.mode === 'open' && finite(p['ridge_' + market]));
      const withClose = open.map(p => ({ ...p, yClose: E.target(p.row, market, 'close', cfg) }));
      log('  ridge at-open correction vs result minus OPEN line: ' + ci(boot(cfg, open, r => slopeOf(r, 'ridge_' + market, 'target_' + market))));
      log('  ridge at-open correction vs result minus CLOSE line: ' + ci(boot(cfg, withClose, r => slopeOf(r, 'ridge_' + market, 'yClose'))));
    }
    // 7. subsets
    const subsets = [];
    const lineAbs = p => Math.abs(type === 'ml' ? p.row.markets[market].close_p - 0.5 : type === 'total' ? 0 : p.row.markets[market].close);
    if (type === 'spread') subsets.push(['|spread| <= 7', p => lineAbs(p) <= 7], ['|spread| > 7', p => lineAbs(p) > 7]);
    if (type === 'ml') subsets.push(['close favourite <= 60%', p => lineAbs(p) <= 0.1], ['close favourite > 60%', p => lineAbs(p) > 0.1]);
    if (type === 'total') { const med = mean(P.filter(p => p.mode === 'close').map(p => p.row.markets[market].close)); subsets.push(['total below ' + f3(med), p => p.row.markets[market].close < med], ['total at/above ' + f3(med), p => p.row.markets[market].close >= med]); }
    if (league === 'cfb') subsets.push(['conference games', p => p.row.f.ctx_conference === 1], ['non-conference', p => p.row.f.ctx_conference !== 1], ['weeks 1-4', p => p.row.f.ctx_week <= 4 / 16], ['week 5+', p => p.row.f.ctx_week > 4 / 16], ['postseason', p => p.row.f.ctx_postseason === 1]);
    if (league === 'nhl') subsets.push(['either team on a back-to-back', p => p.row.f.b2b_home || p.row.f.b2b_away], ['no back-to-back', p => !p.row.f.b2b_home && !p.row.f.b2b_away]);
    for (const [name, f] of subsets) {
      const close = P.filter(p => p.mode === 'close' && finite(p['ridge_' + market]) && finite(p['target_' + market]) && f(p));
      const open = hasOpen ? P.filter(p => p.mode === 'open' && finite(p['ridge_' + market]) && finite(p['move_' + market]) && f(p)) : [];
      log('  subset ' + name + ' (n=' + close.length + '): ridge closing slope ' + ci(boot(cfg, close, r => slopeOf(r, 'ridge_' + market, 'target_' + market))) + (open.length > 50 ? ', move slope ' + ci(boot(cfg, open, r => slopeOf(r, 'ridge_' + market, 'move_' + market))) : ''));
    }
  }

  // 8. ridge-only lambda sweep and rolling window
  log('==== ridge-only sensitivity ====');
  const variants = cfg.ridge_lambda.map(l => ['lambda ' + l, l, {}]).concat([['rolling 4-season window, lambda ' + settings.lambda, settings.lambda, { window: 4 }]]);
  for (const [group, names] of Object.entries(cfg.groups || {})) if (group !== 'line_level') { const keep = new Set(['intercept', 'line_level', ...names]); const omit = new Set(Object.values(cfg.groups).flat().filter(n => !keep.has(n))); variants.push(['only ' + group + ' (+ intercept, line_level)', settings.lambda, { omit }]); }
  for (const [name, lambda, opts] of variants) {
    const preds = ridgeWalk(rows, cfg, lambda, opts), parts = [];
    for (const market of markets) {
      const close = preds.filter(p => p.market === market && p.mode === 'close' && finite(p.y)), open = preds.filter(p => p.market === market && p.mode === 'open' && finite(p.move));
      parts.push(market + ' closing ' + ci(boot(cfg, close, r => slopeOf(r, 'c', 'y'), 500)) + (open.length ? ', move ' + ci(boot(cfg, open, r => slopeOf(r, 'c', 'move'), 500)) : ''));
    }
    log(name + ': ' + parts.join(' | '));
  }
  // 9. per-market lambda tuning (the main run tuned lambda on the main market only and used it for every market).
  // Same tuning seasons, ridge only; reported, not used for any verdict.
  if (markets.length > 1) {
    log('==== per-market lambda tuning (tune seasons ' + cfg.tune_seasons.join(', ') + ', ridge only) ====');
    for (const market of markets) {
      const grid = cfg.ridge_lambda.map(lambda => {
        const pairs = [];
        for (const season of cfg.tune_seasons) { const m = E.fitRidge(rows, market, season, lambda, cfg); if (!m) continue; for (const r of rows.filter(x => x.season === season && x.completed)) { const t = E.target(r, market, 'close', cfg); if (finite(t)) pairs.push((E.predictRidge(m, r, 'close', cfg) - t) ** 2); } }
        return { lambda, mse: mean(pairs) };
      });
      const best = grid.slice().sort((a, b) => a.mse - b.mse || b.lambda - a.lambda)[0];
      const preds = ridgeWalk(rows, cfg, best.lambda).filter(p => p.market === market);
      const close = preds.filter(p => p.mode === 'close' && finite(p.y)), open = preds.filter(p => p.mode === 'open' && finite(p.move)), thr = cfg.markets[market].threshold;
      const bc = close.filter(p => Math.abs(p.c) >= thr), bo = open.filter(p => Math.abs(p.c) >= thr);
      const hit = ps => { const w = ps.filter(p => Math.sign(p.y) === Math.sign(p.c) && p.y !== 0).length, l = ps.filter(p => Math.sign(p.y) === -Math.sign(p.c) && p.y !== 0).length; return w + '-' + l; };
      log(market + ': tuning MSE ' + grid.map(g => g.lambda + ' ' + (finite(g.mse) ? g.mse.toFixed(4) : 'n/a')).join(', ') + ' -> lambda ' + best.lambda);
      log('  test closing slope ' + ci(boot(cfg, close, r => slopeOf(r, 'c', 'y'))) + (open.length ? ', move slope ' + ci(boot(cfg, open, r => slopeOf(r, 'c', 'move'))) : '') + '; bets at threshold ' + thr + ': close ' + bc.length + ' (' + hit(bc) + ' vs the line)' + (open.length ? ', open ' + bo.length + ' mean CLV ' + f3(mean(bo.map(p => Math.sign(p.c) * p.move))) : ''));
    }
  }
  L.push('```', '');
  fs.writeFileSync(path.join(RESULTS, league + '-v6.3-robust.md'), L.join('\n') + '\n');
}

const i = process.argv.indexOf('--league'); if (i < 0) { console.error('Pass --league <cfb|nhl|cbb|mma|mlb>'); process.exit(1); }
run(process.argv[i + 1]);
