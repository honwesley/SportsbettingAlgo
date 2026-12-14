// NBA live model calibration check and fit (Claude 1, 2026-12-14).
// Why: Claude 2's replay (model/backtesting/results/replay-nba-scale-check.md) found the site's live NBA win % is
// overconfident (says ~2.6%, home wins 8.7%; says ~98%, wins 91%). This fits a small recalibration on PAST seasons
// only and tests it on the current season, which the fit never sees.
//
// Recalibration: p' = sigmoid(a + b_q * logit(p)), one slope b_q per period (Q1, Q2, Q3, Q4, OT) and one intercept a.
// b < 1 pulls probabilities toward 50%. Fitted by logistic regression (IRLS) on every live update of the fit games.
//
// Data: ESPN NBA summaries already in data/raw/espn/nba/<season>/summary (Mac only). Folder 2025 = 2025-26 season,
// 2026 = 2026-27 (current, test). Preseason skipped (header.season.type 1). Each game is replayed with
// tools/replay.js's replayGame (the site's own live call, default settings, no live odds), so the rows match the harness.
//
// Steps (each call stays under the device's 3-minute limit):
//   node model/backtesting/nba-live-calibration.js rows --season 2025 --every 3 --part 0 --parts 3   (then parts 1, 2)
//   node model/backtesting/nba-live-calibration.js rows --season 2026 --every 1 --part 0 --parts 2   (then part 1)
//   node model/backtesting/nba-live-calibration.js fit --fit 2025 --test 2026 [--no-intercept]
// Chosen version (Claude 1, D-020): --no-intercept. A fitted home intercept (a = 0.16) came from last season's 57.5%
// home win rate and didn't carry over (50.8% this season so far); the pregame line already prices home court.
// Rows go to Logs/replay-cal/ (gitignored). Results: model/backtesting/results/nba-live-calibration.{md,json}.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const R = require(path.join(ROOT, 'tools', 'replay.js'));
const OUT = path.join(ROOT, 'Logs', 'replay-cal');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d };

