import BatterInput from '@sit-val/components/BatterInput';
import type { BatterStatsData } from '@sit-val/types/BatterStats';
import { Button, Div, InputNumber } from '@shared/bridges/UIBridge';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
const fields: { label: string; inputs: [keyof IndividualRunnerStats, string][] }[] = [
  { label: '1루 → 2루 도루', inputs: [['s_r1_r2_safe', '성공'], ['s_r1_r2_out', '실패']] },
  { label: '2루 → 3루 도루', inputs: [['s_r2_r3_safe', '성공'], ['s_r2_r3_out', '실패']] },
  { label: '단타 · 2루 주자', inputs: [['1B_r2_home_safe', '득점'], ['1B_r2_home_out', '홈 아웃'], ['1B_r2_r3_safe', '3루 진루']] },
  { label: '단타 · 1루 주자', inputs: [['1B_r1_r3_safe', '3루 진루'], ['1B_r1_r3_out', '3루 아웃'], ['1B_r1_r2_safe', '2루 진루']] },
  { label: '2루타 · 1루 주자', inputs: [['2B_r1_home_safe', '득점'], ['2B_r1_home_out', '홈 아웃'], ['2B_r1_r3_safe', '3루 진루']] },
  { label: '뜬공 · 3루 주자', inputs: [['fo_r3_home_safe', '득점'], ['fo_r3_home_out', '홈 아웃'], ['fo_r3_r3_safe', '3루 잔류']] },
  { label: '땅볼 · 1루에 주자가 있을 때', inputs: [['go_r1_r2_out', '내가 1루 주자일 때 주자만 아웃'], ['go_b_r1_out', '내가 타자일 때 타자만 아웃']] },
];


interface PlayerAbilityEditorProps {
  stats: BatterStatsData;
  onChange: (stats: BatterStatsData) => void;
  runnerStats: IndividualRunnerStats;
  onRunnerChange: (stats: IndividualRunnerStats) => void;
  common: RunnerStats;
  onSave: () => void;
  canSave: boolean;
}

export function PlayerAbilityEditor({
  stats, onChange, runnerStats, onRunnerChange, common, onSave, canSave,
}: PlayerAbilityEditorProps) {
  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <strong>타격 능력</strong>
      <BatterInput initialStats={stats} onDataChange={onChange} />
      <strong>주루 능력</strong>
      <span>빈칸에는 공통값을 적용합니다. 선수 능력을 저장하면 이 시즌의 주루 기록에 반영됩니다.</span>
      {fields.map(({ label, inputs }) => (
        <fieldset key={label} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          <legend>{label}</legend>
          <Div className="input-form" style={{ alignItems: 'flex-end' }}>
            {inputs.map(([key, description]) => (
              <label key={key} className="input-group" style={{ textAlign: 'center' }}>
                {description}
                <InputNumber min="0" max="1" step="any" style={{ marginInline: 'auto' }}
                  value={runnerStats[key] ?? ''}
                  placeholder={String(common[key])}
                  onChange={event => {
                    const next = { ...runnerStats };
                    if (event.target.value === '') delete next[key];
                    else next[key] = event.target.valueAsNumber;
                    onRunnerChange(next);
                  }} />
              </label>
            ))}
          </Div>
        </fieldset>
      ))}
      <Div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button onClick={onSave} disabled={!canSave}>선수 능력 저장</Button>
      </Div>
    </Div>
  );
}
