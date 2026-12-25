import type { ReactNode } from 'react';
import { Button, Div, InputNumber, InputText } from '@shared/bridges/UIBridge';
import type { League } from '@packages/sit-val/types/Database';
import { SearchSelect } from '../../search/SearchSelect';
import { calculateQualifiedPa, toQualifyingRule, type QualifyingInput } from '../qualifying';

const NEW_LEAGUE = 'new';

interface Props {
  leagues: League[];
  leagueId: string;
  /** 저장할 때 새로 등록할 리그 이름. 없으면 빈 문자열이다. */
  newLeagueName: string;
  onLeagueChange: (choice: { id: string; newName: string }) => void;
  canRename: boolean;
  /** 바꿀 리그 이름. 바꾸는 중이 아니면 null이다. */
  rename: string | null;
  onRenameChange: (name: string | null) => void;
  year: number;
  onYearChange: (value: number) => void;
  qualifying: QualifyingInput;
  onQualifyingChange: (value: QualifyingInput) => void;
}

export function LeagueInfoInput({ leagues, leagueId, newLeagueName, onLeagueChange, canRename, rename, onRenameChange, year, onYearChange, qualifying, onQualifyingChange }: Props) {
  const qualifiedPa = calculateQualifiedPa(toQualifyingRule(qualifying));
  const options = [
    ...(newLeagueName ? [{ value: NEW_LEAGUE, name: newLeagueName, parent: '새로 등록' }] : []),
    ...leagues.map(({ id, name }) => ({ value: id, name })),
  ];
  return (
    <Div style={{ display: 'grid', gap: '12px' }}>
      <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <Field label="리그 명칭">
          {rename !== null ? <InputText aria-label="바꿀 리그 이름" autoFocus value={rename} onChange={(event) => onRenameChange(event.target.value)} />
            : <SearchSelect label="리그 검색 또는 새 이름 입력" value={newLeagueName ? NEW_LEAGUE : leagueId} options={options}
            onChange={(value) => { if (value !== NEW_LEAGUE) onLeagueChange({ id: value, newName: '' }); }}
            create={{ suffix: '새로 등록', onCreate: (newName) => onLeagueChange({ id: '', newName }) }} />}
          {canRename && !newLeagueName && (
            <Button style={{ flexShrink: 0, margin: 0 }} onClick={() => onRenameChange(rename === null ? leagues.find(({ id }) => id === leagueId)?.name ?? '' : null)}>
              {rename === null ? '이름 바꾸기' : '취소'}
            </Button>
          )}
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
