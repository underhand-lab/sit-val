import { individualRunnerPlay } from '../lib/transition-engine/individual-runner-play';
import type { Bases } from '../lib/transition-engine/lineup-play';
import type { RunnerStats } from '../types/RunnerStats';
import { actions } from './individual-runner-graph';

export const BATTERS = 9;
const CLASSES = 24;
const BATTER = 4;
const BOUND_ROUNDS = 100;

/** 아웃과 주자 유무가 같은 상황 묶음. 전이 확률은 타자와 주자가 누구인지로 찾는다. */
interface SituationClass {
    out: number;
    occupied: number[];
    keyStart: number;
    probStart: number;
    /** 다음 아웃과 각 루에 올 사람. 1~3은 원래 그 루에 있던 주자, 4는 타자다. */
    targets: { out: number; bases: Bases }[];
    /** 타자와 주자가 모두 다른 사람인 조합 */
    keys: number[];
}

export interface PlateResult { reward: number; end: number }

export interface InningModel {
    stateCount: number;
    /** 한 타석을 진행한다. sequence[plate % 9]가 타자이고, 주자는 몇 타석 전 타자인지로 구분한다. */
    step(current: Float64Array, next: Float64Array, sequence: ArrayLike<number>, plate: number): PlateResult;
    /** 상태마다 이닝이 끝날 때까지 더 낼 득점의 하한과 상한. 타순과 관계없이 성립한다. */
    lowest: Float64Array;
    highest: Float64Array;
}

function buildClass(index: number, abilities: Record<string, number>[], profiles: RunnerStats[], passedBall: number) {
    const out = index >> 3;
    const occupied = [0, 1, 2].filter((base) => (index >> base) & 1);
    const size = BATTERS ** (occupied.length + 1);
    const rewards = new Float64Array(size);
    const ends = new Float64Array(size);
    const targets: SituationClass['targets'] = [];
    const targetIndexes = new Map<number, number>();
    const entries: { key: number; target: number; prob: number }[] = [];
    const keys: number[] = [];

    for (let key = 0; key < size; key++) {
        const people = Array.from({ length: occupied.length + 1 }, (_, i) => Math.floor(key / BATTERS ** i) % BATTERS);
        if (new Set(people).size !== people.length) continue;
        keys.push(key);
        const [batter, ...runners] = people;
        const bases: Bases = [0, 0, 0];
        occupied.forEach((base, i) => { bases[base] = runners[i] + 1; });
        for (const action of actions) {
            const pAction = abilities[batter][action];
            if (!pAction) continue;
            for (const play of individualRunnerPlay(action, out, bases, batter + 1, profiles, passedBall)) {
                const prob = pAction * play.prob;
                if (prob <= 0) continue;
                rewards[key] += prob * play.scored.length;
                const nextOut = out + play.retired.length;
                if (nextOut >= 3) {
                    ends[key] += prob;
                    continue;
                }
                const next = play.bases.map((person) =>
                    !person ? 0 : person === batter + 1 ? BATTER : bases.indexOf(person) + 1) as Bases;
                const code = ((nextOut * 5 + next[0]) * 5 + next[1]) * 5 + next[2];
                let target = targetIndexes.get(code);
                if (target === undefined) {
                    target = targets.length;
                    targetIndexes.set(code, target);
                    targets.push({ out: nextOut, bases: next });
                }
                entries.push({ key, target, prob });
            }
        }
    }
    const probs = new Float64Array(size * targets.length);
    for (const { key, target, prob } of entries) probs[key * targets.length + target] += prob;
    return { out, occupied, targets, keys, rewards, ends, probs };
}

function concat(parts: Float64Array[]): Float64Array {
    const result = new Float64Array(parts.reduce((sum, part) => sum + part.length, 0));
    let start = 0;
    for (const part of parts) {
        result.set(part, start);
        start += part.length;
    }
    return result;
}

const classOf = (out: number, bases: Bases) =>
    out * 8 + (bases[0] ? 1 : 0) + (bases[1] ? 2 : 0) + (bases[2] ? 4 : 0);

/** 누가 나오든 성립하도록 상황마다 가장 불리하거나 유리한 타자와 주자를 골라 남은 득점의 범위를 구한다. */
function boundRemainingRuns(classes: SituationClass[], rewards: Float64Array, probs: Float64Array, abilities: Record<string, number>[]) {
    // 9타석 안에 아웃이 한 번 이상 나올 확률의 하한
    const outChance = 1 - abilities.reduce((safe, ability) => safe * Math.max(0, 1 - ability.so - ability.fo - ability.go), 1);
    if (outChance < 1e-6) throw new Error('아웃 확률이 너무 낮아 타순을 비교할 수 없습니다.');
    const lowest = new Float64Array(CLASSES);
    // 득점은 이미 나간 주자 수와 앞으로 나올 타석 수의 합을 넘을 수 없다.
    const highest = Float64Array.from(classes, ({ out, occupied }) => occupied.length + BATTERS * (3 - out) / outChance);
    const improve = (bound: Float64Array, pick: (a: number, b: number) => number, worst: number, tighten: (a: number, b: number) => number) => {
        const previous = bound.slice();
        classes.forEach(({ keys, keyStart, probStart, targets }, index) => {
            const nextClasses = targets.map((target) => classOf(target.out, target.bases));
            let extreme = worst;
            for (const key of keys) {
                let value = rewards[keyStart + key];
                const row = probStart + key * targets.length;
                for (let e = 0; e < nextClasses.length; e++) value += probs[row + e] * previous[nextClasses[e]];
                extreme = pick(extreme, value);
            }
            bound[index] = tighten(bound[index], extreme);
        });
    };
    for (let round = 0; round < BOUND_ROUNDS; round++) {
        improve(lowest, Math.min, Infinity, Math.max);
        improve(highest, Math.max, -Infinity, Math.min);
    }
    return { lowest, highest };
}

