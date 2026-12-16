// Shared data + math for the combined NBA totals work (model/combined/).
// Zero dependencies. Every per-game feature here is PREGAME: built only from earlier games
// (records, streaks, rest) or from the market lines. Results are only ever targets.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const P = (...a) => path.join(ROOT, ...a);

// ---------- csv ----------
function splitCsv(line) { const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) { const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur); return out; }
function readCsv(file) { const t = fs.readFileSync(file, 'utf8').replace(/\r/g, '').split('\n').filter(Boolean), h = splitCsv(t[0]);
  return t.slice(1).map(l => { const v = splitCsv(l), o = {}; h.forEach((k, i) => o[k] = v[i] ?? ''); return o; }); }
const num = v => v === '' || v == null ? NaN : Number(v);
const ok = Number.isFinite;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1)); };

// ---------- the game table ----------
// One row per completed NBA game with a closing total. Adds opens (2023+), quarters, and
// pregame context computed in time order (record/rank/tier, streaks, rest).
const FEATS9 = ['pace_dev', 'eff_total_gap', 'b2b_count', 'luck3_sum', 'ou10_sum', 'ftr_sum_z', 'alt_game', 'missing_sum', 'tank_sum'];
const PRIORS = { pace_dev: 0.3, eff_total_gap: 0.05, b2b_count: -0.4, luck3_sum: -0.15, ou10_sum: -0.05, ftr_sum_z: 0.2, alt_game: 0.3, missing_sum: -0.3, tank_sum: 0.5 };
// pregame context for one game from the running state (records, streaks, last game time). Used for history and upcoming games.
function context(st, s, H, A, kickoff) {
  const key = t => s + '|' + t;
  const table = [...st.rec.entries()].filter(([k, r]) => k.startsWith(s + '|') && r.w + r.l >= 10)
    .map(([k, r]) => [k.split('|')[1], r.w / (r.w + r.l)]).sort((a, b) => b[1] - a[1]);
  const rank = t => { const j = table.findIndex(x => x[0] === t); return j < 0 ? NaN : j + 1; };
  const wp = t => { const r = st.rec.get(key(t)); return r && r.w + r.l ? r.w / (r.w + r.l) : NaN; };
  const gp = t => { const r = st.rec.get(key(t)); return r ? r.w + r.l : 0; };
  const tier = r => !ok(r) ? '' : r <= 8 ? 'top' : r >= 23 ? 'bottom' : 'middle';
  const rest = t => { const l = st.last.get(t); return l == null ? 7 : Math.min(7, Math.round((Date.parse(kickoff) - l) / 864e5) - 1); };
  const c = { rankH: rank(H), rankA: rank(A), wpH: wp(H), wpA: wp(A), gpH: gp(H), gpA: gp(A),
    streakH: st.streak.get(key(H)) || 0, streakA: st.streak.get(key(A)) || 0, restH: rest(H), restA: rest(A) };
  c.tierH = tier(c.rankH); c.tierA = tier(c.rankA);
  return c;
}
function loadGames({ betfairOpens = false } = {}) {
  const feats = new Map(readCsv(P('data/features/nba.csv')).map(r => [r.game_id, r]));
  const opens = new Map();
  for (const o of readCsv(P('data/clean/nba/open_lines.csv'))) {
    // Betfair Sportsbook is the only opener source for most of 2023-24; it is used only when asked (Line Move)
    const bf = /betfair/i.test(o.book);
    if ((bf && !betfairOpens) || (opens.has(o.game_id) && !opens.get(o.game_id).bf)) continue;
    const to = num(o.total_open), tc = num(o.total_close), so = num(o.spread_open), sc = num(o.spread_close);
    const tOk = ok(to) && ok(tc) && Math.abs(to - tc) <= 10 && to >= 150;
    const sOk = ok(so) && ok(sc) && Math.abs(so - sc) <= 8;
    if (tOk || sOk) opens.set(o.game_id, { bf, to: tOk ? to : NaN, tc: tOk ? tc : NaN, so: sOk ? so : NaN, sc: sOk ? sc : NaN });
  }
  const quarters = new Map(readCsv(P('model/intra-game/quarters.csv')).map(r => [r.game_id, r]));
  const all = readCsv(P('data/clean/nba/games.csv')).filter(g => g.completed === 'true')
    .sort((a, b) => a.kickoff_utc.localeCompare(b.kickoff_utc));
  const rec = new Map(), streak = new Map(), last = new Map(), out = [];
  const key = (s, t) => s + '|' + t;
  for (let i = 0; i < all.length;) {
    const t0 = all[i].kickoff_utc.slice(0, 10), batch = [];
    while (i < all.length && all[i].kickoff_utc.slice(0, 10) === t0) batch.push(all[i++]);
    for (const g of batch) {
      const s = +g.season, H = g.home_team, A = g.away_team;
      const C = context({ rec, streak, last }, s, H, A, g.kickoff_utc);
      const f = feats.get(g.game_id) || {}, o = opens.get(g.game_id) || {}, q = quarters.get(g.game_id);
      const row = {
        id: g.game_id, season: s, date: g.kickoff_utc, home: H, away: A, post: g.season_type === 'postseason' ? 1 : 0,
        close: num(g.total_line), spread: num(g.spread_home), total: num(g.total_points), margin: num(g.margin_home),
        open: o.to, openClose: o.tc, sOpen: o.so, sClose: o.sc,
        ...C,
        x: {}, q: null,
      };
      for (const k of [...FEATS9, 'alt_b2b', 'rest_diff', 'missing_diff', 'tank_diff', 'b2b_home', 'b2b_away', 'early_season', 'net_gap', 'form_gap'])
        row.x[k] = ok(num(f[k])) ? num(f[k]) : 0;
      if (q) row.q = [1, 2, 3, 4].map(n => num(q['home_q' + n]) + num(q['away_q' + n]))
        .concat([num(q.home_q1) + num(q.home_q2) - num(q.away_q1) - num(q.away_q2)]);
      if (q) row.qm = { q1: num(q.home_q1) - num(q.away_q1), h: num(q.home_q1) + num(q.home_q2) - num(q.away_q1) - num(q.away_q2),
        q3: num(q.home_q1) + num(q.home_q2) + num(q.home_q3) - num(q.away_q1) - num(q.away_q2) - num(q.away_q3) };
      if (ok(row.close) && ok(row.total)) out.push(row);
    }
    // only now let this day's results into the history
    for (const g of batch) {
      const s = +g.season, hw = num(g.home_score) > num(g.away_score);
      for (const [t, w] of [[g.home_team, hw], [g.away_team, !hw]]) {
        const k = key(s, t), r = rec.get(k) || { w: 0, l: 0 }; w ? r.w++ : r.l++; rec.set(k, r);
        const st = streak.get(k) || 0; streak.set(k, w ? (st > 0 ? st + 1 : 1) : (st < 0 ? st - 1 : -1));
        last.set(t, Date.parse(g.kickoff_utc));
      }
    }
  }
  out.state = { rec, streak, last };
  return out;
}

