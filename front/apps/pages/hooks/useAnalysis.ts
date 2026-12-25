import { useEffect, useState } from 'react';
import type { AnalysisInput } from '../../../../backend/analysis';
import { requestAnalysis } from '../../services/analysisWorkerClient';

interface Settled<I, T> { input: I; result?: T; error?: string }

/** 입력이 바뀌어도 새 결과가 나올 때까지 마지막 결과와 그 입력을 그대로 돌려준다. 입력은 useMemo로 고정해야 한다. */
export function useAnalysis<T, I extends { request: AnalysisInput }>(input: I | null) {
  const [settled, setSettled] = useState<Settled<I, T> | null>(null);

  useEffect(() => {
    if (!input) return;
    let active = true;
    requestAnalysis<T>(input.request)
      .then((result) => { if (active) setSettled({ input, result }); })
      .catch((error: Error) => { if (active) setSettled({ input, error: error.message }); });
    return () => { active = false; };
  }, [input]);

  const isLoading = input !== null && settled?.input !== input;
  return { settled, isLoading, error: input && !isLoading ? settled?.error ?? '' : '' };
}
