import { Div } from '@shared/bridges/UIBridge';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { StatusMessage } from '../../common/components/StatusMessage';
import { RunnerAbilityInput } from '../../features/visualizer/components/RunnerAbilityInput';
import type { CommonRunner } from '../../services/commonRunnerStats';

export interface CommonRunnerEditing {
  base: CommonRunner;
  /** 기준값에서 바꾼 항목만 있다. */
  overrides: Partial<RunnerStats>;
  setOverrides: (overrides: Partial<RunnerStats>) => void;
  error: string;
}

export function LineupCommonRunner({ base, overrides, setOverrides, error }: CommonRunnerEditing) {
  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <span style={{ fontSize: '13px', opacity: 0.7 }}>
        {base.runnerSources.length > 0 && `기준값: ${base.runnerSources.join(', ')}. `}바꾼 값은 지금 분석에만 쓰고 라인업에 저장하지 않습니다.
        칸을 비우면 기준값으로 돌아갑니다. 개인 주루값이 있는 선수는 그 값을 먼저 씁니다.
      </span>
      {error && <StatusMessage title="바꾼 값을 분석에 적용하지 않았습니다." description={error} tone="error" />}
      <RunnerAbilityInput runnerStats={overrides} onRunnerChange={setOverrides} common={base.runnerStats} includePassedball />
    </Div>
  );
}