// ---------- linear algebra / models ----------
function solve(A, b) { const n = b.length; A = A.map(r => r.slice()); b = b.slice();
  for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = 0; r < n; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  return b.map((v, i) => v / A[i][i]); }
function standardizer(X) { const p = X[0].length, mu = Array(p).fill(0), sg = Array(p).fill(0);
  for (const r of X) for (let j = 0; j < p; j++) mu[j] += r[j] / X.length;
  for (const r of X) for (let j = 0; j < p; j++) sg[j] += (r[j] - mu[j]) ** 2 / X.length;
  return { mu, sg: sg.map(v => Math.sqrt(v) || 1) }; }
// ridge on standardized features, unpenalized intercept. Returns weights in RAW units.
function ridge(X, y, lambda = 10, { intercept = true } = {}) {
  const S = standardizer(X), Z = X.map(r => r.map((v, j) => (v - S.mu[j]) / S.sg[j])), p = Z[0].length;
  const ym = intercept ? mean(y) : 0, A = Array.from({ length: p }, () => Array(p).fill(0)), b = Array(p).fill(0);
  for (let i = 0; i < Z.length; i++) for (let a = 0; a < p; a++) { b[a] += Z[i][a] * (y[i] - ym); for (let c = 0; c < p; c++) A[a][c] += Z[i][a] * Z[i][c]; }
  for (let a = 0; a < p; a++) A[a][a] += lambda;
  const wz = solve(A, b), w = wz.map((v, j) => v / S.sg[j]);
  const b0 = ym - w.reduce((s, v, j) => s + v * S.mu[j], 0);
  return { w, b0: intercept ? b0 : 0, predict: r => (intercept ? b0 : 0) + r.reduce((s, v, j) => s + v * w[j], 0) };
}
// tiny one-hidden-layer tanh MLP regressor, full-batch Adam, L2, early stop on a validation slice
function mlp(X, y, { hidden = 6, l2 = 1e-3, epochs = 400, lr = 0.01, seed = 7, valFrac = 0.15 } = {}) {
  let a = seed >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const S = standardizer(X), Z = X.map(r => r.map((v, j) => (v - S.mu[j]) / S.sg[j])), ym = mean(y), ys = sd(y) || 1, Y = y.map(v => (v - ym) / ys);
  const nVal = Math.floor(Z.length * valFrac), tr = Z.length - nVal, p = Z[0].length; // validation = most recent rows
  const W1 = Array.from({ length: hidden }, () => Array.from({ length: p }, () => (rnd() - 0.5) * 2 / Math.sqrt(p))), b1 = Array(hidden).fill(0);
  const W2 = Array.from({ length: hidden }, () => (rnd() - 0.5) * 2 / Math.sqrt(hidden)); let b2 = 0;
  const params = [W1, b1, W2], m = JSON.parse(JSON.stringify([W1, b1, W2, [0]])).map(z => JSON.parse(JSON.stringify(z, (k, v) => typeof v === 'number' ? 0 : v)));
  const v2 = JSON.parse(JSON.stringify(m));
  const fwd = z => { const h = W1.map((w, k) => Math.tanh(b1[k] + w.reduce((s, x, j) => s + x * z[j], 0))); return { h, o: b2 + h.reduce((s, x, k) => s + x * W2[k], 0) }; };
  const loss = (lo, hi) => { let s = 0; for (let i = lo; i < hi; i++) s += (fwd(Z[i]).o - Y[i]) ** 2; return s / Math.max(1, hi - lo); };
  let best = Infinity, snap = null, bad = 0, t = 0;
  for (let ep = 0; ep < epochs; ep++) {
    const gW1 = W1.map(r => r.map(() => 0)), gb1 = Array(hidden).fill(0), gW2 = Array(hidden).fill(0); let gb2 = 0;
    for (let i = 0; i < tr; i++) { const { h, o } = fwd(Z[i]), d = 2 * (o - Y[i]) / tr; gb2 += d;
      for (let k = 0; k < hidden; k++) { gW2[k] += d * h[k]; const dh = d * W2[k] * (1 - h[k] * h[k]); gb1[k] += dh; for (let j = 0; j < p; j++) gW1[k][j] += dh * Z[i][j]; } }
    for (let k = 0; k < hidden; k++) { gW2[k] += 2 * l2 * W2[k]; for (let j = 0; j < p; j++) gW1[k][j] += 2 * l2 * W1[k][j]; }
    t++; const step = (arr, g, M, V) => { for (let k = 0; k < arr.length; k++) { M[k] = 0.9 * M[k] + 0.1 * g[k]; V[k] = 0.999 * V[k] + 0.001 * g[k] * g[k];
      arr[k] -= lr * (M[k] / (1 - 0.9 ** t)) / (Math.sqrt(V[k] / (1 - 0.999 ** t)) + 1e-8); } };
    for (let k = 0; k < hidden; k++) step(W1[k], gW1[k], m[0][k], v2[0][k]);
    step(b1, gb1, m[1], v2[1]); step(W2, gW2, m[2], v2[2]);
    const bb = [b2]; step(bb, [gb2], m[3], v2[3]); b2 = bb[0];
    if (nVal && ep % 10 === 9) { const L = loss(tr, Z.length); if (L < best - 1e-5) { best = L; bad = 0; snap = JSON.stringify([W1, b1, W2, b2]); } else if (++bad >= 5) break; }
  }
  if (snap) { const s = JSON.parse(snap); s[0].forEach((r, k) => W1[k] = r); s[1].forEach((v, k) => b1[k] = v); s[2].forEach((v, k) => W2[k] = v); b2 = s[3]; }
  return { predict: r => ym + ys * fwd(r.map((v, j) => (v - S.mu[j]) / S.sg[j])).o, json: () => ({ S, W1, b1, W2, b2, ym, ys }) };
}

