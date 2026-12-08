import type { RunnerStats } from '../../types/RunnerStats';
import type { ActionType } from './types';

export type Bases = [number, number, number];
export interface RunnerPlay {
    prob: number;
    bases: Bases;
    scored: number[];
    retired: number[];
}

const present = (runners: number[]) => runners.filter(Boolean);

export function lineupPlay(
    action: ActionType,
    out: number,
    bases: Bases,
    batter: number,
    profile: (runner: number) => RunnerStats,
): RunnerPlay[] {
    const [first, second, third] = bases;
    const play = (prob: number, bases: Bases, scored: number[] = [], retired: number[] = []): RunnerPlay =>
        ({ prob, bases, scored: present(scored), retired });
    switch (action) {
        case 'bb':
            if (!first) return [play(1, [batter, second, third])];
            if (!second) return [play(1, [batter, first, third])];
            return [play(1, [batter, first, second], [third])];
        case 'so':
            return [play(1, bases, [], [batter])];
        case 'fo': {
            if (!third || out === 2) return [play(1, bases, [], [batter])];
            const r = profile(third);
            return [
                play(r.fo_r3_r3_safe, bases, [], [batter]),
                play(r.fo_r3_home_safe, [first, second, 0], [third], [batter]),
                play(r.fo_r3_home_out, [first, second, 0], [], [batter, third]),
            ];
        }
        case 'go': {
            if (out === 2) return [play(1, bases, [], [batter])];
            if (!first) return [play(1, [0, first, second], [third], [batter])];
            const force = profile(first).go_r1_r2_out;
            const atFirst = profile(batter).go_b_r1_out;
            return [
                play(force, [batter, 0, second], [third], [first]),
                play(atFirst, [0, first, second], [third], [batter]),
                play(1 - force - atFirst, out === 0 ? [0, 0, second] : [0, second, third],
                    out === 0 ? [third] : [], [first, batter]),
            ];
        }
        case '1B': {
            if (second) {
                const r = profile(second);
                return [
                    play(r['1B_r2_home_safe'], [batter, first, 0], [third, second]),
                    play(r['1B_r2_home_out'], [batter, first, 0], [third], [second]),
                    play(r['1B_r2_r3_safe'], [batter, first, second], [third]),
                ];
            }
            if (!first) return [play(1, [batter, 0, 0], [third])];
            const r = profile(first);
            return [
                play(r['1B_r1_r3_safe'], [batter, 0, first], [third]),
                play(r['1B_r1_r3_out'], [batter, 0, 0], [third], [first]),
                play(r['1B_r1_r2_safe'], [batter, first, 0], [third]),
            ];
        }
        case '2B': {
            if (!first) return [play(1, [0, batter, 0], [second, third])];
            const r = profile(first);
            return [
                play(r['2B_r1_home_safe'], [0, batter, 0], [second, third, first]),
                play(r['2B_r1_home_out'], [0, batter, 0], [second, third], [first]),
                play(r['2B_r1_r3_safe'], [0, batter, first], [second, third]),
            ];
        }
        case '3B':
            return [play(1, [0, 0, batter], bases)];
        case 'hr':
            return [play(1, [0, 0, 0], [...bases, batter])];
        default:
            return [];
    }
}
