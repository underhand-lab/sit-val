import type { ReactNode } from 'react';
import { Div, InputNumber } from '@shared/bridges/UIBridge';
import { calculateQualifiedPa, toQualifyingRule, type QualifyingInput } from '../qualifying';

interface Props {
  leagueId: string;
  onLeagueIdChange: (value: string) => void;
  year: number;
  onYearChange: (value: number) => void;
  qualifying: QualifyingInput;
  onQualifyingChange: (value: QualifyingInput) => void;
}

export function LeagueInfoInput({ leagueId, onLeagueIdChange, year, onYearChange, qualifying, onQualifyingChange }: Props) {
  const qualifiedPa = calculateQualifiedPa(toQualifyingRule(qualifying));
  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <Field label="리그 명칭">
          <InputNumber type="text" value={leagueId} onChange={(event) => onLeagueIdChange(event.target.value)} />
        </Field>
        <Field label="연도">
          <InputNumber value={year} onChange={(event) => onYearChange(parseInt(event.target.value))} />
        </Field>
      </Div>
      <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <Field label="팀당 경기 수">
          <InputNumber min={1} step={1} placeholder="예: 144" value={qualifying.games}
            onChange={(event) => onQualifyingChange({ ...qualifying, games: event.target.value })} />
        </Field>
        <Field label="경기당 규정 타석">
          <InputNumber min={0} step="any" placeholder="예: 3.1" value={qualifying.paPerGame}
            onChange={(event) => onQualifyingChange({ ...qualifying, paPerGame: event.target.value })} />
        </Field>
      </Div>
      <Div role="status">{qualifiedPa ? `규정 타석 ${qualifiedPa}` : '경기 수와 경기당 규정 타석을 모두 입력하면 규정 타석을 계산합니다.'}</Div>
    </Div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
      <span style={{ minWidth: '112px', whiteSpace: 'nowrap' }}>{label}</span>
      {children}
    </label>
  );
}