// run a saved net (mlp(...).json()) on one raw input row; works in Node and the browser
function mlpPredict(j, r) { const z = r.map((v, i) => (v - j.S.mu[i]) / j.S.sg[i]);
  const h = j.W1.map((w, k) => Math.tanh(j.b1[k] + w.reduce((s, x, i) => s + x * z[i], 0)));
  return j.ym + j.ys * (j.b2 + h.reduce((s, x, k) => s + x * j.W2[k], 0)); }

// ---------- betting math ----------
// Robinhood Gold event contract at price p (0-1): commission min(ceil¢(0.05p(1-p)), 1¢) + 1¢ exchange
function rhFee(p) { return Math.min(Math.ceil(0.05 * p * (1 - p) * 100 - 1e-9) / 100, 0.01) + 0.01; }
// grade one side vs a line: +1 win, 0 loss, null push
const grade = (side, actual, line) => actual === line ? null : (side > 0 ? actual > line : actual < line) ? 1 : 0;
function summarize(results, { clv = [] } = {}) { // results: array of 1/0, clv: points
  const n = results.length, w = results.reduce((s, v) => s + v, 0), p = n ? w / n : NaN, se = Math.sqrt(p * (1 - p) / Math.max(1, n));
  const roi110 = n ? (w * (100 / 110) - (n - w)) / n : NaN;
  const cost = 0.5 + rhFee(0.5), roiRH = n ? (w * 1 - n * cost) / (n * cost) : NaN;
  const c = clv.filter(ok), cm = mean(c), cse = c.length > 1 ? sd(c) / Math.sqrt(c.length) : NaN;
  return { n, win: p, lo: p - 1.96 * se, hi: p + 1.96 * se, roi110, roiRH, clvN: c.length, clv: cm, clvLo: cm - 1.96 * cse, clvHi: cm + 1.96 * cse };
}
const pct = v => ok(v) ? (100 * v).toFixed(1) + '%' : '-';
const f2 = v => ok(v) ? (v >= 0 ? '+' : '') + v.toFixed(2) : '-';

module.exports = { mlpPredict, context, ROOT, P, readCsv, num, ok, mean, sd, FEATS9, PRIORS, loadGames, ridge, mlp, solve, standardizer, rhFee, grade, summarize, pct, f2 };