/**
 * 한 이닝의 타석 전이를 미리 계산한다.
 * 주자 뒤에 나온 타자는 모두 아웃됐거나 그 주자 뒤의 루에 있으므로, 주자는 최근 5타석 안에 나온 타자다.
 * 그래서 누가 어느 루에 있는지까지 구분해도 타석마다 가능한 상태는 66개뿐이다.
 */
export function createInningModel(abilities: Record<string, number>[], profiles: RunnerStats[], passedBall: number): InningModel {
    const built = Array.from({ length: CLASSES }, (_, index) => buildClass(index, abilities, profiles, passedBall));
    let keyStart = 0;
    let probStart = 0;
    const classes = built.map(({ out, occupied, targets, keys, rewards, probs }): SituationClass => {
        const item = { out, occupied, targets, keys, keyStart, probStart };
        keyStart += rewards.length;
        probStart += probs.length;
        return item;
    });
    const rewards = concat(built.map((item) => item.rewards));
    const ends = concat(built.map((item) => item.ends));
    const probs = concat(built.map((item) => item.probs));

    const states: { out: number; ages: Bases }[] = [];
    const indexes = new Map<string, number>();
    const intern = (out: number, ages: Bases) => {
        const key = [out, ...ages].join();
        const index = indexes.get(key) ?? states.push({ out, ages }) - 1;
        indexes.set(key, index);
        return index;
    };
    intern(0, [0, 0, 0]);
    const edgeStarts: number[] = [0];
    const edgeTargets: number[] = [];
    for (const { out, ages } of states) {
        for (const target of classes[classOf(out, ages)].targets) {
            edgeTargets.push(intern(target.out, target.bases.map((from) =>
                from === 0 ? 0 : from === BATTER ? 1 : ages[from - 1] + 1) as Bases));
        }
        edgeStarts.push(edgeTargets.length);
    }
    const stateCount = states.length;
    const classIndexes = states.map(({ out, ages }) => classOf(out, ages));
    const keyStarts = Int32Array.from(classIndexes, (index) => classes[index].keyStart);
    const probStarts = Int32Array.from(classIndexes, (index) => classes[index].probStart);
    const starts = Int32Array.from(edgeStarts);
    const to = Int32Array.from(edgeTargets);
    const runnerCounts = Int32Array.from(states, ({ ages }) => ages.filter(Boolean).length);
    const runnerAges = Int32Array.from(states.flatMap(({ ages }) => {
        const present = ages.filter(Boolean);
        return [present[0] ?? 0, present[1] ?? 0, present[2] ?? 0];
    }));
    const result: PlateResult = { reward: 0, end: 0 };
    const people = new Int32Array(BATTERS);

    const step: InningModel['step'] = (current, next, sequence, plate) => {
        next.fill(0);
        for (let age = 0; age < BATTERS; age++) people[age] = plate >= age ? sequence[(plate - age) % BATTERS] : 0;
        let reward = 0;
        let end = 0;
        for (let state = 0; state < stateCount; state++) {
            const mass = current[state];
            if (mass === 0) continue;
            let key = people[0];
            const count = runnerCounts[state];
            if (count > 0) key += BATTERS * people[runnerAges[state * 3]];
            if (count > 1) key += BATTERS * BATTERS * people[runnerAges[state * 3 + 1]];
            if (count > 2) key += BATTERS * BATTERS * BATTERS * people[runnerAges[state * 3 + 2]];
            reward += mass * rewards[keyStarts[state] + key];
            end += mass * ends[keyStarts[state] + key];
            const first = starts[state];
            const last = starts[state + 1];
            const shift = probStarts[state] + key * (last - first) - first;
            for (let edge = first; edge < last; edge++) next[to[edge]] += mass * probs[shift + edge];
        }
        result.reward = reward;
        result.end = end;
        return result;
    };

    const bounds = boundRemainingRuns(classes, rewards, probs, abilities);
    return {
        stateCount, step,
        lowest: Float64Array.from(classIndexes, (index) => bounds.lowest[index]),
        highest: Float64Array.from(classIndexes, (index) => bounds.highest[index]),
    };
}
