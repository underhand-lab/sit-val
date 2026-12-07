import { runAnalysis } from '../../../backend/analysis';
import type { AnalysisRequest } from '../../../backend/analysis';

self.onmessage = (event: MessageEvent<AnalysisRequest>) => {
  self.postMessage(runAnalysis(event.data));
};
