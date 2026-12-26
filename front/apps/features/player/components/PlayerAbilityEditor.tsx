import { RunnerAbilityInput } from '../../visualizer/components/RunnerAbilityInput';
import { type ReactNode } from 'react';
import { StatusMessage } from '../../../common/components/StatusMessage';
import { AbilityEditorTabs } from '../../visualizer/components/AbilityEditorTabs';
import BatterInput from '@sit-val/components/BatterInput';
import type { BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';


interface PlayerAbilityEditorProps {
  stats: BatterStatsData;
  onChange: (stats: BatterStatsData) => void;
  runnerStats: IndividualRunnerStats;
  onRunnerChange: (stats: IndividualRunnerStats) => void;
  common: RunnerStats;
  /** 있으면 저장할 수 없다. */
  runnerError: string;
  onSave: () => void;
  canSave: boolean;
  infoContent?: ReactNode;
  infoLabel?: string;
}

export function PlayerAbilityEditor({
  stats, onChange, runnerStats, onRunnerChange, common, runnerError, onSave, canSave, infoContent, infoLabel,
}: PlayerAbilityEditorProps) {
  return (
    <AbilityEditorTabs label="선수 편집" onSave={onSave} canSave={canSave && !runnerError} infoContent={infoContent} infoLabel={infoLabel}
      batterContent={<BatterInput initialStats={stats} onDataChange={onChange} />}
      runnerContent={<>
        {runnerError && <StatusMessage title="고칠 때까지 저장할 수 없고 분석에도 쓰지 않습니다." description={runnerError} tone="error" />}
        <RunnerAbilityInput runnerStats={runnerStats} onRunnerChange={onRunnerChange} common={common} />
      </>} />
  );
}
