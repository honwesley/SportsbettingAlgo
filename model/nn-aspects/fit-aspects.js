// Per-aspect NN fitting, walk-forward, anti-overfit (H-NBA-NN, D-024).
// Wesley 2026-12-15: one complex net per aspect, fit without overfitting.
//
// Run on Mac when back:
//   node model/nn-aspects/fit-aspects.js path/to/features.csv
//
// features.csv needs: season, target, plus any aspect feature columns
// named in aspects.json (missing columns are skipped per aspect and
// reported, never imputed from the future). `target` is what the aspect
// should predict, e.g. closing-minus-opening total (CLV points) or the
// correction residual. Pregame features only — no leakage columns.
//
// Protocol (frozen in aspects.json, do not tune on test):
//   walk-forward by season: train = seasons before val, val = season
//   before test (early stopping only), test = next season, untouched.
//   5-seed ensemble, <=8 hidden units, dropout/L2, standardize on train.
//   Ridge linear baseline on the same features/folds. An aspect only
//   counts HYP=1 if NN beats linear OOS *and* directional hit >= 52.5%.
// Output: results.json + REPORT.md beside this file.
'use strict';
const fs = require('fs');
const path = require('path');
const { MLP, standardize } = require('./mlp.js');

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(',').map(s => s.trim());
  return lines.slice(1).map(line => {
    const cells = line.split(',');
    const row = {};
    head.forEach((h, i) => { row[h] = cells[i] === undefined ? '' : cells[i].trim(); });
    return row;
  });
}

