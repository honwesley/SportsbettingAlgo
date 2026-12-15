// Combined per-aspect NN ensemble (H-NBA-NN combined, D-024).
// Wesley 2026-12-15: per-aspect nets alone directional ~50%; edge only
// shows at threshold bets. Combine aspect outputs, judge at thresholds.
//
// Run: node model/nn-aspects/fit-combined.js model/nn-aspects/features.csv
//
// Protocol (frozen, do not tune on test):
//   Walk-forward by season, same folds as fit-aspects.js:
//     train = seasons before val, val = season before test, test = next.
//   Per aspect: 5-seed MLP ensemble trained on train, early-stopped on
//     val (as fit-aspects.js). Aspects with no present feature columns
//     (e.g. live_state pregame) are excluded and reported.
//   Missing feature values imputed with train median (never future).
//   Stacking: ridge (lambda=10, frozen) on aspect predictions, trained
//     ONLY on validation season. Caveat: nets early-stopped on same val,
//     so stack weights see slightly optimistic val preds; test untouched.
//   Linear baseline: ridge on union of present features, train only
//     (H-NBA-115-style fitted linear).
//   Threshold bets |correction| >= 1.5/2/2.5 vs opening total:
//     win = sign(pred) == sign(target), target=total_points-total_open,
//     pushes (target=0) excluded. Captured pts = mean sign(pred)*target.
//     CLV proxy only if close column present (close_total/total_close):
//     mean sign(pred)*(close-open_total); else reported unavailable.
//   HYP=1 only if threshold-2 win% >= 52.5 AND beats linear
//     (lower test MSE and higher threshold-2 win%).
// Output: results-combined.json + REPORT-COMBINED.md beside this file.
'use strict';
const fs = require('fs');
const path = require('path');
const { MLP, standardize } = require('./mlp.js');
const { parseCSV, ridgeFit, metrics } = require('./fit-aspects.js');

const STACK_LAMBDA = 10;
const THRESHOLDS = [1.5, 2, 2.5];

function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

// Aspect feature matrix with train-median imputation.
function aspectMatrix(rows, features, medians) {
  return rows.map(r => features.map((f, j) =>
    Number.isFinite(r[f]) ? r[f] : medians[j]));
}
function trainMedians(train, features) {
  return features.map(f => median(train.map(r => r[f]).filter(Number.isFinite)));
}

function thresholdEval(pred, rows) {
  return THRESHOLDS.map(th => {
    let n = 0, wins = 0, pushes = 0, captured = 0, clvSum = 0, clvN = 0;
    pred.forEach((p, i) => {
      if (Math.abs(p) < th) return;
      const y = rows[i].target;
      if (y === 0) { pushes++; return; }
      n++;
      if (Math.sign(p) === Math.sign(y)) wins++;
      captured += Math.sign(p) * y;
      const close = Number.isFinite(rows[i].close_total) ? rows[i].close_total
        : rows[i].total_close;
      if (Number.isFinite(close) && Number.isFinite(rows[i].open_total)) {
        clvSum += Math.sign(p) * (close - rows[i].open_total); clvN++;
      }
    });
    return { threshold: th, n, pushes,
      winPct: n ? 100 * wins / n : null,
      capturedPts: n ? captured / n : null,
      clvProxy: clvN ? clvSum / clvN : null, clvN };
  });
}