function rows() {
  const season = arg('season'), every = +arg('every', 1), part = +arg('part', 0), parts = +arg('parts', 1);
  const dir = path.join(ROOT, 'data', 'raw', 'espn', 'nba', season, 'summary');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json.gz')).sort().filter((f, i) => i % every === 0).filter((f, i) => i % parts === part);
  R.boot();
  const empty = { quotes: new Map(), finals: new Map(), files: [], bad: 0 };
  const out = [], skipped = {};
  for (const f of files) {
    let s; try { s = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, f)))) } catch (e) { skipped.unreadable = (skipped.unreadable || 0) + 1; continue }
    const type = s.header && s.header.season && s.header.season.type;
    if (type === 1) { skipped.preseason = (skipped.preseason || 0) + 1; continue }
    const c = (s.header && s.header.competitions && s.header.competitions[0]) || {};
    const rec = { format: 'sports-algo-game-archive', sport: 'nba', game_id: s.header && s.header.id || f.replace('.json.gz', ''), game_date: String(c.date || '').slice(0, 10), summary: s };
    let r; try { r = R.replayGame(rec, empty, R.DEF) } catch (e) { skipped.error = (skipped.error || 0) + 1; continue }
    if (r.info.skipped) { skipped[r.info.skipped] = (skipped[r.info.skipped] || 0) + 1; continue }
    for (const x of r.rows) if (!x.final && x.p_model != null && x.y != null) out.push([x.gid, x.per, x.clk, x.p_model, x.y, x.p_espn]);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${season}-${part}of${parts}.json`), JSON.stringify({ season, every, part, parts, files: files.length, skipped, rows: out }));
  console.log(season, 'part', part, 'of', parts, ':', files.length, 'files,', out.length, 'rows, skipped', JSON.stringify(skipped));
}

const clip = p => Math.min(1 - 1e-4, Math.max(1e-4, p)), logit = p => Math.log(clip(p) / (1 - clip(p))), sig = z => 1 / (1 + Math.exp(-z));
const qOf = per => Math.min(5, Math.max(1, +per || 1));               // 5 = any overtime
function load(season) {
  const fs_ = fs.readdirSync(OUT).filter(f => f.startsWith(season + '-'));
  const rows = []; for (const f of fs_) rows.push(...JSON.parse(fs.readFileSync(path.join(OUT, f))).rows);
  return rows;
}
let NO_A = false;                                                   // --no-intercept: a fixed at 0 (home edge already in the line)
function feats(r) { const L = logit(r[3]), q = qOf(r[1]), x = [NO_A ? 0 : 1, 0, 0, 0, 0, 0]; x[q] = L; return x }
function fitIRLS(rows) {
  let w = [0, 1, 1, 1, 1, 1];
  for (let it = 0; it < 25; it++) {
    const H = w.map(() => w.map(() => 0)), g = w.map(() => 0);
    for (const r of rows) {
      const x = feats(r), p = sig(x.reduce((s, v, j) => s + v * w[j], 0)), e = r[4] - p, v = p * (1 - p);
      for (let j = 0; j < 6; j++) { g[j] += e * x[j]; for (let k = 0; k < 6; k++) H[j][k] += v * x[j] * x[k] }
    }
    for (let j = 0; j < 6; j++) H[j][j] += 1e-6 + (NO_A && j === 0 ? 1 : 0);
    const d = solve(H, g); w = w.map((v, j) => v + d[j]);
    if (Math.max(...d.map(Math.abs)) < 1e-8) break;
  }
  return w;
}
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j] } }
  return M.map((r, i) => r[n] / r[i]) }
const apply = (w, r) => sig(feats(r).reduce((s, v, j) => s + v * w[j], 0));
function score(rows, pf) {
  let b = 0, l = 0, n = 0; const byQ = {};
  for (const r of rows) { const p = pf(r); if (p == null) continue; const e = (p - r[4]) ** 2, ll = -(r[4] ? Math.log(clip(p)) : Math.log(1 - clip(p)));
    b += e; l += ll; n++; const q = qOf(r[1]); (byQ[q] = byQ[q] || [0, 0])[0] += e; byQ[q][1]++ }
  return { n, brier: b / n, logloss: l / n, byQ: Object.fromEntries(Object.entries(byQ).map(([q, v]) => [q, v[0] / v[1]])) };
}
function bins(rows, pf) {
  const B = Array.from({ length: 10 }, () => [0, 0, 0]);
  for (const r of rows) { const p = pf(r); if (p == null) continue; const k = Math.min(9, Math.floor(p * 10)); B[k][0]++; B[k][1] += p; B[k][2] += r[4] }
  return B.map((b, k) => ({ bin: `${k * 10}-${k * 10 + 10}%`, n: b[0], mean_p: b[0] ? b[1] / b[0] : null, hit: b[0] ? b[2] / b[0] : null }));
}
function fit() {
  NO_A = process.argv.includes('--no-intercept');
  const F = arg('fit'), T = arg('test'), fr = load(F), tr = load(T);
  const w = fitIRLS(fr);
  const raw = r => r[3], cal = r => apply(w, r), espn = r => r[5];
  const both = tr.filter(r => r[5] != null), games = s => new Set(s.map(r => r[0])).size;
  const res = {
    made: new Date().toISOString(), fit_season_folder: F, test_season_folder: T,
    intercept: NO_A ? 'fixed at 0' : 'fitted', params: { a: w[0], b_Q1: w[1], b_Q2: w[2], b_Q3: w[3], b_Q4: w[4], b_OT: w[5] },
    fit: { games: games(fr), updates: fr.length, raw: score(fr, raw), calibrated: score(fr, cal) },
    test: { games: games(tr), updates: tr.length, raw: score(tr, raw), calibrated: score(tr, cal),
      espn_same_updates: { raw: score(both, raw), calibrated: score(both, cal), espn: score(both, espn) },
      bins_raw: bins(tr, raw), bins_calibrated: bins(tr, cal) }
  };
  fs.writeFileSync(path.join(__dirname, 'results', 'nba-live-calibration.json'), JSON.stringify(res, null, 2));
  const f3 = x => x == null ? '' : x.toFixed(3), P = res.params, t = res.test, e = t.espn_same_updates;
  const L = ['# NBA live win %: calibration fit (Claude 1, 2026-12-14)', '',
    `Script: \`model/backtesting/nba-live-calibration.js\`. Fit on season folder ${F} (every 3rd game), tested on ${T} (all regular/post-season games so far), which the fit never saw. Site live model at default settings (momentum 40), no live odds. Rows from the same game are correlated: ${t.games} independent test games, not ${t.updates}.`, '',
    `Recalibration p' = sigmoid(a + b_q * logit(p)): a = ${f3(P.a)} (${res.intercept}), b by period Q1 ${f3(P.b_Q1)}, Q2 ${f3(P.b_Q2)}, Q3 ${f3(P.b_Q3)}, Q4 ${f3(P.b_Q4)}, OT ${f3(P.b_OT)} (b < 1 = pull toward 50%).`, '',
    '| Set | Games | Updates | Brier raw | Brier calibrated | Log loss raw | Log loss calibrated |', '|---|---|---|---|---|---|---|',
    `| Fit (${F}) | ${res.fit.games} | ${res.fit.updates} | ${f3(res.fit.raw.brier)} | ${f3(res.fit.calibrated.brier)} | ${f3(res.fit.raw.logloss)} | ${f3(res.fit.calibrated.logloss)} |`,
    `| **Test (${T})** | ${t.games} | ${t.updates} | ${f3(t.raw.brier)} | **${f3(t.calibrated.brier)}** | ${f3(t.raw.logloss)} | **${f3(t.calibrated.logloss)}** |`, '',
    `Test updates that have ESPN's win %: Brier raw ${f3(e.raw.brier)}, calibrated ${f3(e.calibrated.brier)}, ESPN ${f3(e.espn.brier)} (n ${e.espn.n}).`, '',
    'Test Brier by period (raw → calibrated → ESPN): ' + Object.keys(e.raw.byQ).map(q => `${q === '5' ? 'OT' : 'Q' + q} ${f3(e.raw.byQ[q])} → ${f3(e.calibrated.byQ[q])} → ${f3(e.espn.byQ[q])}`).join('; '), '',
    '## Test calibration', '', '| Predicted | Raw: updates | Raw: mean | Raw: home won | Calibrated: updates | Calibrated: mean | Calibrated: home won |', '|---|---|---|---|---|---|---|',
    ...t.bins_raw.map((b, i) => { const c = t.bins_calibrated[i]; return `| ${b.bin} | ${b.n} | ${f3(b.mean_p)} | ${f3(b.hit)} | ${c.n} | ${f3(c.mean_p)} | ${f3(c.hit)} |` }), '',
    '## Limits', '', '- One fit season (a third of its games) and a part test season; NBA only; default settings. Not a betting result: no prices are involved.',
    '- The recalibration is a patch on the output. The likely root cause (too little spread in the rest-of-game margin, `sdM`, late in games) is not fixed by it.'];
  fs.writeFileSync(path.join(__dirname, 'results', 'nba-live-calibration.md'), L.join('\n') + '\n');
  console.log(L.join('\n'));
}
if (require.main === module) ({ rows, fit })[process.argv[2]]();
module.exports = { fitIRLS, apply, score, bins, logit, sig };
