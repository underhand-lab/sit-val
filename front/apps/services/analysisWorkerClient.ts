import type { AnalysisInput, AnalysisRequest, AnalysisResponse } from '../../../backend/analysis';

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

function getWorker() {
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
}

export function requestAnalysis<T>(request: AnalysisInput): Promise<T> {
  const id = ++nextId;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: (value) => resolve(value as T), reject });
    getWorker().postMessage({ ...request, id });
  });
}
