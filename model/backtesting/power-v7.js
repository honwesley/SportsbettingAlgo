#!/usr/bin/env node
// Power score v7 backtest (Dec 14 2026): does the new "built around winning" power score pick bets that hit?
// For every finished game in the test and holdout seasons, the league v6.3 ridge (market line + learned correction,
// walk-forward, no peeking) gives each side's chance to win/cover/go over. Each side is scored with the site's power
// score (js/core/model.js power(): 70% hit chance + 30% edge, bad bets capped at 5) and, for comparison, with the old
// edge-only score. Per game the bettor takes the side with the higher score. Reported by power tier: bets, hit rate,
// the model's average predicted chance (calibration: should match the hit rate), and ROI at the closing price.
// Also "picking winners": how often the model's favorite wins, and calibration by confidence band.
//
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/power-v7.js                  every league with a data/features/<league>-v63.json file
//   node model/backtesting/power-v7.js --league nhl     one league
// Writes model/backtesting/results/power-v7.md and power-v7.json. Research only: nothing here places a bet.
'use strict';

const fs = require('fs');
const path = require('path');
const L = require('./league-v6.3.js');
const M = require('../../js/core/model.js');

const RESULT_DIR = path.resolve(__dirname, 'results');
const LEAGUES = ['nhl', 'mlb', 'mma', 'cfb', 'cbb'];
const TIERS = [[8, 10.01, 'Strong 8-10'], [6, 8, 'Lean 6-8'], [4, 6, 'Fair 4-6'], [2, 4, 'Weak 2-4'], [0, 2, 'Avoid 0-2']];
const BANDS = [[0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 1.01]];
const { finite, implied, unitProfit } = L;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };

// score a side with a given hit weight (0 = the old edge-only score); same parts and bad-bet cap as the site
function score(mp, cost, ev, w) {
  const e = M.edgeScore(mp, cost); if (!finite(e)) return NaN;
  const v = w * M.hitScore(mp) + (1 - w) * e;
  return w > 0 && ev < 0 ? Math.min(v, M.BAD_CAP) : v;
}

// residual spread of the point target in the seasons before `season` (for cover/over chances)
function sigmaFor(rows, market, season, cfg) {
  const w = cfg.markets[market].winsorize;
  const t = rows.filter(r => r.season < season && r.completed).map(r => L.target(r, market, 'close', cfg)).filter(finite).map(x => clamp(x, -w, w));
  return sd(t);
}

function sidesFor(p, market, cfg, sig) {
  const r = p.row, m = r.markets[market], type = cfg.markets[market].type, corr = p['ridge_' + market];
  if (!finite(corr)) return null;
  const out = [];
  for (const side of ['home', 'away']) {
    const res = L.settle(r, market, side, 'close', cfg); let odds, mp;
    if (type === 'ml') { const ph = clamp(m.close_p + corr, 0.01, 0.99); mp = side === 'home' ? ph : 1 - ph; odds = side === 'home' ? m.close_price_home : m.close_price_away; }
    else {
      const line = m.close; if (!finite(line)) return null;
      const pc = M.cdf(corr / sig); mp = side === 'home' ? pc : 1 - pc; // home cover / over
      const key = type === 'total' ? (side === 'home' ? 'close_price_over' : 'close_price_under') : (side === 'home' ? 'close_price_home' : 'close_price_away');
      odds = finite(m[key]) ? m[key] : cfg.default_price;
    }
    const cost = implied(odds); if (!finite(cost) || !finite(mp)) return null;
    const b = 1 / cost - 1, ev = mp * b - (1 - mp);
    out.push({ side, mp, cost, ev, edge: mp - cost, odds, result: res, profit: unitProfit(odds, res) });
  }
  return out;
}

function tierTable(picks) {
  return TIERS.map(([lo, hi, name]) => {
    const t = picks.filter(x => x.s >= lo && x.s < hi), dec = t.filter(x => x.result !== 'push');
    const wins = dec.filter(x => x.result === 'win').length;
    return { tier: name, bets: t.length, hit: dec.length ? wins / dec.length : NaN, predicted: mean(dec.map(x => x.mp)), roi: t.length ? mean(t.map(x => x.profit)) : NaN };
  });
}

