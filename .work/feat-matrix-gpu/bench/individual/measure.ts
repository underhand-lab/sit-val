import { common, lineup, overrides } from './fixtures';
import { check } from './check';
import type { AnalysisResponse } from '../../../../@packages/sit-val-core/analysis';

const workers = [
    new Worker(new URL('../../../../front/apps/workers/analysis.worker.ts', import.meta.url), { type: 'module', name: '공통 주루' }),
    new Worker(new URL('../../../../front/apps/workers/analysis.worker.ts', import.meta.url), { type: 'module', name: '개인 주루' }),
];
let id = 0;
let busy = false;

async function sample(individual: boolean) {
    const worker = workers[Number(individual)];
    const start = performance.now();
    await new Promise<void>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<AnalysisResponse>) => {
            if ('error' in data) reject(new Error(data.error));
            else resolve();
        };
        worker.onerror = event => reject(new Error(event.message));
        worker.postMessage({ id: id++, type: 'calculate-lineup-re', lineupAbilities: lineup, runnerAbility: common,
            individualRunnerStats: individual ? overrides : undefined });
    });
    return performance.now() - start;
}

async function run() {
    if (busy) return;
    busy = true;
    try {
        const checks = await check();
        const times = { common: [] as number[], individual: [] as number[] };
        for (let i = 0; i < 3; i++) {
            await sample(false);
            await sample(true);
        }
        for (let i = 0; i < 11; i++) {
            if (i % 2) times.individual.push(await sample(true));
            times.common.push(await sample(false));
            if (!(i % 2)) times.individual.push(await sample(true));
        }
        return { checks, times, webgpu: Boolean(navigator.gpu && await navigator.gpu.requestAdapter()) };
    } finally {
        busy = false;
    }
}

Object.assign(window, { run, sample });
const output = document.querySelector('#result')!;
run().then(result => { output.textContent = JSON.stringify(result); })
    .catch(error => { output.textContent = String(error); });
