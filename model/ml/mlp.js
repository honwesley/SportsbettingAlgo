// Deterministic one-hidden-layer residual MLP for NFL v6.3.
// Used by model/backtesting/nfl-v6.3.js; check it with: node test/mlp.test.js
'use strict';

function finite(value) { return typeof value === 'number' && isFinite(value); }
function mulberry32(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function activate(value, name) { if (name === 'tanh') return Math.tanh(value); throw new Error('Unsupported activation: ' + name); }
function derivative(output, name) { if (name === 'tanh') return 1 - output * output; throw new Error('Unsupported activation: ' + name); }

function standardizer(X, indices) {
  const p = X[0].length, means = Array(p).fill(0), scales = Array(p).fill(0), use = indices.length ? indices : X.map((_, i) => i);
  for (const i of use) for (let j = 0; j < p; j++) means[j] += X[i][j] / use.length;
  for (const i of use) for (let j = 0; j < p; j++) scales[j] += (X[i][j] - means[j]) ** 2 / use.length;
  for (let j = 0; j < p; j++) scales[j] = Math.sqrt(scales[j]) || 1;
  return { means, scales };
}

function transform(row, stats) { return row.map((value, j) => (value - stats.means[j]) / stats.scales[j]); }

function splitIndices(n, seasons) {
  const all = Array.from({ length: n }, (_, i) => i);
  if (Array.isArray(seasons) && seasons.length === n && new Set(seasons).size > 1) {
    const last = Math.max(...seasons);
    return { train: all.filter(i => seasons[i] < last), validation: all.filter(i => seasons[i] === last), validationSeason: last };
  }
  const cut = Math.max(1, Math.floor(n * 0.8));
  return { train: all.slice(0, cut), validation: all.slice(cut).length ? all.slice(cut) : all.slice(0, cut), validationSeason: null };
}

function initialize(inputSize, outputSize, config, seed, stats) {
  const rng = mulberry32(seed), hidden = config.hidden_units, limit = Math.sqrt(6 / (inputSize + hidden));
  return {
    kind: 'mlp', inputSize, outputSize, hidden, activation: config.activation,
    means: stats.means.slice(), scales: stats.scales.slice(), seed,
    W1: Array.from({ length: hidden }, () => Array.from({ length: inputSize }, () => (rng() * 2 - 1) * limit)),
    b1: Array(hidden).fill(0), W2: Array.from({ length: outputSize }, () => Array(hidden).fill(0)), b2: Array(outputSize).fill(0),
    epochs: 0, validationLoss: NaN
  };
}

function residual(model, raw) {
  const x = transform(raw, model), h = model.W1.map((row, k) => activate(row.reduce((sum, weight, j) => sum + weight * x[j], model.b1[k]), model.activation));
  return model.W2.map((row, o) => row.reduce((sum, weight, k) => sum + weight * h[k], model.b2[o]));
}

function predict(model, raw, ridge) {
  const base = ridge || Array(model.kind === 'ensemble' ? model.models[0].outputSize : model.outputSize).fill(0);
  if (model.kind === 'ensemble') {
    const sums = Array(base.length).fill(0);
    for (const member of model.models) { const r = residual(member, raw); for (let o = 0; o < sums.length; o++) sums[o] += r[o] / model.models.length; }
    return sums.map((value, o) => base[o] + value);
  }
  return residual(model, raw).map((value, o) => base[o] + value);
}

function loss(model, X, targets, indices) {
  if (!indices.length) return NaN;
  let sum = 0, n = 0;
  for (const i of indices) { const p = residual(model, X[i]); for (let o = 0; o < p.length; o++) { sum += (targets[i][o] - p[o]) ** 2; n++; } }
  return sum / n;
}

function trainOne(options, seed) {
  const X = options.X, y = options.y, ridge = options.ridge || y.map(row => row.map(() => 0)), config = options.config;
  if (!Array.isArray(X) || !X.length || !Array.isArray(y) || X.length !== y.length || ridge.length !== y.length) throw new Error('train needs matching X, y and ridge');
  if (X.some(row => row.some(v => !finite(v))) || y.some(row => row.some(v => !finite(v))) || ridge.some(row => row.some(v => !finite(v)))) throw new Error('MLP data must be finite');
  const targets = y.map((row, i) => row.map((value, o) => value - ridge[i][o]));
  const split = splitIndices(X.length, options.seasons), stats = standardizer(X, split.train), model = initialize(X[0].length, y[0].length, config, seed, stats);
  const epochs = options.maxEpochs == null ? config.max_epochs : options.maxEpochs;
  if (!epochs) return model;
  const names = ['W1', 'b1', 'W2', 'b2'], moments = {}, velocities = {};
  for (const name of names) { moments[name] = clone(model[name]).map ? zeroLike(model[name]) : 0; velocities[name] = zeroLike(model[name]); }
  const patienceMatch = String(config.early_stopping || '').match(/patience\s+(\d+)/i), patience = options.patience == null ? (config.patience == null ? (patienceMatch ? Number(patienceMatch[1]) : config.max_epochs) : config.patience) : options.patience;
  const rng = mulberry32(seed), lr = config.learning_rate, batchSize = config.batch_size, decay = options.weightDecay == null ? 0 : options.weightDecay;
  let step = 0, best = clone(model), bestLoss = Infinity, stale = 0;
  for (let epoch = 1; epoch <= epochs; epoch++) {
    const order = split.train.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let at = 0; at < order.length; at += batchSize) {
      const batch = order.slice(at, at + batchSize), grad = { W1: zeroLike(model.W1), b1: zeroLike(model.b1), W2: zeroLike(model.W2), b2: zeroLike(model.b2) };
      for (const i of batch) {
        const x = transform(X[i], model), h = model.W1.map((row, k) => activate(row.reduce((sum, w, j) => sum + w * x[j], model.b1[k]), model.activation));
        const out = model.W2.map((row, o) => row.reduce((sum, w, k) => sum + w * h[k], model.b2[o]));
        const dh = Array(model.hidden).fill(0);
        for (let o = 0; o < model.outputSize; o++) {
          const d = 2 * (out[o] - targets[i][o]) / (batch.length * model.outputSize);
          grad.b2[o] += d;
          for (let k = 0; k < model.hidden; k++) { grad.W2[o][k] += d * h[k]; dh[k] += d * model.W2[o][k]; }
        }
        for (let k = 0; k < model.hidden; k++) {
          const d = dh[k] * derivative(h[k], model.activation); grad.b1[k] += d;
          for (let j = 0; j < model.inputSize; j++) grad.W1[k][j] += d * x[j];
        }
      }
      for (const name of ['W1', 'W2']) addDecay(grad[name], model[name], decay);
      step++;
      for (const name of names) adamUpdate(model[name], grad[name], moments[name], velocities[name], step, lr);
    }
    model.epochs = epoch;
    const validationLoss = loss(model, X, targets, split.validation);
    if (validationLoss < bestLoss - 1e-12) { bestLoss = validationLoss; best = clone(model); stale = 0; }
    else if (++stale >= patience) break;
  }
  best.validationLoss = bestLoss; best.validationSeason = split.validationSeason; return best;
}