// winner prediction: moneyline leagues use the corrected no-vig chance; spread leagues turn the projected margin into a chance
function winners(preds, market, cfg, sigM) {
  const type = cfg.markets[market].type, rows = [];
  for (const p of preds) {
    const m = p.row.markets[market], corr = p['ridge_' + market]; if (!finite(corr)) continue;
    let ph, won, mk;
    if (type === 'ml') { if (!finite(m.outcome)) continue; ph = clamp(m.close_p + corr, 0.01, 0.99); mk = m.close_p; won = m.outcome; }
    else if (type === 'spread') { if (!finite(m.margin) || m.margin === 0 || !finite(m.close)) continue; ph = M.cdf((-m.close + corr) / sigM); mk = M.cdf(-m.close / sigM); won = m.margin > 0 ? 1 : 0; }
    else continue;
    rows.push({ p: Math.max(ph, 1 - ph), hit: (ph >= 0.5) === (won === 1) ? 1 : 0, brier: (ph - won) ** 2, mkBrier: (mk - won) ** 2, mkHit: (mk >= 0.5) === (won === 1) ? 1 : 0 });
  }
  if (!rows.length) return null;
  return {
    games: rows.length, hit: mean(rows.map(r => r.hit)), marketHit: mean(rows.map(r => r.mkHit)), brier: mean(rows.map(r => r.brier)), marketBrier: mean(rows.map(r => r.mkBrier)),
    bands: BANDS.map(([lo, hi]) => { const b = rows.filter(r => r.p >= lo && r.p < hi); return { band: Math.round(lo * 100) + '-' + Math.min(100, Math.round(hi * 100)) + '%', games: b.length, predicted: mean(b.map(r => r.p)), hit: mean(b.map(r => r.hit)) }; })
  };
}

function runLeague(league) {
  const { prior } = L.loadPrior(), cfg = L.leagueConfig(prior, league);
  const data = L.loadRows(league), rows = data.rows.filter(r => r.season >= cfg.train_start);
  const wf = JSON.parse(fs.readFileSync(path.join(RESULT_DIR, league + '-v6.3-weights.json'), 'utf8'));
  const { predictions } = L.walkForward(rows, cfg, wf.settings);
  const preds = predictions.filter(p => p.mode === 'close');
  const holdout = new Set(cfg.holdout || []);
  const out = { league, settings: wf.settings, markets: {} };
  for (const market of Object.keys(cfg.markets)) {
    const type = cfg.markets[market].type, sig = {}, sigM = {};
    const picksBy = { new: [], old: [], hitOnly: [] };
    for (const p of preds) {
      if (!(p.season in sig)) { sig[p.season] = type === 'ml' ? NaN : sigmaFor(rows, market, p.season, cfg); }
      const S = sidesFor(p, market, cfg, sig[p.season]); if (!S) continue;
      for (const [k, w] of [['new', M.HIT_W], ['old', 0], ['hitOnly', 1]]) {
        const sc = S.map(x => ({ ...x, s: score(x.mp, x.cost, x.ev, w), season: p.season, holdout: holdout.has(p.season) }));
        sc.sort((a, b) => b.s - a.s); picksBy[k].push(sc[0]);
      }
    }
    // spread leagues: margin sd (not the residual) for the win chance
    let wsig = NaN; if (type === 'spread') { const t = rows.filter(r => r.completed && r.season < cfg.test_start).map(r => r.markets[market] && r.markets[market].margin + r.markets[market].close).filter(finite); wsig = sd(t); }
    out.markets[market] = {
      type, sigma: type === 'ml' ? null : sig,
      tiers: { new: tierTable(picksBy.new.filter(x => !x.holdout)), old: tierTable(picksBy.old.filter(x => !x.holdout)), hitOnly: tierTable(picksBy.hitOnly.filter(x => !x.holdout)) },
      holdoutTiers: { new: tierTable(picksBy.new.filter(x => x.holdout)), old: tierTable(picksBy.old.filter(x => x.holdout)) },
      winners: winners(preds.filter(p => !holdout.has(p.season)), market, cfg, wsig)
    };
  }
  return out;
}