function run(csvPath, cfg) {
  const raw = parseCSV(fs.readFileSync(csvPath, 'utf8'));
  const rows = raw.map(r => {
    const o = { season: String(r.season), target: Number(r.target) };
    Object.keys(r).forEach(k => {
      if (k !== 'season' && k !== 'target') o[k] = r[k] === '' ? NaN : Number(r[k]);
    });
    return o;
  }).filter(r => r.season && Number.isFinite(r.target));
  const seasons = [...new Set(rows.map(r => r.season))].sort();
  if (seasons.length < 3) throw new Error('need >=3 seasons, got ' + seasons.length);

  // Present features per aspect: at least 100 finite values overall.
  const aspects = {}, excluded = [];
  for (const [name, wanted] of Object.entries(cfg.aspects)) {
    const present = wanted.filter(f =>
      rows.filter(r => Number.isFinite(r[f])).length >= 100);
    if (present.length) aspects[name] = present;
    else excluded.push(name);
  }
  const aspectNames = Object.keys(aspects);
  const unionFeatures = [...new Set(Object.values(aspects).flat())];

  const testRows = [], nnPred = [], linPred = [], avgPred = [], folds = [];
  for (let t = 2; t < seasons.length; t++) {
    const train = rows.filter(r => r.season < seasons[t - 1]);
    const val = rows.filter(r => r.season === seasons[t - 1]);
    const test = rows.filter(r => r.season === seasons[t]);
    if (!train.length || !val.length || !test.length) continue;
    const Ytr = train.map(r => r.target), Yv = val.map(r => r.target);

    // Per-aspect ensembles -> val/test predictions.
    const valAspect = val.map(() => []), testAspect = test.map(() => []);
    for (const name of aspectNames) {
      const feats = aspects[name];
      const med = trainMedians(train, feats);
      const st = standardize(aspectMatrix(train, feats, med));
      const Xtr = st.apply(aspectMatrix(train, feats, med));
      const Xv = st.apply(aspectMatrix(val, feats, med));
      const Xte = st.apply(aspectMatrix(test, feats, med));
      const nets = [];
      for (let s = 1; s <= cfg.arch.seeds; s++) {
        const net = new MLP(feats.length, cfg.arch.hidden_units, s * 101);
        net.fit(Xtr, Ytr, Xv, Yv, { lr: cfg.arch.lr, l2: cfg.arch.l2,
          drop: cfg.arch.dropout, epochs: cfg.arch.max_epochs,
          patience: cfg.arch.early_stop_patience, seed: s });
        nets.push(net);
      }
      const ens = X => X.map(x =>
        nets.reduce((a, net) => a + net.predict(x), 0) / nets.length);
      ens(Xv).forEach((p, i) => valAspect[i].push(p));
      ens(Xte).forEach((p, i) => testAspect[i].push(p));
    }

    // Ridge stacking trained only on validation.
    const stack = ridgeFit(valAspect, Yv, STACK_LAMBDA);

    // Linear baseline on union features, train only.
    const medU = trainMedians(train, unionFeatures);
    const stU = standardize(aspectMatrix(train, unionFeatures, medU));
    const lin = ridgeFit(stU.apply(aspectMatrix(train, unionFeatures, medU)), Ytr, 1.0);
    const XteU = stU.apply(aspectMatrix(test, unionFeatures, medU));

    test.forEach((r, i) => {
      testRows.push(r);
      nnPred.push(stack(testAspect[i]));
      avgPred.push(testAspect[i].reduce((a, v) => a + v, 0) / testAspect[i].length);
      linPred.push(lin(XteU[i]));
    });
    folds.push({ testSeason: seasons[t], nTrain: train.length,
      nVal: val.length, nTest: test.length });
  }
  if (!testRows.length) throw new Error('no walk-forward folds produced test rows');
  const ys = testRows.map(r => r.target);
  const nn = metrics(nnPred, ys), linear = metrics(linPred, ys),
        avg = metrics(avgPred, ys);
  const nnTh = thresholdEval(nnPred, testRows);
  const linTh = thresholdEval(linPred, testRows);
  const at2 = a => a.find(x => x.threshold === 2);
  const beatsLinear = nn.mse < linear.mse &&
    (at2(nnTh).winPct || 0) > (at2(linTh).winPct || 0);
  const verdict = at2(nnTh).winPct >= cfg.eval.confirm_win_pct && beatsLinear ? 1 : 0;
  const tier = verdict ? 'Confirmed' :
    ((at2(nnTh).winPct || 0) >= 51.5 || beatsLinear) ? 'Watchlist'
    : 'Rejected/Inconclusive';
  return { hypothesis: cfg.hypothesis + '-COMBINED', rows: rows.length, seasons,
    aspectsUsed: aspects, aspectsExcluded: excluded, folds,
    nn, linear, simpleAverage: avg,
    thresholds: { nn: nnTh, linear: linTh }, beatsLinear, verdict, tier };
}

if (require.main === module) {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'aspects.json'), 'utf8'));
  const csv = process.argv[2] || path.join(__dirname, 'features.csv');
  const out = run(csv, cfg);
  fs.writeFileSync(path.join(__dirname, 'results-combined.json'),
    JSON.stringify(out, null, 2));
  const fmtTh = (label, arr) => arr.map(x =>
    '- ' + label + ' |corr|>=' + x.threshold + ': n=' + x.n +
    ' win=' + (x.winPct == null ? 'n/a' : x.winPct.toFixed(1) + '%') +
    ' captured=' + (x.capturedPts == null ? 'n/a' : x.capturedPts.toFixed(2) + 'pts') +
    ' CLVproxy=' + (x.clvProxy == null ? 'unavailable (no close column)'
      : x.clvProxy.toFixed(2) + 'pts (n=' + x.clvN + ')')).join('\n');
  const lines = ['# H-NBA-NN combined ensemble results', '',
    'Rows: ' + out.rows + ' · Seasons: ' + out.seasons.join(', ') +
    ' · Test n=' + out.nn.n,
    'Aspects used: ' + Object.keys(out.aspectsUsed).join(', '),
    'Aspects excluded (no data): ' + (out.aspectsExcluded.join(', ') || 'none'), '',
    'NN stacked: MSE ' + out.nn.mse.toFixed(2) + ' corr ' + out.nn.corr.toFixed(3) +
    ' directional ' + out.nn.directionalHitPct.toFixed(1) + '%',
    'Linear:     MSE ' + out.linear.mse.toFixed(2) + ' corr ' +
    out.linear.corr.toFixed(3) + ' directional ' +
    out.linear.directionalHitPct.toFixed(1) + '%',
    'Simple avg: MSE ' + out.simpleAverage.mse.toFixed(2), '',
    fmtTh('NN', out.thresholds.nn), fmtTh('Linear', out.thresholds.linear), '',
    'Beats linear (MSE + thr2 win): ' + out.beatsLinear,
    'Verdict: ' + out.tier + ', HYP=' + out.verdict,
    'HYP=1 requires thr2 win>=52.5% and beats linear. Test seasons untouched;',
    'stacking ridge trained on validation only.'];
  fs.writeFileSync(path.join(__dirname, 'REPORT-COMBINED.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}
module.exports = { run, thresholdEval, STACK_LAMBDA, THRESHOLDS };
