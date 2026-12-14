#!/usr/bin/env node
// Tiny deterministic residual-MLP tests. Run: node test/mlp.test.js
'use strict';
const assert = require('assert');
const MLP = require('../model/ml/mlp.js');

const config = { hidden_units: 8, activation: 'tanh', learning_rate: 0.03, batch_size: 4, max_epochs: 800, patience: 100 };
const baseX = [[0, 0], [0, 1], [1, 0], [1, 1]], baseY = [[0, 0], [1, 1], [1, 1], [0, 0]];
const X = Array.from({ length: 10 }, () => baseX).flat(), one = Array.from({ length: 10 }, () => baseY).flat(), ridge = X.map(() => [0.2, -0.1]), seasons = X.map((_, i) => i < 32 ? 1 : 2);

const untrained = MLP.train({ X, y: one, ridge, config, seed: 1, maxEpochs: 0 });
assert.deepStrictEqual(MLP.predict(untrained, X[0], ridge[0]), ridge[0]);

const a = MLP.train({ X, y: one, ridge: X.map(() => [0, 0]), seasons, config, seed: 7, weightDecay: 0.0001 });
const b = MLP.train({ X, y: one, ridge: X.map(() => [0, 0]), seasons, config, seed: 7, weightDecay: 0.0001 });
assert.deepStrictEqual(a, b, 'same seed must be byte-identical');
const c = MLP.train({ X, y: one, ridge: X.map(() => [0, 0]), seasons, config, seed: 8, weightDecay: 0.0001 });
assert.notDeepStrictEqual(a.W1, c.W1, 'different seeds should differ');

const predictions = baseX.map(row => MLP.predict(a, row, [0, 0])[0]);
assert.ok(predictions[0] < 0.3 && predictions[3] < 0.3 && predictions[1] > 0.7 && predictions[2] > 0.7, 'learns XOR: ' + predictions.join(','));

const restored = MLP.deserialize(MLP.serialize(a));
assert.deepStrictEqual(MLP.predict(restored, [0, 1], [0, 0]), MLP.predict(a, [0, 1], [0, 0]));
console.log('mlp tests passed');
