import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as core from '../dist/index.js';
import { calculateCases, lineupRecords, runner } from './cases.mjs';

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

const homeRates = {
  go_r3_r3_safe: 0.3, go_r3_home_out: 0.1, go_loaded_home_out: 0.2, go_loaded_home_dp: 0.15,
};
const summarize = (plays) => {
  const sums = new Map();
  for (const { prob, outs, bases, runs } of plays) {
    const key = `${outs}/${bases.map(base => (base ? 1 : 0)).join('')}/${runs}`;
    sums.set(key, (sums.get(key) ?? 0) + prob);
  }
  return sums;
};
const commonPlays = (state, r) => summarize(new core.TransitionEngine().getTransitions('go', state, r)
  .map(({ outDelta, ...play }) => ({ ...play, outs: outDelta })));
const individualPlays = ({ out, b1, b2, b3 }, r) => summarize(
  core.lineupPlay('go', out, [b1 && 1, b2 && 2, b3 && 3], 4, () => r)
    .map(({ prob, bases, scored, retired }) => ({ prob, bases, runs: scored.length, outs: retired.length })));
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-12, message);

test('땅볼 홈 승부 확률이 정한 전이로 나뉜다', () => {
  const r = { ...noExtraBases, ...homeRates };
  for (const out of [0, 1]) {
    for (const b2 of [0, 1]) {
      const third = commonPlays({ out, b1: 0, b2, b3: 1 }, r);
      near(third.get(`1/0${b2}1/0`), 0.3, '잔류');
      near(third.get(`1/10${b2}/0`), 0.1, '홈 아웃');
      near(third.get(`1/00${b2}/1`), 0.6, '득점');
    }
    const loaded = commonPlays({ out, b1: 1, b2: 1, b3: 1 }, r);
    near(loaded.get('1/111/0'), 0.2, '홈 포스아웃');
    near(loaded.get('1/101/1'), 0.65 * 0.3, '1루 주자 아웃');
    near(loaded.get('1/011/1'), 0.65 * 0.3, '타자 아웃');
  }
  const loaded = commonPlays({ out: 0, b1: 1, b2: 1, b3: 1 }, r);
  near(loaded.get('2/011/0'), 0.15, '홈 병살');
  near(loaded.get('2/001/1'), 0.65 * 0.4, '일반 병살');
});

test('공통 주루와 개인 주루의 땅볼 전이가 같고 확률 합이 1이다', () => {
  for (const rates of [{}, homeRates]) {
    const r = { ...noExtraBases, ...rates };
    for (const out of [0, 1]) {
      for (let mask = 0; mask < 8; mask++) {
        const state = { out, b1: mask & 1, b2: (mask >> 1) & 1, b3: mask >> 2 };
        const common = commonPlays(state, r);
        const individual = individualPlays(state, r);
        assert.deepEqual([...common.keys()].sort(), [...individual.keys()].sort());
        for (const [key, prob] of common) near(prob, individual.get(key), `${JSON.stringify(state)} ${key}`);
        near([...common.values()].reduce((sum, prob) => sum + prob, 0), 1, '확률 합');
      }
    }
  }
});

const lineupAbilities = lineupRecords.map(record => core.calculateBatterAbility(new core.BatterStats(record)));
const analyze = (rates, extra = {}) => core.runAnalysis({
  id: 1, type: 'calculate-lineup-re', lineupAbilities, runnerAbility: { ...runner, ...rates }, ...extra,
});

test('땅볼 홈 승부 확률은 0이면 결과를 바꾸지 않고 개인 설정으로 바꿀 수 없다', async () => {
  const zeros = Object.fromEntries(Object.keys(homeRates).map(key => [key, 0]));
  assert.deepEqual((await analyze(zeros)).result, (await analyze({})).result);
  const applied = (await analyze(homeRates)).result;
  assert.ok(applied.total_re < (await analyze({})).result.total_re);
  const individualRunnerStats = lineupAbilities.map(() => ({ go_r3_r3_safe: 0.9 }));
  assert.deepEqual((await analyze(homeRates, { individualRunnerStats })).result, applied);
});

test('개인 주루 라인업에도 땅볼 홈 승부 확률이 적용된다', async () => {
  const individualRunnerStats = lineupAbilities.map((_, slot) => (slot === 0 ? { s_r1_r2_safe: 0.4 } : null));
  const before = (await analyze({}, { individualRunnerStats })).result;
  const after = (await analyze(homeRates, { individualRunnerStats })).result;
  assert.ok(after.total_re < before.total_re);
});

test('잘못된 땅볼 홈 승부 확률을 거부한다', async () => {
  for (const rates of [
    { go_r3_r3_safe: -0.1 }, { go_loaded_home_dp: NaN },
    { go_r3_r3_safe: 0.6, go_r3_home_out: 0.5 }, { go_loaded_home_out: 0.6, go_loaded_home_dp: 0.5 },
  ]) assert.ok('error' in await analyze(rates));
});

/** 앞의 3명과 뒤의 6명이 각각 같은 능력이면 서로 다른 타순은 84개뿐이라 전부 비교할 수 있다. */
const twoTypeOrders = Array.from({ length: 512 }, (_, mask) => Array.from({ length: 9 }, (_, i) => (mask >> i) & 1))
  .filter(slots => slots.reduce((sum, slot) => sum + slot, 0) === 3);

for (const individual of [false, true]) {
  test(`최적·최악 타순이 모든 타순을 비교한 결과와 같다 (개인 주루 ${individual ? '있음' : '없음'})`, async () => {
    const abilityOf = isFirst => lineupAbilities[isFirst ? 3 : 8];
    const statsOf = isFirst => (individual && isFirst ? { s_r1_r2_safe: 0.4, s_r1_r2_out: 0.08 } : null);
    const request = slots => ({
      id: 1, runnerAbility: runner, lineupAbilities: slots.map(abilityOf), individualRunnerStats: slots.map(statsOf),
    });
    const values = [];
    for (const slots of twoTypeOrders) {
      values.push((await core.runAnalysis({ ...request(slots), type: 'calculate-lineup-re' })).result.total_re);
    }
    const search = async goal => (await core.runAnalysis(
      { ...request([1, 1, 1, 0, 0, 0, 0, 0, 0]), type: 'optimize-lineup', goal })).result.foundRE;
    assert.ok(Math.abs(await search('best') - Math.max(...values)) < 1e-8);
    assert.ok(Math.abs(await search('worst') - Math.min(...values)) < 1e-8);
  });
}