const pc = v => finite(v) ? (100 * v).toFixed(1) + '%' : '—';
const sg = v => finite(v) ? (v >= 0 ? '+' : '') + (100 * v).toFixed(1) + '%' : '—';
function report(all) {
  const L2 = ['# Power score v7 backtest (built around winning)', '', '_Generated by `model/backtesting/power-v7.js` on ' + new Date().toISOString().slice(0, 10) + '. Walk-forward league v6.3 ridge at the closing line; one pick per game (the higher-scoring side). Hit rate excludes pushes. ROI is per 1-unit bet at the closing price (spreads/totals at the listed price, or -110 where the data has none). "Predicted" is the model\'s average chance for those picks: a calibrated model has predicted ≈ hit._', '',
    'Scores compared: **new** = site power score (70% hit chance + 30% edge, negative-EV capped at 5); **old** = edge-only score (5 + 50 × edge); **hit only** = chance to hit alone, no edge, no cap.', ''];
  for (const r of all) {
    for (const [market, m] of Object.entries(r.markets)) {
      L2.push('## ' + r.league.toUpperCase() + ' ' + market, '');
      if (m.winners) { const w = m.winners; L2.push('Picking winners (test seasons, ' + w.games + ' games): model favorite wins **' + pc(w.hit) + '** (market favorite ' + pc(w.marketHit) + '); Brier ' + w.brier.toFixed(4) + ' vs market ' + w.marketBrier.toFixed(4) + ' (lower is better).', '', '| Model confidence | Games | Predicted | Won |', '|---|---|---|---|'); for (const b of w.bands) if (b.games) L2.push('| ' + b.band + ' | ' + b.games + ' | ' + pc(b.predicted) + ' | ' + pc(b.hit) + ' |'); L2.push(''); }
      L2.push('| Tier | New: bets | hit | predicted | ROI | Old: bets | hit | ROI | Hit only: bets | hit | ROI |', '|---|---|---|---|---|---|---|---|---|---|---|');
      m.tiers.new.forEach((t, i) => { const o = m.tiers.old[i], h = m.tiers.hitOnly[i]; L2.push('| ' + t.tier + ' | ' + t.bets + ' | ' + pc(t.hit) + ' | ' + pc(t.predicted) + ' | ' + sg(t.roi) + ' | ' + o.bets + ' | ' + pc(o.hit) + ' | ' + sg(o.roi) + ' | ' + h.bets + ' | ' + pc(h.hit) + ' | ' + sg(h.roi) + ' |'); });
      const hn = m.holdoutTiers.new.filter(t => t.bets);
      if (hn.length) { L2.push('', 'Holdout season (never used to fit), new score: ' + hn.map(t => t.tier + ' ' + t.bets + ' bets, hit ' + pc(t.hit) + ' (pred ' + pc(t.predicted) + '), ROI ' + sg(t.roi)).join('; ') + '.'); }
      L2.push('');
    }
  }
  return L2.join('\n');
}

function parseArgs(argv) { const a = { league: null }; for (let i = 2; i < argv.length; i++) if (argv[i] === '--league') a.league = argv[++i]; return a; }
if (require.main === module) {
  const a = parseArgs(process.argv), list = a.league ? [a.league] : LEAGUES.filter(l => fs.existsSync(L.featureFile(l)));
  const all = [];
  for (const l of list) { process.stderr.write('power-v7: ' + l + '\n'); all.push(runLeague(l)); }
  fs.mkdirSync(RESULT_DIR, { recursive: true });
  fs.writeFileSync(path.join(RESULT_DIR, 'power-v7.json'), JSON.stringify(all, null, 1));
  const md = report(all); fs.writeFileSync(path.join(RESULT_DIR, 'power-v7.md'), md + '\n'); console.log(md);
}
module.exports = { score, sidesFor, tierTable, winners, runLeague, report };
