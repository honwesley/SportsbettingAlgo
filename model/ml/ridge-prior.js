// Fenced ridge regression toward non-zero starting weights.
// Used by model/backtesting/nfl-v6.3.js; check it with: node test/ridge-prior.test.js
'use strict';

function finite(value) { return typeof value === 'number' && isFinite(value); }
function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }

function fit({ X, y, start, min, max, lambda, weights }) {
  if (!Array.isArray(X) || !X.length || !Array.isArray(y) || X.length !== y.length) throw new Error('fit needs non-empty X and matching y');
  const p = X[0].length;
  if (![start, min, max].every(a => Array.isArray(a) && a.length === p)) throw new Error('start/min/max must match X columns');
  if (X.some(row => !Array.isArray(row) || row.length !== p || row.some(x => !finite(x))) || y.some(v => !finite(v))) throw new Error('X and y must be finite');
  const sample = weights == null ? Array(X.length).fill(1) : weights;
  if (!Array.isArray(sample) || sample.length !== X.length || sample.some(v => !finite(v) || v < 0)) throw new Error('bad sample weights');
  const means = Array(p).fill(0), sumWeight = sample.reduce((a, b) => a + b, 0) || 1;
  for (let i = 0; i < X.length; i++) for (let j = 0; j < p; j++) means[j] += sample[i] * X[i][j] / sumWeight;
  const sd = Array(p).fill(0);
  for (let i = 0; i < X.length; i++) for (let j = 0; j < p; j++) sd[j] += sample[i] * (X[i][j] - means[j]) ** 2 / sumWeight;
  for (let j = 0; j < p; j++) sd[j] = Math.sqrt(sd[j]) || 1;

  const w = start.map((value, j) => clamp(value, min[j], max[j]));
  const residual = y.map((value, i) => value - X[i].reduce((sum, x, j) => sum + x * w[j], 0));
  let sweeps = 0, converged = false;
  for (; sweeps < 500; sweeps++) {
    let change = 0;
    for (let j = 0; j < p; j++) {
      let numerator = lambda * sd[j] * sd[j] * start[j];
      let denominator = lambda * sd[j] * sd[j];
      for (let i = 0; i < X.length; i++) {
        const x = X[i][j], partial = residual[i] + x * w[j];
        numerator += sample[i] * x * partial;
        denominator += sample[i] * x * x;
      }
      const next = clamp(denominator ? numerator / denominator : start[j], min[j], max[j]);
      const delta = next - w[j];
      if (delta) for (let i = 0; i < X.length; i++) residual[i] -= X[i][j] * delta;
      w[j] = next; change = Math.max(change, Math.abs(delta));
    }
    if (change < 1e-8) { converged = true; sweeps++; break; }
  }
  const onFence = w.map((value, j) => Math.abs(value - min[j]) <= 1e-8 || Math.abs(value - max[j]) <= 1e-8);
  return { weights: w, start: start.slice(), min: min.slice(), max: max.slice(), lambda, sd, sweeps, converged, onFence, fenceIndices: onFence.map((v, i) => v ? i : -1).filter(i => i >= 0) };
}

function predict(model, row) {
  const x = Array.isArray(row) ? row : row.X;
  if (!model || !Array.isArray(model.weights) || !Array.isArray(x) || x.length !== model.weights.length) return NaN;
  return x.reduce((sum, value, j) => sum + value * model.weights[j], 0);
}

module.exports = { finite, clamp, fit, predict };
