#!/usr/bin/env node
// Tiny pure tests for fenced prior ridge. Run: node test/ridge-prior.test.js
'use strict';
const assert = require('assert');
const Ridge = require('../model/ml/ridge-prior.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' vs ' + b);

const X = [[1, -2], [1, -1], [1, 0], [1, 1], [1, 2]], y = X.map(row => 1 + 2 * row[1]);
const huge = Ridge.fit({ X, y, start: [0.25, -0.5], min: [-10, -10], max: [10, 10], lambda: 1e16 });
near(huge.weights[0], 0.25, 1e-12); near(huge.weights[1], -0.5, 1e-12);

const leastSquares = Ridge.fit({ X, y, start: [0, 0], min: [-10, -10], max: [10, 10], lambda: 1e-12 });
near(leastSquares.weights[0], 1); near(leastSquares.weights[1], 2);

const fenced = Ridge.fit({ X: [[1], [2], [3]], y: [100, 200, 300], start: [0], min: [-1], max: [3], lambda: 1e-12 });
assert.strictEqual(fenced.weights[0], 3);
assert.strictEqual(fenced.onFence[0], true);
assert.deepStrictEqual(fenced.fenceIndices, [0]);
for (let j = 0; j < leastSquares.weights.length; j++) assert.ok(leastSquares.weights[j] >= leastSquares.min[j] && leastSquares.weights[j] <= leastSquares.max[j]);
near(Ridge.predict(leastSquares, [1, 3]), 7);
console.log('ridge-prior tests passed');
