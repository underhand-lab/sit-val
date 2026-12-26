import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as core from '../dist/index.js';
import { calculateCases, runner } from './cases.mjs';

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

const noExtraBases = {
  ...runner, passedball: 0,
  s_r1_r2_safe: 0, s_r1_r2_out: 0, s_r2_r3_safe: 0, s_r2_r3_out: 0,
};

for (const [b2, b3] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
  test(`무사 병살은 3루 주자가 득점하고 2루 주자가 3루로 간다 (2루 ${b2}, 3루 ${b3})`, () => {
    const plays = new core.TransitionEngine()
      .getTransitions('go', { out: 0, b1: 1, b2, b3 }, noExtraBases)
      .filter(play => play.outDelta === 2);
    assert.equal(plays.length, 1);
    assert.deepEqual(plays[0].bases, [0, 0, b2]);
    assert.equal(plays[0].runs, b3);
  });

  test(`1사 병살은 득점 없이 이닝이 끝난다 (2루 ${b2}, 3루 ${b3})`, () => {
    const plays = new core.TransitionEngine()
      .getTransitions('go', { out: 1, b1: 1, b2, b3 }, noExtraBases)
      .filter(play => play.outDelta === 2);
    assert.equal(plays.length, 1);
    assert.equal(plays[0].runs, 0);
  });
}
