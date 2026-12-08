import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { useState, type ReactNode } from 'react';
import BatterInput from '@sit-val/components/BatterInput';
import type { BatterStatsData } from '@sit-val/types/BatterStats';
import { Button, Div, InputNumber } from '@shared/bridges/UIBridge';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
const groups: { label: string; rows: { label: string; inputs: [keyof IndividualRunnerStats, string][] }[] }[] = [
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


interface PlayerAbilityEditorProps {
  stats: BatterStatsData;
  onChange: (stats: BatterStatsData) => void;
  runnerStats: IndividualRunnerStats;
  onRunnerChange: (stats: IndividualRunnerStats) => void;
  common: RunnerStats;
  onSave: () => void;
  canSave: boolean;
  infoContent?: ReactNode;
}

export function PlayerAbilityEditor({
  stats, onChange, runnerStats, onRunnerChange, common, onSave, canSave, infoContent,
}: PlayerAbilityEditorProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'batter' | 'runner'>('info');

  return (
    <Div style={{ display: 'grid', gap: '12px', textAlign: 'left', width: '100%', minWidth: 0, overflowX: 'hidden' }}>
      <Div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
        <Div role="tablist" aria-label="선수 편집" style={{ display: 'flex', gap: '4px', minWidth: 0, overflowX: 'auto' }}>
          <button type="button" role="tab" aria-selected={activeTab === 'info'} aria-controls="player-info-panel"
            onClick={() => setActiveTab('info')} style={tabStyle(activeTab === 'info')}>
            <PlayerInfoIcon /> 기본 정보
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'batter'} aria-controls="batter-ability-panel"
            onClick={() => setActiveTab('batter')} style={tabStyle(activeTab === 'batter')}>
            <BatterIcon /> 타격 능력
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'runner'} aria-controls="runner-ability-panel"
            onClick={() => setActiveTab('runner')} style={tabStyle(activeTab === 'runner')}>
            <RunnerIcon /> 주루 능력
          </button>
        </Div>
        <Button onClick={onSave} disabled={!canSave}>저장</Button>
      </Div>
      {activeTab === 'info' ? <section id="player-info-panel" role="tabpanel" aria-label="기본 정보" style={{ width: '100%', minWidth: 0 }}>{infoContent}</section> : activeTab === 'batter' ? <section id="batter-ability-panel" role="tabpanel" aria-label="타격 능력" style={{ width: '100%', minWidth: 0, overflowX: 'hidden' }}>
        <BatterInput initialStats={stats} onDataChange={onChange} />
      </section> : <section id="runner-ability-panel" role="tabpanel" aria-label="주루 능력" style={{ width: '100%', minWidth: 0, overflowX: 'hidden' }}>
        <div style={{ display: 'grid', gap: '12px', paddingTop: '8px', justifyItems: 'start', width: '100%', minWidth: 0 }}>
          {groups.map(({ label, rows }) => (
            <section key={label} style={{ width: '100%', minWidth: 0, display: 'grid', justifyItems: 'start' }}>
              <strong>{label}</strong>
              <TableScrollFade style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
                <table style={{ width: 'max-content', minWidth: '100%', margin: '4px 0 0', borderCollapse: 'collapse', tableLayout: 'fixed', textAlign: 'left' }}>
                  <thead><tr>
                    <th style={{ minWidth: '120px', padding: '4px 8px', backgroundColor: 'var(--panel-box)', textAlign: 'center' }}>상황</th>
                    {Array.from({ length: Math.max(...rows.map(row => row.inputs.length)) }, (_, index) => (
                      <th key={index} style={{ width: '112px', padding: '4px 3px', backgroundColor: 'var(--panel-box)', textAlign: 'center' }}>
                        {rows.find(row => row.inputs[index])?.inputs[index][1] ?? ''}
                      </th>
                    ))}
                  </tr></thead>
                  <tbody>{rows.map(row => (
                    <tr key={row.label}>
                      <th scope="row" style={{ padding: '4px 8px', backgroundColor: 'var(--panel-box)', textAlign: 'center' }}>{row.label}</th>
                      {Array.from({ length: Math.max(...rows.map(item => item.inputs.length)) }, (_, index) => {
                        const input = row.inputs[index];
                        if (!input) return <td key={index} style={{ width: '112px', padding: '4px 3px' }} />;
                        const [key, description] = input;
                        return <td key={key} style={{ width: '112px', padding: '4px 3px' }}>
                          <InputNumber min="0" max="1" step="any" style={{ width: '100%', boxSizing: 'border-box' }}
                            aria-label={`${row.label} ${description}`} value={runnerStats[key] ?? ''}
                            placeholder={String(common[key])}
                            onChange={event => {
                              const next = { ...runnerStats };
                              if (event.target.value === '') delete next[key];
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
      </section>}
    </Div>
  );
}

function tabStyle(active: boolean): React.CSSProperties {
  return {
    flexShrink: 0, whiteSpace: 'nowrap',
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px',
    border: active ? '1px solid #6799fa' : '1px solid color-mix(in srgb, var(--panel-text) 14%, transparent)',
    borderRadius: '10px', background: active ? '#6799fa' : 'color-mix(in srgb, var(--panel-surface) 58%, transparent)',
    color: active ? '#fff' : 'var(--panel-text)', cursor: 'pointer', font: 'inherit',
    backdropFilter: active ? 'none' : 'blur(12px)', WebkitBackdropFilter: active ? 'none' : 'blur(12px)',
    boxShadow: active ? '0 4px 12px rgba(0,0,0,0.12)' : 'none',
  };
}

function PlayerInfoIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
    <circle cx="8" cy="10" r="2" />
    <path d="M4.8 16a3.2 3.2 0 0 1 6.4 0M14 10h4M14 14h4" />
  </svg>;
}

function BatterIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
    <path d="M4.9 18.2 9 14.1c1.1-1.1 1.7-2.7 2.8-3.9l6.4-7.1a2.6 2.6 0 0 1 3.7 3.7l-7.1 6.4c-1.2 1.1-2.8 1.7-3.9 2.8l-4.1 4.1.5.5a.9.9 0 0 1-1.3 1.3L3.1 19a.9.9 0 0 1 1.3-1.3Z" />
  </svg>;
}

function RunnerIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path fill="currentColor" stroke="none" d="M12 5.8a4.1 4.1 0 0 1 8.1-1h2v1.5h-7.3v2.3h-1.2L12 7.4Z" />
    <path d="M19.3 6.4v.7a2.5 2.5 0 0 1-3.6 2.2M13.7 10.2l-3.5 5m3.5-5 3.1 2.9 3.4-2.2M12.8 10l-4-.4-3.1 3m4.5 2.6 5.2 2.1-2.2 4.3m-3-6.4-3.6 4.2-4.2.3" />
  </svg>;
}
