import { RunnerAbilityInput } from '../../visualizer/components/RunnerAbilityInput';
import { type ReactNode } from 'react';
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
  onSave: () => void;
  canSave: boolean;
  infoContent?: ReactNode;
  infoLabel?: string;
}

export function PlayerAbilityEditor({
  stats, onChange, runnerStats, onRunnerChange, common, onSave, canSave, infoContent, infoLabel,
}: PlayerAbilityEditorProps) {
  return (
    <AbilityEditorTabs label="선수 편집" onSave={onSave} canSave={canSave} infoContent={infoContent} infoLabel={infoLabel}
      batterContent={<BatterInput initialStats={stats} onDataChange={onChange} />}
      runnerContent={
        <RunnerAbilityInput runnerStats={runnerStats} onRunnerChange={onRunnerChange} common={common} />
      } />
  );
}
