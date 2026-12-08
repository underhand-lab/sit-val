import { lusolve, slu, sparse, transpose } from 'mathjs';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import type { LineupCalculationResult } from './calculate-lineup-re';
import { buildIndividualRunnerGraph } from './individual-runner-graph';

export function calculateIndividualLineup(
    lineup: Record<string, number>[],
    profiles: RunnerStats[],
    passedBall: number,
): LineupCalculationResult {
    const { states, starts, transitionCount } = buildIndividualRunnerGraph(lineup, profiles, passedBall);
    const n = states.length;
    const system = sparse().resize([n, n]);
    const rewards = states.map(({ edges }, from) => {
        const coefficients = new Map([[from, 1]]);
        let reward = 0;
        for (const { to, prob, runs } of edges) {
            if (to >= 0) coefficients.set(to, (coefficients.get(to) ?? 0) - prob);
            reward += prob * runs;
        }
        for (const [to, value] of coefficients) system.set([from, to], value);
        return reward;
    });

    const forward = slu(system, 3, 1);
    const backward = slu(transpose(system), 3, 1);
    const solve = (factorization: typeof forward, rhs: number[]) => {
        const solution = (lusolve(factorization, rhs).valueOf() as number[][]).map(([value]) => value);
        if (solution.some(value => !Number.isFinite(value))) throw new Error('개인 주루 분석 해가 유한하지 않습니다.');
        return solution;
    };
    const mean = solve(forward, rewards);
    // Var(r + future) = E[Var(future | play)] + Var(r + E[future | play]).
    const variance = solve(forward, states.map(({ edges }, from) =>
        edges.reduce((sum, { to, prob, runs }) =>
            sum + prob * (runs + (to < 0 ? 0 : mean[to]) - mean[from]) ** 2, 0)));
    const visits = starts.map(start => solve(backward, states.map((_, i) => i === start ? 1 : 0)));
    const inningEndProbabilities = visits.map(row => {
        const nextStart = starts.map(() => 0);
        states.forEach(({ batter, edges }, from) => {
            for (const { to, prob } of edges) {
                if (to < 0) nextStart[(batter + 1) % starts.length] += row[from] * prob;
            }
        });
        const total = nextStart.reduce((sum, prob) => sum + prob, 0);
        if (Math.abs(total - 1) > 1e-6 || nextStart.some(prob => prob < -1e-9)) {
            throw new Error('이닝 종료 확률을 안정적으로 계산할 수 없습니다.');
        }
        return nextStart.map(prob => Math.max(0, prob) / total);
    });
    let startDist: number[] = starts.map((_, b) => b === 0 ? 1 : 0);
    const leadoff_vector = starts.map(() => 0);
    let total_re = 0;
    for (let inning = 0; inning < 9; inning++) {
        const next = starts.map(() => 0);
        startDist.forEach((prob, b) => {
            leadoff_vector[b] += prob;
            total_re += prob * mean[starts[b]];
            inningEndProbabilities[b].forEach((p, j) => { next[j] += prob * p; });
        });
        startDist = next;
    }

    const pa_vector = starts.map(() => 0);
    const situation = states.map(({ batter, out, bases }) =>
        batter * 24 + out * 8 + bases.reduce((mask, runner, i) => mask | (runner ? 1 << i : 0), 0));
    const weight = new Float64Array(starts.length * 24);
    const sumMean = new Float64Array(weight.length);
    const sumVariance = new Float64Array(weight.length);
    const actualVisits = states.map(({ batter }, i) => {
        const count = visits.reduce((sum, row, b) => sum + leadoff_vector[b] * row[i], 0);
        pa_vector[batter] += count;
        return count;
    });

    // 실제 9이닝에서 안 나오는 상황도 다른 선두타순에서 도달할 수 있다.
    // 이때는 9개 이닝 시작점을 같은 비중으로 둔 방문수로 합친다.
    const gameSituations = new Set(situation.filter((_, i) => actualVisits[i] > 0));
    situation.forEach((bucket, i) => {
        const count = gameSituations.has(bucket) ? actualVisits[i] : visits.reduce((sum, row) => sum + row[i], 0);
        weight[bucket] += count;
        sumMean[bucket] += count * mean[i];
    });
    situation.forEach((bucket, i) => {
        if (!weight[bucket]) return;
        const count = gameSituations.has(bucket) ? actualVisits[i] : visits.reduce((sum, row) => sum + row[i], 0);
        const bucketMean = sumMean[bucket] / weight[bucket];
        sumVariance[bucket] += count * (Math.max(0, variance[i]) + (mean[i] - bucketMean) ** 2);
    });
    const table = (sums: Float64Array) => starts.map((_, b) => Array.from({ length: 24 }, (_, j) => {
        const i = b * 24 + j;
        return weight[i] > 0 ? sums[i] / weight[i] : NaN;
    }));

    return {
        R: table(sumMean), variance: table(sumVariance), total_re, pa_vector, leadoff_vector,
        individualRunnerAnalysis: { stateCount: n, transitionCount, inningEndProbabilities },
    };
}
