import { calculateLineupRE } from '../../../@packages/sit-val-core/analysis/calculate-lineup-re';
import { CpuMatrixCalculator } from '../../../@packages/sit-val-core/lib/markov/cpu-matrix-calculator';
import { ParallelGpuMatrixCalculator } from '../../../@packages/sit-val-core/lib/markov/parallel-gpu-matrix-calculator';
import { calculateBatterAbility } from '../../../@packages/sit-val-core/lib/batter-ability';

const batter = calculateBatterAbility({'1B':65,'2B':23,'3B':0,hr:56,bb:111,so:89,go:117,fo:135,sf:6,sh:0,hbp:0});
const lineup = Array.from({length:9}, () => batter);
const runner = {passedball:.03,s_r1_r2_safe:.1,s_r1_r2_out:.03,s_r2_r3_safe:.004,s_r2_r3_out:.001,'1B_r2_home_safe':.4,'1B_r2_home_out':.05,'1B_r2_r3_safe':.55,'1B_r1_r3_safe':.3,'1B_r1_r3_out':.05,'1B_r1_r2_safe':.65,'2B_r1_home_safe':.7,'2B_r1_home_out':.05,'2B_r1_r3_safe':.25,fo_r3_home_safe:.85,fo_r3_home_out:.05,fo_r3_r3_safe:.1,go_r1_r2_out:.3,go_b_r1_out:.3};
const cpu = new CpuMatrixCalculator();
const flatten = (result: Awaited<ReturnType<typeof calculateLineupRE>>) =>
    [...result.R.flat(), ...result.variance.flat(), ...result.pa_vector, ...result.leadoff_vector, result.total_re];

async function run() {
    const start = performance.now();
    const gpu = await ParallelGpuMatrixCalculator.create();
    const setupMs = performance.now() - start;
    try {
        const times = { cpu: [] as number[], gpu: [] as number[] };
        let maxError = 0;
        let fields = 0;
        for (let i = 0; i < 8; i++) {
            const outputs = new Map<string, number[]>();
            const order = i % 2 ? [['gpu', gpu], ['cpu', cpu]] as const : [['cpu', cpu], ['gpu', gpu]] as const;
            for (const [name, calculator] of order) {
                const start = performance.now();
                const result = await calculateLineupRE(lineup, runner, calculator);
                if (i >= 3) times[name].push(performance.now() - start);
                outputs.set(name, flatten(result));
            }
            const expected = outputs.get('cpu')!;
            const actual = outputs.get('gpu')!;
            fields = expected.length;
            if (actual.length !== fields) throw new Error('Result size differs');
            for (let j = 0; j < fields; j++) {
                const error = Math.abs(expected[j] - actual[j]);
                if (!Number.isFinite(error) || error > 1e-4) throw new Error('Result error exceeds tolerance');
                maxError = Math.max(maxError, error);
            }
        }
        const median = (samples: number[]) => [...samples].sort((a,b) => a-b)[2];
        postMessage({setupMs, fields, maxError, cpuMs: median(times.cpu), gpuMs: median(times.gpu), times});
    } finally { gpu.destroy(); }
}

void run().catch(error => postMessage({error: String(error)}));
