import type { RunnerStats } from '../../../../@packages/sit-val-core/types/RunnerStats';

export const common: RunnerStats = {
    passedball: .03, s_r1_r2_safe: .1, s_r1_r2_out: .03, s_r2_r3_safe: .004, s_r2_r3_out: .001,
    '1B_r2_home_safe': .4, '1B_r2_home_out': .05, '1B_r2_r3_safe': .55, '1B_r1_r3_safe': .3,
    '1B_r1_r3_out': .05, '1B_r1_r2_safe': .65, '2B_r1_home_safe': .7, '2B_r1_home_out': .05,
    '2B_r1_r3_safe': .25, fo_r3_home_safe: .85, fo_r3_home_out: .05, fo_r3_r3_safe: .1,
    go_r1_r2_out: .3, go_b_r1_out: .3,
};
export const lineup = Array.from({ length: 9 }, () =>
    Object.fromEntries(Object.entries({ bb: 111, so: 89, fo: 135, go: 117, '1B': 65, '2B': 23, '3B': 0, hr: 56 })
        .map(([key, count]) => [key, count / 596])));
export const changed = { s_r1_r2_safe: .4 };
export const overrides = lineup.map((_, slot) => slot === 0 ? changed : null);
