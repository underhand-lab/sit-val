import { runAnalysis } from '../../../../@packages/sit-val-core/analysis';
import { calculateIndividualLineup } from '../../../../@packages/sit-val-core/analysis/calculate-individual-lineup';
import { actions, buildIndividualRunnerGraph } from '../../../../@packages/sit-val-core/analysis/individual-runner-graph';
import { individualRunnerPlay } from '../../../../@packages/sit-val-core/lib/transition-engine/individual-runner-play';
import type { Bases } from '../../../../@packages/sit-val-core/lib/transition-engine/lineup-play';
import type { LineupCalculationResult } from '../../../../@packages/sit-val-core/analysis';
import { common, lineup, changed, overrides } from './fixtures';

function assert(value: unknown, label: string): asserts value {
    if (!value) throw new Error(label);
}
const close = (actual: number, expected: number, tolerance = 1e-9) =>
    assert(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} != ${expected}`);
const ability = (hr: number, so: number) => Object.fromEntries(actions.map(action =>
    [action, action === 'hr' ? hr : action === 'so' ? so : 0]));
const equalProfiles = lineup.map(() => common);

export async function check() {
    const request = { id: 1, type: 'calculate-lineup-re', lineupAbilities: lineup, runnerAbility: common } as const;
    async function result(input: typeof request & { individualRunnerStats?: typeof overrides }) {
        const response = await runAnalysis(input);
        if ('error' in response) throw new Error(response.error);
        return response.result as LineupCalculationResult;
    }
    const baseline = await result(request);
    const same = await result({ ...request, individualRunnerStats: lineup.map(() => ({ s_r1_r2_safe: common.s_r1_r2_safe })) });
    assert(JSON.stringify(baseline) === JSON.stringify(same), 'identical-profile routing');

    const profiles = equalProfiles.map((profile, slot) => slot === 0 ? { ...profile, ...changed } : profile);
    for (const action of actions) for (let out = 0; out < 3; out++) for (let mask = 0; mask < 8; mask++) {
        const bases = [1, 2, 3].map((runner, i) => mask & (1 << i) ? runner : 0) as Bases;
        const plays = individualRunnerPlay(action, out, bases, 4, profiles, common.passedball);
        close(plays.reduce((sum, play) => sum + play.prob, 0), 1);
        for (const play of plays) {
            const before = [4, ...bases].filter(Boolean).sort().join();
            const after = [...play.bases, ...play.scored, ...play.retired].filter(Boolean).sort().join();
            assert(before === after, `runner conservation at ${action}/${out}/${mask}`);
        }
    }
    const adjusted = await result({ ...request, individualRunnerStats: overrides });
    const force = individualRunnerPlay('go', 0, [1, 2, 3], 4,
        [{ ...common, go_r1_r2_out: .1 }, common, common, { ...common, go_b_r1_out: .2, s_r1_r2_safe: 0, s_r1_r2_out: 0 }], 0);
    close(force.filter(p => p.retired[0] === 1 && !p.retired.includes(4)).reduce((sum, p) => sum + p.prob, 0), .1);
    close(force.filter(p => p.retired.join() === '4').reduce((sum, p) => sum + p.prob, 0), .2);
    const doublePlays = force.filter(p => p.retired.includes(1) && p.retired.includes(4));
    close(doublePlays.reduce((sum, p) => sum + p.prob, 0), .7);
    assert(doublePlays.every(p => p.bases.join() === '0,0,2' && p.scored.join() === '3'),
        'zero-out double play advances the second-base runner');
    const forced = calculateIndividualLineup(lineup, equalProfiles, common.passedball);
    assert(Math.abs(adjusted.total_re - forced.total_re) > .001, 'single profile changes result');
    for (const row of adjusted.individualRunnerAnalysis!.inningEndProbabilities) {
        close(row.reduce((a, b) => a + b, 0), 1);
    }

    const noGroundball = lineup.map(({ go, ...rest }) =>
        ({ ...Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, value / (1 - go)])), go: 0 }));
    const projected = await result({ ...request, lineupAbilities: noGroundball });
    const forcedNoGo = calculateIndividualLineup(noGroundball, equalProfiles, common.passedball);
    close(forcedNoGo.total_re, projected.total_re);
    for (const key of ['pa_vector', 'leadoff_vector'] as const) {
        forcedNoGo[key].forEach((value, i) => close(value, projected[key][i]));
    }
    forcedNoGo.R.forEach((row, b) => row.forEach((value, i) => {
        if (Number.isFinite(value)) close(value, projected.R[b][i]);
    }));

    const pOut = 1e-5;
    const geometric = calculateIndividualLineup(lineup.map(() => ability(1 - pOut, pOut)), equalProfiles, 0);
    close(geometric.total_re, 27 * (1 - pOut) / pOut, 1e-8);
    close(geometric.variance[0][0], 3 * (1 - pOut) / pOut ** 2, 1e-8);
    assert(Number.isNaN(geometric.R[0][1]), 'unreachable situation');
    const nonabsorbing = await runAnalysis({ ...request, lineupAbilities: lineup.map(() => ability(1, 0)),
        individualRunnerStats: overrides });
    assert('error' in nonabsorbing && nonabsorbing.error.includes('이닝이 종료되지'), 'nonabsorbing input');

    const graph = buildIndividualRunnerGraph(lineup, profiles, common.passedball);
    return {
        baselineRuns: baseline.total_re,
        forcedRuns: forced.total_re,
        individualRuns: adjusted.total_re,
        baselineVariance: baseline.variance[0][0],
        forcedVariance: forced.variance[0][0],
        states: graph.states.length,
        transitions: graph.transitionCount,
        sparseNonzeros: graph.states.reduce((count, { edges }) =>
            count + 1 + new Set(edges.filter(edge => edge.to >= 0).map(edge => edge.to)).size, 0),
        longInningGamePA: geometric.pa_vector.reduce((a, b) => a + b, 0),
    };
}
