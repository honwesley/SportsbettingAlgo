#!/usr/bin/env node
// v6.4 pre-registered test: NFL totals and college football spreads only. Rules are locked in
// model/backtesting/v6.4-prereg.json (see documentation/messages/2026-12-14-claude-v6.4-preregistration.md); this script reads
// every number from that file and prints its SHA-256. Paper only: nothing here places or recommends a real bet.
//   cd ~/Documents/SportbettingAlgo
//   node model/backtesting/v6.4-prereg.js           stage 1 (2026 holdout line-move test) + stage 2 sample sizes
//                                                    -> model/backtesting/results/v6.4-stage1.md  (about 30 s)
//   node model/backtesting/v6.4-prereg.js --live    stage 2: score the forward paper rows against the locked rules
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
const SPEC_FILE = path.join(__dirname, 'v6.4-prereg.json');
const RESULT_FILE = path.join(__dirname, 'results', 'v6.4-stage1.md');

function loadSpec(file = SPEC_FILE) { const text = fs.readFileSync(file, 'utf8'); return { spec: JSON.parse(text), sha256: crypto.createHash('sha256').update(text).digest('hex') }; }
const finite = v => typeof v === 'number' && isFinite(v);
const mean = a => { const c = a.filter(finite); return c.length ? c.reduce((s, v) => s + v, 0) / c.length : NaN; };
const sd = a => { const c = a.filter(finite), m = mean(c); return c.length > 1 ? Math.sqrt(c.reduce((s, v) => s + (v - m) ** 2, 0) / (c.length - 1)) : NaN; };
function fit(rows) { // OLS of move on c
  const p = rows.filter(r => finite(r.c) && finite(r.move)); if (p.length < 3) return { slope: NaN, intercept: NaN, n: p.length };
  const mx = mean(p.map(r => r.c)), my = mean(p.map(r => r.move)), den = p.reduce((s, r) => s + (r.c - mx) ** 2, 0);
  const slope = den ? p.reduce((s, r) => s + (r.c - mx) * (r.move - my), 0) / den : NaN; return { slope, intercept: my - slope * mx, n: p.length };
}
const slopeOf = rows => fit(rows).slope;
function mulberry32(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function quantile(values, q) { const a = values.filter(finite).sort((x, y) => x - y); if (!a.length) return NaN; const at = (a.length - 1) * q, lo = Math.floor(at), hi = Math.ceil(at); return a[lo] + (a[hi] - a[lo]) * (at - lo); }
// week-block bootstrap; p = one-sided share of resamples <= 0 (H0: statistic <= 0)
function bootstrap(rows, stat, reps, seed) {
  const blocks = new Map(); for (const r of rows) { if (!blocks.has(r.block)) blocks.set(r.block, []); blocks.get(r.block).push(r); }
  const values = [...blocks.values()], rng = mulberry32(seed), est = [];
  if (values.length < 2) return { estimate: stat(rows), lo: NaN, hi: NaN, p: NaN, n: rows.length, blocks: values.length };
  for (let k = 0; k < reps; k++) { const s = []; for (let b = 0; b < values.length; b++) s.push(...values[Math.floor(rng() * values.length)]); est.push(stat(s)); }
  const clean = est.filter(finite);
  return { estimate: stat(rows), lo: quantile(clean, 0.025), hi: quantile(clean, 0.975), p: (clean.filter(v => v <= 0).length + 1) / (clean.length + 1), n: rows.length, blocks: values.length };
}
function holm(ps, alpha) { // ps: [{key,p}] -> Map key -> {adj, pass}
  const order = [...ps].filter(x => finite(x.p)).sort((a, b) => a.p - b.p), out = new Map(); let prev = 0, stop = false;
  order.forEach((x, i) => { const adj = Math.min(1, Math.max(prev, x.p * (order.length - i))); prev = adj; const pass = !stop && adj < alpha; if (!pass) stop = true; out.set(x.key, { adj, pass }); });
  return out;
}
function sampleSize(hist) { // locked formula (spec.stage2.sample_size_rule)
  const f = fit(hist), resid = hist.filter(r => finite(r.c) && finite(r.move)).map(r => r.move - f.intercept - f.slope * r.c), sigma = sd(resid), sdc = sd(hist.map(r => r.c));
  const raw = ((1.96 + 0.8416) * sigma / (0.5 * f.slope * sdc)) ** 2;
  return { beta: f.slope, sigma, sdc, n_hist: f.n, N: finite(raw) && f.slope > 0 ? Math.ceil(raw / 25) * 25 : NaN };
}
const f3 = v => finite(v) ? v.toFixed(3) : 'n/a';
const ci = s => f3(s.estimate) + ' (' + f3(s.lo) + ' to ' + f3(s.hi) + ')';
const pv = p => finite(p) ? (p < 0.001 ? '<0.001' : p.toFixed(3)) : 'n/a';
const betClv = (rows, th) => rows.filter(r => finite(r.c) && Math.abs(r.c) >= th && finite(r.move)).map(r => ({ ...r, clv: Math.sign(r.c) * r.move }));

// ---------- historical / holdout rows (same walk-forward as v6.3) ----------
async function nflRows(m) {
  const V63 = require('./nfl-v6.3.js'), priorInfo = V63.loadPrior();
  if (priorInfo.sha256 !== m.prior_sha256) throw new Error('NFL prior SHA changed: ' + priorInfo.sha256);
  const data = await V63.loadData(priorInfo), rows = data.allByHalfLife.get(m.settings.half_life), prior = priorInfo.prior, out = [];
  const seasons = [...m.history_open_seasons, m.stage1_season];
  for (const season of seasons) {
    const model = V63.fitRidgeMarket(rows, 'total', season, m.settings.lambda, prior); if (!model) continue;
    const means = V63.trainingMeans(rows, season);
    for (const row of rows.filter(r => r.season === season && r.game.completed)) {
      const op = data.openers.get(row.game_id), open = op ? op.total : NaN, close = row.game.total_line; if (!finite(open) || !finite(close)) continue;
      const c = V63.clipCorrection(V63.predictRidge(model, row, open, 'open', means, prior), prior);
      const cClose = V63.clipCorrection(V63.predictRidge(model, row, close, 'close', means, prior), prior);
      out.push({ season, block: season + ':' + row.week, c, move: close - open, cClose, resultVsClose: V63.target(row, 'total', close) });
    }
  }
  return out;
}
function cfbRows(m) {
  const E = require('./league-v6.3.js'), { prior } = E.loadPrior(), sha = E.leagueSha(prior, 'cfb');
  if (sha !== m.prior_sha256) throw new Error('CFB prior SHA changed: ' + sha);
  const cfg = E.leagueConfig(prior, 'cfb'), lim = cfg.markets.spread.clip, clip = v => Math.max(-lim, Math.min(lim, v)), rows = E.loadRows('cfb').rows.filter(r => r.season >= cfg.train_start), out = [];
  for (const season of [...m.history_open_seasons, m.stage1_season]) {
    const model = E.fitRidge(rows, 'spread', season, m.settings.lambda, cfg); if (!model) continue;
    for (const r of rows.filter(x => x.season === season && x.completed)) {
      if (!finite(E.baseline(r, 'spread', 'open', cfg)) || !finite(E.baseline(r, 'spread', 'close', cfg))) continue;
      const c = clip(E.predictRidge(model, r, 'open', cfg)), cClose = clip(E.predictRidge(model, r, 'close', cfg)), mk = r.markets.spread; // same clip and move as league-v6.3.js (not exported)
      out.push({ season, block: season + ':' + r.block, c, move: mk.open - mk.close, cClose, resultVsClose: E.target(r, 'spread', 'close', cfg), conf: r.f.ctx_conference === 1, wk5: r.f.ctx_week > 4 / 16 });
    }
  }
  return out;
}

async function stage1() {
  const t0 = Date.now(), { spec, sha256 } = loadSpec(), S = spec.stage1, L = [];
  const say = s => { L.push(s); console.log(s); };
  say('=== v6.4 STAGE 1: 2026 holdout line-move test (pre-registered) ===');
  say('v6.4 spec SHA-256: ' + sha256 + ' (locked ' + spec.locked_at + ')');
  say('NFL prior ' + spec.markets.nfl_total.prior_sha256.slice(0, 12) + '…  CFB prior ' + spec.markets.cfb_spread.prior_sha256.slice(0, 12) + '…  bootstrap ' + S.bootstrap_reps + ' week blocks, seed ' + S.seed);
  say('');
  const all = { nfl_total: await nflRows(spec.markets.nfl_total), cfb_spread: cfbRows(spec.markets.cfb_spread) }, results = {};
  for (const [key, m] of Object.entries(spec.markets)) {
    const rows = all[key], hist = rows.filter(r => m.history_open_seasons.includes(r.season)), hold = rows.filter(r => r.season === m.stage1_season);
    const histB = bootstrap(hist, slopeOf, S.bootstrap_reps, S.seed), holdB = bootstrap(hold, slopeOf, S.bootstrap_reps, S.seed), N = sampleSize(hist);
    results[key] = { hist: histB, hold: holdB, N };
    say('--- ' + key + ' ---');
    say('reproduction check, history ' + m.history_open_seasons.join(',') + ' (seen before; must match v6.3): move slope ' + ci(histB) + ', n=' + histB.n);
    say('STAGE 1 (' + m.stage1_season + ', never computed before): move slope ' + ci(holdB) + ', n=' + holdB.n + ' games, ' + holdB.blocks + ' weeks, one-sided p ' + pv(holdB.p));
    const bets = betClv(hold, m.bet_threshold_pts), clvB = bootstrap(bets, r => mean(r.map(x => x.clv)), S.bootstrap_reps, S.seed);
    say('  secondary (not decisive): ' + bets.length + ' bets at |c|>=' + m.bet_threshold_pts + ', mean CLV ' + ci(clvB) + ' pts; closing slope ' + ci(bootstrap(hold.map(r => ({ ...r, c: r.cClose, move: r.resultVsClose })), slopeOf, S.bootstrap_reps, S.seed)) + ' (already seen in v6.3)');
    if (key === 'cfb_spread') { const sub = hold.filter(r => r.conf && r.wk5); say('  exploratory subset, conference games week 5+: move slope ' + ci(bootstrap(sub, slopeOf, S.bootstrap_reps, S.seed)) + ', n=' + sub.length); }
    say('  stage 2 sample size (locked formula): beta ' + f3(N.beta) + ', sigma ' + f3(N.sigma) + ', sd(c) ' + f3(N.sdc) + ' -> N = ' + N.N + ' eligible games (futility look at ' + Math.round(N.N / 2) + ')');
    say('');
  }
  // Holm runs over both markets as locked; a market marked stage1_void (amendment) can't pass whatever its p.
  const h = holm(Object.entries(results).map(([key, r]) => ({ key, p: r.hold.p })), S.alpha_familywise);
  say('--- verdicts (Holm across both markets, familywise alpha ' + S.alpha_familywise + ') ---');
  for (const [key, r] of Object.entries(results)) {
    const x = h.get(key) || { adj: NaN, pass: false }, est = r.hold.estimate, voided = spec.markets[key].stage1_void;
    r.verdict = voided ? 'VOID' : x.pass && est > 0 ? 'PASS' : est > 0 ? 'NOT CONFIRMED' : 'FAIL';
    if (voided) { say(key.padEnd(11) + ' slope ' + f3(est) + ', raw p ' + pv(r.hold.p) + ' -> VOID: ' + voided); continue; }
    say(key.padEnd(11) + ' slope ' + f3(est) + ', raw p ' + pv(r.hold.p) + ', Holm p ' + pv(x.adj) + ' -> ' + r.verdict + ' (' + S.outcomes[r.verdict === 'PASS' ? 'pass' : r.verdict === 'FAIL' ? 'fail' : 'not_confirmed'] + ')');
  }
  say('');
  say('Runtime ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  fs.mkdirSync(path.dirname(RESULT_FILE), { recursive: true });
  fs.writeFileSync(RESULT_FILE, '# v6.4 stage 1 (pre-registered)\n\nRules: `model/backtesting/v6.4-prereg.json`, written before this run. Paper only.\n\n```text\n' + L.join('\n') + '\n```\n');
  fs.writeFileSync(path.join(__dirname, 'results', 'v6.4-stage1.json'), JSON.stringify({ spec_sha256: sha256, run_at: new Date().toISOString(), markets: Object.fromEntries(Object.entries(results).map(([k, r]) => [k, { verdict: r.verdict, holdout: r.hold, history: r.hist, stage2_N: r.N.N, beta: r.N.beta, sigma: r.N.sigma, sd_c: r.N.sdc }])) }, null, 2) + '\n');
  return results;
}

// ---------- stage 2: forward paper rows ----------
function readJsonl(file) { try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } }
const WEEK = 7 * 864e5, TUE = Date.parse('2026-09-01T12:00:00Z'); // weeks run Tuesday to Monday
const weekBlock = kick => 'w' + Math.floor((Date.parse(kick) - TUE) / WEEK);
function linesBy(sp, pregameDir) { const by = new Map(); for (const r of require('../../tools/pregame-lines.js').readRows(pregameDir).filter(r => r.sp === sp)) { const k = String(r.gid); if (!by.has(k)) by.set(k, []); by.get(k).push(r); } return by; }
function num(v) { if (v == null || v === '') return NaN; const x = Number(v); return finite(x) ? x : NaN; }

// One forward row per game for a market, with eligibility reasons. Pure: takes the log rows and line rows.
function forwardRows(key, m, log, lines, opts) {
  const now = opts.now || Date.now(), lock = Date.parse(opts.lockedAt), minLead = opts.minLeadHours * 3600e3, out = [], seen = new Set();
  for (const e of log) {
    const isNfl = key === 'nfl_total';
    if (isNfl ? !(String(e.model || '').startsWith('v6.3') && e.market === 'total') : e.market !== 'spread') continue;
    const gid = String(e.gid); if (seen.has(gid)) continue; seen.add(gid);
    const rows = lines.get(gid) || [], first = rows[0] || null, kick = (first && first.kickoff) || e.kickoff, c = num(isNfl ? e.c : e.correction), line = num(e.line);
    const shaOk = (isNfl ? e.prior_sha : e.prior_sha256) === m.prior_sha256;
    const before = rows.filter(r => Date.parse(r.t) < Date.parse(kick)), last = before[before.length - 1];
    const lastLine = last ? num(isNfl ? last.tot : last.sp_h) : NaN; let move;
    // start line = the last recorded line at or before the row was logged (spec.stage2.start_line), so the model's
    // features never know more than the line did; the lead is measured from the log time.
    const atLog = rows.filter(r => Date.parse(r.t) <= Date.parse(e.t)).pop(), startLine = atLog ? num(isNfl ? atLog.tot : atLog.sp_h) : NaN;
    const lead = Date.parse(kick) - Date.parse(e.t);
    move = finite(lastLine) && finite(startLine) ? (isNfl ? lastLine - startLine : startLine - lastLine) : NaN;
    let why = null;
    if (!shaOk) why = 'prior SHA mismatch'; else if (!(Date.parse(e.t) > lock)) why = 'logged before the lock'; else if (!(Date.parse(e.t) < Date.parse(kick))) why = 'logged after kickoff';
    else if (!(now > Date.parse(kick))) why = 'not started yet'; else if (!(lead >= minLead)) why = 'logged under ' + opts.minLeadHours + ' h before kickoff'; else if (!finite(startLine)) why = 'no line at log time'; else if (!finite(move) || !finite(c)) why = 'no last line';
    out.push({ gid, kick, c, line: startLine, move, lead_h: lead / 3600e3, block: weekBlock(kick), eligible: !why, why });
  }
  return out;
}
function decide(n, N, est, p, alpha, now, cap) {
  if (!finite(N)) return 'NO SAMPLE SIZE (stage 1 not run)';
  if (n >= N) return est > 0 && p < alpha ? 'PASS' : 'FAIL';
  if (cap && now >= Date.parse(cap)) return n < N / 2 ? 'UNDERPOWERED (below N/2: no pass possible)' : (est > 0 && p < alpha ? 'PASS (UNDERPOWERED, at cap)' : 'FAIL (UNDERPOWERED, at cap)');
  if (n >= N / 2 && !(est > 0)) return 'FAIL (futility at N/2)';
  return 'COLLECTING';
}
function live(opts = {}) {
  const { spec, sha256 } = loadSpec(), S2 = spec.stage2, pregameDir = opts.pregameDir || path.join(ROOT, 'PregameOdds');
  let stage1 = null; try { stage1 = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'v6.4-stage1.json'), 'utf8')); } catch (_) {}
  if (stage1 && stage1.spec_sha256 !== sha256) { console.log('Stage 1 was run under a different spec SHA; its N does not count.'); stage1 = null; }
  console.log('=== v6.4 STAGE 2: forward paper test (PAPER ONLY) ===');
  console.log('v6.4 spec SHA-256: ' + sha256);
  const now = opts.now || Date.now(), report = {};
  const running = Object.keys(spec.markets).filter(k => !(stage1 && stage1.markets[k] && stage1.markets[k].verdict === 'FAIL')).length || 1; // FAIL in stage 1 drops a market
  for (const [key, m] of Object.entries(spec.markets)) {
    const sp = key.startsWith('nfl') ? 'nfl' : 'cfb', log = readJsonl(path.join(ROOT, m.paper_log)), rows = forwardRows(key, m, log, linesBy(sp, pregameDir), { now, lockedAt: spec.locked_at, minLeadHours: S2.min_lead_hours });
    const ok = rows.filter(r => r.eligible), N = stage1 && stage1.markets[key] ? stage1.markets[key].stage2_N : NaN, s1 = stage1 && stage1.markets[key] ? stage1.markets[key].verdict : 'not run';
    const b = bootstrap(ok, slopeOf, spec.stage1.bootstrap_reps, spec.stage1.seed), bets = betClv(ok, m.bet_threshold_pts), status = decide(ok.length, N, b.estimate, b.p, spec.stage1.alpha_familywise / running, now, S2.calendar_cap);
    const reasons = {}; for (const r of rows.filter(x => !x.eligible)) reasons[r.why] = (reasons[r.why] || 0) + 1;
    console.log('--- ' + key + ' (stage 1: ' + s1 + ') ---');
    console.log('eligible ' + ok.length + ' of N=' + N + ' (futility look at ' + (finite(N) ? Math.round(N / 2) : 'n/a') + '); not eligible: ' + (Object.entries(reasons).map(([k, v]) => v + ' ' + k).join(', ') || 'none'));
    console.log('line-move slope ' + ci(b) + ', one-sided p ' + pv(b.p) + ' -> ' + status);
    console.log('  secondary: ' + bets.length + ' paper bets at |c|>=' + m.bet_threshold_pts + ', mean CLV ' + f3(mean(bets.map(x => x.clv))) + ' pts' + (ok.length ? ', mean lead at log time ' + mean(ok.map(r => r.lead_h)).toFixed(0) + ' h' : ''));
    report[key] = { eligible: ok.length, N, slope: b.estimate, lo: b.lo, hi: b.hi, p: b.p, status, bets: bets.length, clv: mean(bets.map(x => x.clv)), not_eligible: reasons };
  }
  console.log('Decisions follow only the locked rules; a few games prove nothing either way.');
  return report;
}

module.exports = { loadSpec, fit, sampleSize, bootstrap, holm, forwardRows, decide, weekBlock };
if (require.main === module) {
  (process.argv.includes('--live') ? Promise.resolve(live()) : stage1()).catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
}
