import { runAnalysis } from '../../../backend/analysis';
import type { AnalysisRequest } from '../../../backend/analysis';

self.onmessage = (event: MessageEvent<AnalysisRequest>) => {
  void runAnalysis(event.data).then(response => self.postMessage(response));
};
