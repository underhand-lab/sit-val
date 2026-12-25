import { matrixBuilder, type StateManager } from '@sit-val/lib/matrix-builder';
import * as TransitionEngine from '@sit-val/lib/transition-engine';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import { calculateIndividualLineup } from './calculate-individual-lineup';

const BATTERS = 9;
const INNINGS = 9;
const STATES = 24;
const STRIDE = STATES + 1;
const STARTS = 12;
const PRECISE_ROUNDS = 3;
const MIN_GAIN = 1e-9;
const NEGLIGIBLE_MASS = 1e-13;
const MAX_PLATE_APPEARANCES = 5000;

/** best는 기대 득점이 가장 높은 타순, worst는 가장 낮은 타순을 찾는다. */
export type LineupGoal = 'best' | 'worst';

export interface LineupOptimizationResult {
    /** 새 타순의 각 자리에 올 선수의 현재 타순 번호(0부터) */
    order: number[];
    currentRE: number;
    foundRE: number;
}

type Evaluate = (order: number[]) => number;

const singleBatterStates: StateManager = {
    size: () => STATES,
    nextB: () => 0,
    getIndex: (_, out, b3, b2, b1) => out * 8 + b3 * 4 + b2 * 2 + b1,
    reverseState: (i) => [0, i >> 3, (i >> 2) & 1, (i >> 1) & 1, i & 1],
};

/** 타석을 하나씩 진행시키며 9이닝 기대 득점을 구한다. calculateLineupRE의 total_re와 같은 값이다. */
export function createOrderEvaluator(lineup: Record<string, number>[], runner: RunnerStats): Evaluate {
    const engine = new TransitionEngine.Standard();
    const batters = lineup.map((ability) => {
        const { P, R } = matrixBuilder([ability], runner, singleBatterStates, engine);
        const edges = P.slice(0, STATES).flatMap((row, from) =>
            row.flatMap((prob, to) => prob > 0 ? [from, to, prob] : []));
        return { edges: Float64Array.from(edges), rewards: Float64Array.from(R, ([reward]) => reward) };
    });
    let current = new Float64Array(STRIDE * (INNINGS + 1));
    let next = new Float64Array(current.length);

    return (order) => {
        current.fill(0);
        current[0] = 1;
        let total = 0;
        for (let plate = 0; plate < MAX_PLATE_APPEARANCES; plate++) {
            const { edges, rewards } = batters[order[plate % BATTERS]];
            next.fill(0);
            let remaining = 0;
            // 한 이닝에는 최소 3타석이 필요하다.
            const lastInning = Math.min(INNINGS - 1, Math.floor(plate / 3));
            for (let inning = 0; inning <= lastInning; inning++) {
                const base = inning * STRIDE;
                let mass = 0;
                for (let state = 0; state < STATES; state++) {
                    mass += current[base + state];
                    total += current[base + state] * rewards[state];
                }
                if (mass < NEGLIGIBLE_MASS) continue;
                remaining += mass;
                for (let k = 0; k < edges.length; k += 3) {
                    const to = edges[k + 1] === STATES ? base + STRIDE : base + edges[k + 1];
                    next[to] += current[base + edges[k]] * edges[k + 2];
                }
            }
            [current, next] = [next, current];
            if (remaining < 1e-10) return total;
        }
        throw new Error('아웃 확률이 너무 낮아 타순을 비교할 수 없습니다.');
    };
}

function swapped(order: number[], i: number, j: number): number[] {
    const result = [...order];
    [result[i], result[j]] = [result[j], result[i]];
    return result;
}

function climb(start: number[], evaluate: Evaluate, reach: number, maxRounds = Infinity) {
    let best = { order: start, value: evaluate(start) };
    for (let round = 0; round < maxRounds; round++) {
        const origin = best;
        for (let i = 0; i < BATTERS - 1; i++) {
            for (let j = i + 1; j <= Math.min(BATTERS - 1, i + reach); j++) {
                const order = swapped(origin.order, i, j);
                const value = evaluate(order);
                if (value > best.value + MIN_GAIN) best = { order, value };
            }
        }
        if (best === origin) break;
    }
    return best;
}

/** 같은 입력에 항상 같은 결과가 나오도록 고정된 난수열로 섞는다. */
function createStarts(): number[][] {
    let seed = 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const identity = Array.from({ length: BATTERS }, (_, i) => i);
    return Array.from({ length: STARTS }, (_, index) => {
        let order = identity;
        for (let i = BATTERS - 1; index > 0 && i > 0; i--) order = swapped(order, i, Math.floor(random() * (i + 1)));
        return order;
    });
}

function averageProfile(profiles: RunnerStats[]): RunnerStats {
    const average = { ...profiles[0] };
    for (const key of Object.keys(average) as (keyof RunnerStats)[]) {
        average[key] = profiles.reduce((sum, profile) => sum + profile[key], 0) / profiles.length;
    }
    return average;
}

/** profiles를 넘기면 평균 주루로 후보를 추린 뒤 개인별 주루로 다시 비교한다. */
export function optimizeLineup(
    lineup: Record<string, number>[],
    runner: RunnerStats,
    goal: LineupGoal,
    profiles?: RunnerStats[],
): LineupOptimizationResult {
    const starts = createStarts();
    // 최악을 찾을 때는 부호를 뒤집어 같은 탐색으로 최댓값을 찾는다.
    const sign = goal === 'best' ? 1 : -1;
    const evaluateRE = createOrderEvaluator(lineup, profiles ? averageProfile(profiles) : runner);
    const evaluate: Evaluate = (order) => sign * evaluateRE(order);
    const candidates = starts.map((start) => climb(start, evaluate, BATTERS));
    const pickBest = (items: typeof candidates) => items.reduce((best, item) => item.value > best.value + MIN_GAIN ? item : best);

    if (!profiles) {
        const best = pickBest(candidates);
        return { order: best.order, currentRE: sign * evaluate(starts[0]), foundRE: sign * best.value };
    }

    const known = new Map<string, number>();
    const evaluatePrecisely: Evaluate = (order) => {
        const key = order.join();
        const value = known.get(key) ?? sign * calculateIndividualLineup(
            order.map((i) => lineup[i]), order.map((i) => profiles[i]), runner.passedball).total_re;
        known.set(key, value);
        return value;
    };
    const precise = [starts[0], ...candidates.map(({ order }) => order)]
        .map((order) => ({ order, value: evaluatePrecisely(order) }));
    const best = climb(pickBest(precise).order, evaluatePrecisely, 1, PRECISE_ROUNDS);
    return { order: best.order, currentRE: sign * precise[0].value, foundRE: sign * best.value };
}
