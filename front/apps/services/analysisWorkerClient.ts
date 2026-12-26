import type { AnalysisInput, AnalysisRequest, AnalysisResponse } from '@sit-val-core/analysis';

type Pending = Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>;

let nextId = 0;

function createWorkerLane() {
  let worker: Worker | null = null;
  const pending: Pending = new Map();

  const getWorker = () => {
    if (worker) return worker;
    worker = new Worker(new URL('../workers/analysis.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<AnalysisResponse>) => {
      const request = pending.get(data.id);
      if (!request) return;
      pending.delete(data.id);
      if ('error' in data) request.reject(new Error(data.error));
      else request.resolve(data.result);
    };
    worker.onerror = () => {
      pending.forEach(({ reject }) => reject(new Error('분석 Worker를 실행할 수 없습니다.')));
      pending.clear();
    };
    return worker;
  };

  return <T>(request: AnalysisInput): Promise<T> => {
    const id = ++nextId;
    return new Promise<T>((resolve, reject) => {
      pending.set(id, { resolve: (value) => resolve(value as T), reject });
      getWorker().postMessage({ ...request, id } satisfies AnalysisRequest);
    });
  };
}

const requestQuick = createWorkerLane();
/** 타순 탐색은 몇 초가 걸리므로 다른 분석이 기다리지 않게 따로 실행한다. */
const requestSearch = createWorkerLane();

export function requestAnalysis<T>(request: AnalysisInput): Promise<T> {
  return request.type === 'optimize-lineup' ? requestSearch<T>(request) : requestQuick<T>(request);
}
