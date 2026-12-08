import { individualRunnerPlay } from '@sit-val/lib/transition-engine/individual-runner-play';
import type { Bases } from '@sit-val/lib/transition-engine/lineup-play';
import type { ActionType } from '@sit-val/lib/transition-engine';
import type { RunnerStats } from '@sit-val/types/RunnerStats';

export const actions: ActionType[] = ['bb', 'so', 'fo', 'go', '1B', '2B', '3B', 'hr'];
const probabilityTolerance = 1e-12;

interface Edge {
    to: number; // -1: 이닝 종료
    prob: number;
    runs: number;
}

interface State {
    batter: number;
    out: number;
    bases: Bases;
    edges: Edge[];
}

export function buildIndividualRunnerGraph(
    lineup: Record<string, number>[],
    profiles: RunnerStats[],
    passedBall: number,
) {
    const probabilities = lineup.map(ability => {
        const values = actions.map(action => ability[action]);
        const sum = values.reduce((total, value) => total + value, 0);
        if (!Number.isFinite(sum) || sum <= 0 || values.some(value => value < 0)) {
            throw new Error('타격 확률이 올바르지 않습니다.');
        }
        return values.map(value => value / sum);
    });
    const states: State[] = [];
    const indexes = new Map<number, number>();
    const intern = (batter: number, out: number, bases: Bases) => {
        const key = ((batter * 3 + out) * 10 + bases[0]) * 100 + bases[1] * 10 + bases[2];
        const known = indexes.get(key);
        if (known !== undefined) return known;
        const index = states.length;
        indexes.set(key, index);
        states.push({ batter, out, bases, edges: [] });
        return index;
    };
    const starts = lineup.map((_, batter) => intern(batter, 0, [0, 0, 0]));
    let transitionCount = 0;

    for (const state of states) {
        const { batter, out, bases } = state;
        const nextBatter = (batter + 1) % lineup.length;
        const edges = new Map<number, Edge>();
        for (const [index, action] of actions.entries()) {
            const pAction = probabilities[batter][index];
            if (!pAction) continue;
            const plays = individualRunnerPlay(action, out, bases, batter + 1, profiles, passedBall);
            for (const play of plays) {
                if (!Number.isFinite(play.prob) || play.prob < -probabilityTolerance) {
                    throw new Error('주루 전이 확률이 올바르지 않습니다. 땅볼은 주자와 타자의 아웃 확률을 합산합니다.');
                }
                const prob = pAction * play.prob;
                if (prob <= 0) continue;
                const nextOut = out + play.retired.length;
                const to = nextOut >= 3 ? -1 : intern(nextBatter, nextOut, play.bases);
                const runs = play.scored.length;
                const key = (to + 1) * 5 + runs;
                const existing = edges.get(key);
                if (existing) existing.prob += prob;
                else edges.set(key, { to, prob, runs });
            }
        }
        const sum = [...edges.values()].reduce((total, edge) => total + edge.prob, 0);
        if (Math.abs(sum - 1) > probabilityTolerance) {
            throw new Error('주루 전이 확률 합이 1이어야 합니다.');
        }
        state.edges = [...edges.values()];
        transitionCount += state.edges.length;
    }

    const incoming: number[][] = states.map(() => []);
    const canEnd = new Uint8Array(states.length);
    const queue: number[] = [];
    states.forEach(({ edges }, from) => {
        for (const { to } of edges) {
            if (to >= 0) incoming[to].push(from);
            else if (!canEnd[from]) {
                canEnd[from] = 1;
                queue.push(from);
            }
        }
    });
    for (const index of queue) {
        for (const from of incoming[index]) {
            if (canEnd[from]) continue;
            canEnd[from] = 1;
            queue.push(from);
        }
    }
    if (queue.length !== states.length) {
        throw new Error('이닝이 종료되지 않을 가능성이 있는 라인업입니다.');
    }
    return { states, starts, transitionCount };
}
