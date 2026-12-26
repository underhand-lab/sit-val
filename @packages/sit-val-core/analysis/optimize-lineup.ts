import type { RunnerStats } from '../types/RunnerStats';
import { calculateIndividualLineup } from './calculate-individual-lineup';
import { BATTERS, createInningModel, type InningModel } from './inning-model';
import { createOrderEvaluator } from './order-evaluator';

export { createOrderEvaluator } from './order-evaluator';

const INNINGS = 9;
/** 모든 타순을 이 타석 수까지 정확히 계산하고 그 뒤는 상한과 하한으로 묶는다. */
const SHARED_PLATES = 15;
const MIN_GAIN = 1e-9;
const NEGLIGIBLE_MASS = 1e-14;
const MAX_PLATES = 5000;
const FACTORIALS = [40320, 5040, 720, 120, 24, 6, 2, 1, 1];
const ORDERS = 362880;

/** best는 기대 득점이 가장 높은 타순, worst는 가장 낮은 타순을 찾는다. */
export type LineupGoal = 'best' | 'worst';

export interface LineupOptimizationResult {
    /** 새 타순의 각 자리에 올 선수의 현재 타순 번호(0부터) */
    order: number[];
    currentRE: number;
    foundRE: number;
}

/** 선두 타자부터 시작하는 이닝들의 요약. next는 다음 이닝 선두 타자가 몇 번째 뒤 타자인지의 확률이다. */
interface Innings {
    runs: Float64Array;
    next: Float64Array;
    /** 끝까지 계산하지 않고 남긴 확률 */
    open: Float64Array;
}

const createInnings = (size: number): Innings => ({
    runs: new Float64Array(size), next: new Float64Array(size * BATTERS), open: new Float64Array(size),
});

const rotate = (order: number[], by: number) => order.map((_, i) => order[(i + by) % BATTERS]);

/** 능력이 같은 선수끼리는 번호가 작은 선수가 앞에 오는 타순만 남긴다. */
function createCanonicalizer(lineup: Record<string, number>[], profiles: RunnerStats[]) {
    const describe = (value: object) => JSON.stringify(Object.entries(value).sort(([a], [b]) => a < b ? -1 : 1));
    const keys = lineup.map((ability, i) => describe(ability) + describe(profiles[i]));
    const twins = keys.map((key) => keys.flatMap((other, i) => other === key ? [i] : []));
    /** 바로 앞 번호의 같은 능력 선수. 없으면 -1이다. */
    const previousTwin = twins.map((group, i) => group[group.indexOf(i) - 1] ?? -1);
    const canonicalize = (order: number[]) => {
        const used = new Map<number, number>();
        return order.map((player) => {
            const group = twins[player];
            const count = used.get(group[0]) ?? 0;
            used.set(group[0], count + 1);
            return group[count];
        });
    };
    return { previousTwin, canonicalize };
}

function rankOrder(order: number[]): number {
    let rank = 0;
    for (let i = 0; i < BATTERS; i++) {
        let smaller = 0;
        for (let j = i + 1; j < BATTERS; j++) if (order[j] < order[i]) smaller++;
        rank += smaller * FACTORIALS[i];
    }
    return rank;
}

/** 앞부분이 같은 타순은 계산을 함께 쓰면서, 모든 타순의 첫 이닝을 SHARED_PLATES 타석까지 계산한다. */
function calculateAllInnings(model: InningModel, remainingRuns: Float64Array, previousTwin: number[]) {
    const innings = createInnings(ORDERS);
    const cycles: number[][] = [];
    const levels = Array.from({ length: SHARED_PLATES + 1 }, () => new Float64Array(model.stateCount));
    levels[0][0] = 1;
    const sequence = new Array<number>(BATTERS).fill(0);
    const ends = new Float64Array(SHARED_PLATES);

    const finish = (runs: number) => {
        for (let plate = BATTERS; plate < SHARED_PLATES; plate++) {
            const { reward, end } = model.step(levels[plate], levels[plate + 1], sequence, plate);
            runs += reward;
            ends[plate] = end;
        }
        const rank = rankOrder(sequence);
        const rest = levels[SHARED_PLATES];
        for (let state = 0; state < rest.length; state++) {
            innings.open[rank] += rest[state];
            runs += rest[state] * remainingRuns[state];
        }
        innings.runs[rank] = runs;
        for (let plate = 0; plate < SHARED_PLATES; plate++) innings.next[rank * BATTERS + (plate + 1) % BATTERS] += ends[plate];
        if (sequence[0] === 0) cycles.push([...sequence]);
    };
    const visit = (plate: number, used: number, runs: number) => {
        if (plate === BATTERS) {
            finish(runs);
            return;
        }
        for (let player = 0; player < BATTERS; player++) {
            const twin = previousTwin[player];
            if (used & (1 << player) || (twin >= 0 && !(used & (1 << twin)))) continue;
            sequence[plate] = player;
            const { reward, end } = model.step(levels[plate], levels[plate + 1], sequence, plate);
            ends[plate] = end;
            visit(plate + 1, used | (1 << player), runs + reward);
        }
    };
    visit(0, 0, 0);
    return { innings, cycles };
}

