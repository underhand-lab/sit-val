import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { InputNumber } from '@shared/bridges/UIBridge';
import type { RunnerStats } from '@sit-val/types/RunnerStats';

const groups: { label: string; rows: { label: string; inputs: [keyof RunnerStats, string][] }[] }[] = [
  { label: '도루', rows: [
    { label: '1루 → 2루', inputs: [['s_r1_r2_safe', '성공'], ['s_r1_r2_out', '실패']] },
    { label: '2루 → 3루', inputs: [['s_r2_r3_safe', '성공'], ['s_r2_r3_out', '실패']] },
  ] },
  { label: '단타 진루', rows: [
    { label: '2루 주자', inputs: [['1B_r2_home_safe', '득점'], ['1B_r2_home_out', '홈 아웃'], ['1B_r2_r3_safe', '3루 진루']] },
    { label: '1루 주자', inputs: [['1B_r1_r3_safe', '3루 진루'], ['1B_r1_r3_out', '3루 아웃'], ['1B_r1_r2_safe', '2루 진루']] },
  ] },
  { label: '2루타 진루', rows: [{ label: '1루 주자', inputs: [['2B_r1_home_safe', '득점'], ['2B_r1_home_out', '홈 아웃'], ['2B_r1_r3_safe', '3루 진루']] }] },
  { label: '뜬공 진루', rows: [{ label: '3루 주자 태그업', inputs: [['fo_r3_home_safe', '득점'], ['fo_r3_home_out', '홈 아웃'], ['fo_r3_r3_safe', '3루 잔류']] }] },
  { label: '병살 가능 상황 땅볼 타구', rows: [{ label: '결과', inputs: [['go_r1_r2_out', '주자만 아웃'], ['go_b_r1_out', '타자만 아웃']] }] },
];


interface RunnerAbilityInputProps {
  runnerStats: Partial<RunnerStats>;
  onRunnerChange: (stats: Partial<RunnerStats>) => void;
  common?: RunnerStats;
  includePassedball?: boolean;
}

export function RunnerAbilityInput({ runnerStats, onRunnerChange, common, includePassedball = false }: RunnerAbilityInputProps) {
  const visibleGroups = includePassedball
    ? [{ label: '폭투', rows: [{ label: '폭투', inputs: [['passedball', '발생률']] as [keyof RunnerStats, string][] }] }, ...groups]
    : groups;
  return (
        <div style={{ display: 'grid', gap: '12px', paddingTop: '8px', justifyItems: 'start', width: '100%', minWidth: 0 }}>
          {visibleGroups.map(({ label, rows }) => (
            <section key={label} style={{ width: '100%', minWidth: 0, display: 'grid', justifyItems: 'start' }}>
              <strong>{label}</strong>
              <TableScrollFade style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
                <table style={{ width: 'max-content', minWidth: '100%', margin: '4px 0 0', tableLayout: 'fixed', textAlign: 'left' }}>
                  <thead><tr>
                    <th style={{ minWidth: '120px', padding: '4px 8px', textAlign: 'center' }}>상황</th>
                    {Array.from({ length: Math.max(...rows.map(row => row.inputs.length)) }, (_, index) => (
                      <th key={index} style={{ width: '112px', padding: '4px 3px', textAlign: 'center' }}>
                        {rows.find(row => row.inputs[index])?.inputs[index][1] ?? ''}
                      </th>
                    ))}
                  </tr></thead>
                  <tbody>{rows.map(row => (
                    <tr key={row.label}>
                      <th scope="row" style={{ padding: '4px 8px', textAlign: 'center' }}>{row.label}</th>
                      {Array.from({ length: Math.max(...rows.map(item => item.inputs.length)) }, (_, index) => {
                        const input = row.inputs[index];
                        if (!input) return <td key={index} style={{ width: '112px', padding: '4px 3px' }} />;
                        const [key, description] = input;
                        return <td key={key} style={{ position: 'relative', width: '112px', height: '2.125rem', padding: 0 }}>
                          <InputNumber min="0" max="1" step="any"
                            style={{
                              position: 'absolute', inset: 0, width: '100%', height: '100%',
                              boxSizing: 'border-box', borderRadius: 0, outlineOffset: '-2px',
                            }}
                            aria-label={`${row.label} ${description}`} value={runnerStats[key] ?? ''}
                            placeholder={common ? String(common[key]) : undefined}
                            onChange={event => {
                              const next = { ...runnerStats };
                              if (event.target.value === '' && common) delete next[key];
                              else if (event.target.value === '') next[key] = 0;
                              else next[key] = event.target.valueAsNumber;
                              onRunnerChange(next);
                            }} />
                        </td>;
                      })}
                    </tr>
                  ))}</tbody>
                </table>
              </TableScrollFade>
            </section>
          ))}
        </div>
  );
}
