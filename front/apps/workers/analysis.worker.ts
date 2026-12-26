import { runAnalysis } from '@sit-val-core/analysis';
import type { AnalysisRequest } from '@sit-val-core/analysis';

self.onmessage = (event: MessageEvent<AnalysisRequest>) => {
  void runAnalysis(event.data).then(response => self.postMessage(response));
};
