import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as core from '../dist/index.js';
import { calculateCases } from './cases.mjs';

const RELATIVE_TOLERANCE = 1e-12;
const baseline = JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8'));

function assertSame(actual, expected, path) {
  if (typeof expected === 'number') {
    assert.equal(typeof actual, 'number', path);
    const allowed = RELATIVE_TOLERANCE * Math.max(1, Math.abs(expected));
    assert.ok(Math.abs(actual - expected) <= allowed, `${path}: ${actual} != ${expected}`);
  } else if (expected && typeof expected === 'object') {
    assert.deepEqual(Object.keys(actual), Object.keys(expected), path);
    for (const key of Object.keys(expected)) assertSame(actual[key], expected[key], `${path}.${key}`);
  } else {
    assert.equal(actual, expected, path);
  }
}

const actual = await calculateCases(core);

test('모든 기준 항목을 계산한다', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(baseline));
});

for (const name of Object.keys(baseline)) {
  test(`${name} 값이 기준과 같다`, () => assertSame(actual[name], baseline[name], name));
}
