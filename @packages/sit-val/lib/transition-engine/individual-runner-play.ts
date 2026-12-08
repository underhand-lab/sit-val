import type { RunnerStats } from '../../types/RunnerStats';
import { lineupPlay, type Bases, type RunnerPlay } from './lineup-play';
import type { ActionType } from './types';

export function individualRunnerPlay(
    action: ActionType,
    out: number,
    bases: Bases,
    batter: number,
    profiles: RunnerStats[],
    passedBall: number,
): RunnerPlay[] {
    const profile = (slot: number) => profiles[slot - 1];
    let plays = lineupPlay(action, out, bases, batter, profile);
    for (const from of [1, 0, 1] as const) {
        plays = plays.flatMap(play => {
            const runner = play.bases[from];
            if (!runner || play.bases[from + 1] || out + play.retired.length >= 3) return [play];
            const r = profile(runner);
            const safe = from === 0 ? r.s_r1_r2_safe : r.s_r2_r3_safe;
            const caught = from === 0 ? r.s_r1_r2_out : r.s_r2_r3_out;
            const moved = [...play.bases] as Bases;
            const removed = [...play.bases] as Bases;
            moved[from] = removed[from] = 0;
            moved[from + 1] = runner;
            return [
                { ...play, prob: play.prob * Math.max(0, 1 - safe - caught) },
                { ...play, prob: play.prob * safe, bases: moved },
                { ...play, prob: play.prob * caught, bases: removed, retired: [...play.retired, runner] },
            ].filter(next => next.prob !== 0);
        });
    }

    function advanceOnPassedBall(play: RunnerPlay): RunnerPlay[] {
        const [first, second, third] = play.bases;
        if (!passedBall || !(first || second || third) || out + play.retired.length >= 3) return [play];
        const advanced: RunnerPlay = {
            ...play,
            prob: play.prob * passedBall,
            bases: [0, first, second],
            scored: third ? [...play.scored, third] : play.scored,
        };
        return [
            { ...play, prob: play.prob * (1 - passedBall) },
            ...advanceOnPassedBall(advanced),
        ];
    }

    return plays.flatMap(advanceOnPassedBall).filter(play => play.prob !== 0);
}