/** 같은 순환 타순의 9가지 시작점마다 9이닝 득점을 구한다. 남긴 확률은 가장 유리한(sign이 1) 선두 타자로 이어진다고 본다. */
function playGame({ runs, next, open }: Innings, rows: number[], sign: number): number[] {
    let future = new Array<number>(BATTERS).fill(0);
    for (let inning = 0; inning < INNINGS; inning++) {
        const extreme = sign * Math.max(...future.map((value) => sign * value));
        future = rows.map((row, leadoff) => {
            let value = runs[row] + open[row] * extreme;
            for (let ahead = 0; ahead < BATTERS; ahead++) value += next[row * BATTERS + ahead] * future[(leadoff + ahead) % BATTERS];
            return value;
        });
    }
    return future;
}

const ROTATIONS = Array.from({ length: BATTERS }, (_, i) => i);

/** 순환 타순 하나를 근사 없이 계산한다. */
function playExactly(model: InningModel, cycle: number[]): number[] {
    const innings = createInnings(BATTERS);
    for (const leadoff of ROTATIONS) {
        const sequence = rotate(cycle, leadoff);
        let current = new Float64Array(model.stateCount);
        let next = new Float64Array(model.stateCount);
        current[0] = 1;
        let open = 1;
        for (let plate = 0; open > NEGLIGIBLE_MASS; plate++) {
            if (plate === MAX_PLATES) throw new Error('아웃 확률이 너무 낮아 타순을 비교할 수 없습니다.');
            const { reward, end } = model.step(current, next, sequence, plate);
            innings.runs[leadoff] += reward;
            innings.next[leadoff * BATTERS + (plate + 1) % BATTERS] += end;
            [current, next] = [next, current];
            open = current.reduce((sum, mass) => sum + mass, 0);
        }
    }
    return playGame(innings, ROTATIONS, 1);
}

/** 9! 타순 전부의 득점 한계를 구하고, 지금까지 찾은 타순을 이길 수 있는 타순만 정확히 계산한다. */
function findExtremeOrder(lineup: Record<string, number>[], profiles: RunnerStats[], passedBall: number, sign: number): number[] {
    const model = createInningModel(lineup, profiles, passedBall);
    const { previousTwin, canonicalize } = createCanonicalizer(lineup, profiles);
    const { innings, cycles } = calculateAllInnings(model, sign > 0 ? model.highest : model.lowest, previousTwin);

    const limits = new Float64Array(cycles.length * BATTERS);
    cycles.forEach((cycle, index) => {
        const rows = ROTATIONS.map((by) => rankOrder(canonicalize(rotate(cycle, by))));
        playGame(innings, rows, sign).forEach((value, leadoff) => { limits[index * BATTERS + leadoff] = sign * value; });
    });

    const known = new Map<number, number[]>();
    let best = { order: ROTATIONS, value: sign * playExactly(model, ROTATIONS)[0] };
    const candidates = Array.from(limits.keys()).filter((i) => limits[i] > best.value + MIN_GAIN).sort((a, b) => limits[b] - limits[a]);
    for (const candidate of candidates) {
        if (limits[candidate] <= best.value + MIN_GAIN) break;
        const index = Math.floor(candidate / BATTERS);
        const values = known.get(index) ?? playExactly(model, cycles[index]);
        known.set(index, values);
        const value = sign * values[candidate % BATTERS];
        if (value > best.value + MIN_GAIN) best = { order: rotate(cycles[index], candidate % BATTERS), value };
    }
    return best.order;
}

/** 9명의 모든 타순 가운데 기대 득점이 가장 높거나 낮은 타순을 찾는다. profiles를 넘기면 개인별 주루를 반영한다. */
export function optimizeLineup(
    lineup: Record<string, number>[],
    runner: RunnerStats,
    goal: LineupGoal,
    profiles?: RunnerStats[],
): LineupOptimizationResult {
    const order = findExtremeOrder(lineup, profiles ?? lineup.map(() => runner), runner.passedball, goal === 'best' ? 1 : -1);
    const evaluate = profiles
        ? (order: number[]) => calculateIndividualLineup(order.map((i) => lineup[i]), order.map((i) => profiles[i]), runner.passedball).total_re
        : createOrderEvaluator(lineup, runner);
    return { order, currentRE: evaluate(ROTATIONS), foundRE: evaluate(order) };
}
