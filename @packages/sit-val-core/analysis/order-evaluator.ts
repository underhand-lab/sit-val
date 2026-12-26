import { matrixBuilder, type StateManager } from '../lib/matrix-builder';
import * as TransitionEngine from '../lib/transition-engine';
import type { RunnerStats } from '../types/RunnerStats';

const BATTERS = 9;
const INNINGS = 9;
const STATES = 24;
const STRIDE = STATES + 1;
const NEGLIGIBLE_MASS = 1e-13;
const MAX_PLATE_APPEARANCES = 5000;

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