function ridgeFit(X, Y, lambda) {
  const d = X[0].length + 1;
  const A = Array.from({ length: d }, () => new Array(d).fill(0));
  const b = new Array(d).fill(0);
  X.forEach((x, i) => {
    const v = [1, ...x];
    for (let r = 0; r < d; r++) {
      b[r] += v[r] * Y[i];
      for (let c = 0; c < d; c++) A[r][c] += v[r] * v[c] + (r === c && r > 0 ? lambda : 0);
    }
  });
  for (let col = 0; col < d; col++) {
    let piv = col;
    for (let r = col + 1; r < d; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]]; [b[col], b[piv]] = [b[piv], b[col]];
    const div = A[col][col] || 1e-12;
    for (let r = 0; r < d; r++) {
      if (r === col) continue;
      const f = A[r][col] / div;
      for (let c = col; c < d; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  const w = b.map((v, i) => v / (A[i][i] || 1e-12));
  return x => w[0] + x.reduce((a, v, j) => a + v * w[j + 1], 0);
}

function metrics(pred, y) {
  const n = y.length;
  const mse = pred.reduce((a, p, i) => a + (p - y[i]) ** 2, 0) / n;
  const mae = pred.reduce((a, p, i) => a + Math.abs(p - y[i]), 0) / n;
  const mp = pred.reduce((a, v) => a + v, 0) / n;
  const my = y.reduce((a, v) => a + v, 0) / n;
  let cov = 0, vp = 0, vy = 0, hits = 0, calls = 0;
  pred.forEach((p, i) => {
    cov += (p - mp) * (y[i] - my); vp += (p - mp) ** 2; vy += (y[i] - my) ** 2;
    if (p !== 0 && y[i] !== 0) { calls++; if (Math.sign(p) === Math.sign(y[i])) hits++; }
  });
  return { n, mse, mae, corr: vp && vy ? cov / Math.sqrt(vp * vy) : 0,
           directionalHitPct: calls ? 100 * hits / calls : null, calls };
}

function fitAspect(rows, features, cfg) {
  const seasons = [...new Set(rows.map(r => r.season))].sort();
  if (seasons.length < 3) return { error: 'need >=3 seasons for walk-forward, got ' + seasons.length };
  const nnPred = [], linPred = [], ys = [], folds = [];
  for (let t = 2; t < seasons.length; t++) {
    const train = rows.filter(r => r.season < seasons[t - 1]);
    const val = rows.filter(r => r.season === seasons[t - 1]);
    const test = rows.filter(r => r.season === seasons[t]);
    if (!train.length || !val.length || !test.length) continue;
    const XtrRaw = train.map(r => features.map(f => r[f]));
    const st = standardize(XtrRaw);
    const Xtr = st.apply(XtrRaw), Ytr = train.map(r => r.target);
    const Xv = st.apply(val.map(r => features.map(f => r[f]))), Yv = val.map(r => r.target);
    const Xte = st.apply(test.map(r => features.map(f => r[f]))), Yte = test.map(r => r.target);
    const nets = [];
    for (let s = 1; s <= cfg.arch.seeds; s++) {
      const net = new MLP(features.length, cfg.arch.hidden_units, s * 101);
      net.fit(Xtr, Ytr, Xv, Yv, { lr: cfg.arch.lr, l2: cfg.arch.l2,
        drop: cfg.arch.dropout, epochs: cfg.arch.max_epochs,
        patience: cfg.arch.early_stop_patience, seed: s });
      nets.push(net);
    }
    const lin = ridgeFit(Xtr, Ytr, 1.0);
    Xte.forEach((x, i) => {
      nnPred.push(nets.reduce((a, net) => a + net.predict(x), 0) / nets.length);
      linPred.push(lin(x)); ys.push(Yte[i]);
    });
    folds.push({ testSeason: seasons[t], nTrain: train.length, nVal: val.length, nTest: test.length });
  }
  if (!ys.length) return { error: 'no walk-forward folds produced test rows' };
  const nn = metrics(nnPred, ys), linear = metrics(linPred, ys);
  const beatsLinear = nn.mse < linear.mse;
  const verdict = beatsLinear && nn.directionalHitPct >= cfg.eval.confirm_win_pct ? 1 : 0;
  const tier = verdict ? 'Confirmed' :
    (beatsLinear || nn.directionalHitPct >= 51.5) ? 'Watchlist' : 'Rejected/Inconclusive';
  return { features, folds, nn, linear, beatsLinear, verdict, tier };
}

function run(csvPath, cfg) {
  const raw = parseCSV(fs.readFileSync(csvPath, 'utf8'));
  const rows = raw.map(r => {
    const o = { season: String(r.season), target: Number(r.target) };
    Object.keys(r).forEach(k => { if (k !== 'season' && k !== 'target') o[k] = Number(r[k]); });
    return o;
  }).filter(r => r.season && Number.isFinite(r.target));
  const results = {};
  for (const [aspect, wanted] of Object.entries(cfg.aspects)) {
    const present = wanted.filter(f => rows.some(r => Number.isFinite(r[f])));
    const usable = rows.filter(r => present.every(f => Number.isFinite(r[f])));
    results[aspect] = present.length
      ? { missingFeatures: wanted.filter(f => !present.includes(f)),
          ...fitAspect(usable, present, cfg) }
      : { error: 'no feature columns present', missingFeatures: wanted };
  }
  return { hypothesis: cfg.hypothesis, rows: rows.length,
           seasons: [...new Set(rows.map(r => r.season))].sort(), aspects: results };
}

if (require.main === module) {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'aspects.json'), 'utf8'));
  const csv = process.argv[2];
  if (!csv) {
    console.log('Preliminary H-NBA-NN fitter ready. Aspects:', Object.keys(cfg.aspects).join(', '));
    console.log('Arch (frozen):', JSON.stringify(cfg.arch));
    console.log('When Mac is back: node model/nn-aspects/fit-aspects.js <features.csv>');
    console.log('CSV needs season,target + aspect feature columns from aspects.json.');
    process.exit(0);
  }
  const out = run(csv, cfg);
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 2));
  const lines = ['# H-NBA-NN per-aspect results', '',
    'Rows: ' + out.rows + ' · Seasons: ' + out.seasons.join(', '), ''];
  for (const [aspect, r] of Object.entries(out.aspects)) {
    if (r.error) { lines.push('- ' + aspect + ': ' + r.error); continue; }
    lines.push('- ' + aspect + ': NN MSE ' + r.nn.mse.toFixed(4) + ' vs linear ' +
      r.linear.mse.toFixed(4) + ', directional ' + r.nn.directionalHitPct.toFixed(1) +
      '% (n=' + r.nn.n + ') → ' + r.tier + ', HYP=' + r.verdict);
  }
  fs.writeFileSync(path.join(__dirname, 'REPORT.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}
module.exports = { parseCSV, ridgeFit, metrics, fitAspect, run };