function zeroLike(value) { return Array.isArray(value) ? value.map(zeroLike) : 0; }
function addDecay(grad, value, decay) { for (let i = 0; i < grad.length; i++) Array.isArray(grad[i]) ? addDecay(grad[i], value[i], decay) : grad[i] += 2 * decay * value[i]; }
function adamUpdate(value, grad, m, v, step, lr) {
  if (Array.isArray(value[0])) { for (let i = 0; i < value.length; i++) adamUpdate(value[i], grad[i], m[i], v[i], step, lr); return; }
  const b1 = 0.9, b2 = 0.999;
  for (let i = 0; i < value.length; i++) { m[i] = b1 * m[i] + (1 - b1) * grad[i]; v[i] = b2 * v[i] + (1 - b2) * grad[i] * grad[i]; value[i] -= lr * (m[i] / (1 - b1 ** step)) / (Math.sqrt(v[i] / (1 - b2 ** step)) + 1e-8); }
}

function train(options) {
  const seeds = options.seeds || [options.seed == null ? 1 : options.seed];
  const models = seeds.map(seed => trainOne(options, seed));
  return models.length === 1 ? models[0] : { kind: 'ensemble', models, seeds: seeds.slice() };
}

function serialize(model) { return JSON.stringify(model); }
function deserialize(text) { return typeof text === 'string' ? JSON.parse(text) : clone(text); }

module.exports = { finite, mulberry32, standardizer, transform, splitIndices, initialize, residual, predict, train, serialize, deserialize };
