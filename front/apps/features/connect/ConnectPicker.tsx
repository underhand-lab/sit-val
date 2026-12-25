import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusMessage } from '../../common/components/StatusMessage';
import { matchesWords } from '../../common/utils/hangulMatch';
import { db } from '../../services/db';
import type { YearlyLeagueRef, YearlyTeamRef } from '../../services/db/hierarchyRepository';
import { teamParentLabel } from '../hierarchy/trail';
import { useLoad } from '../hierarchy/useLoad';
import './connectPicker.css';

export interface PlayerConnection {
  league: YearlyLeagueRef;
  team?: YearlyTeamRef;
}

/** 팀 추가처럼 저장이 따르는 선택은 확인을 받은 뒤에 실행하도록 함수로 넘긴다. */
export type ResolveConnection = () => PlayerConnection | Promise<PlayerConnection>;

interface Props {
  kind: 'league' | 'team';
  /** 정해져 있으면 이 리그의 팀만 고른다. */
  yearlyLeagueId?: string;
  left: number;
  onSelect: (resolve: ResolveConnection) => Promise<void>;
  onClose: () => void;
}

const loadOptions = async (kind: string): Promise<PlayerConnection[]> => kind === 'league'
  ? (await db.getAllYearlyLeagueRefs()).map((league) => ({ league }))
  : (await db.getAllYearlyTeamRefs()).map((team) => ({ league: team.league, team }));

const nameOf = ({ league, team }: PlayerConnection) => (team ?? league).name;

export function ConnectPicker({ kind, yearlyLeagueId, left, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef(document.activeElement);
  const { data: options, error, isLoading } = useLoad(kind, loadOptions);
  const label = kind === 'league' ? '리그' : '팀';
  const name = query.trim();
  const candidates = (options ?? [])
    .filter(({ league, team }) => !team || !yearlyLeagueId || league.id === yearlyLeagueId)
    .sort((a, b) => b.league.year - a.league.year || nameOf(a).localeCompare(nameOf(b)));
  const found = candidates.filter((option) => matchesWords(`${option.league.year} ${option.league.name} ${nameOf(option)}`, query));
  const canAddTeam = kind === 'team' && Boolean(yearlyLeagueId && name && options)
    && !candidates.some((option) => nameOf(option) === name);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) onClose();
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      onClose();
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const connect = async (resolve: ResolveConnection) => {
    setIsBusy(true);
    try {
      await onSelect(resolve);
    } catch (failure) {
      alert(failure instanceof Error ? failure.message : '연결하지 못했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  const addTeam = async () => {
    const team = await db.saveYearlyTeam({ name, yearlyLeagueId: yearlyLeagueId!, playerIds: [] });
    return { league: team.league, team };
  };

  return (
    <div ref={rootRef} role="dialog" aria-label={`${label} 연결`} className="connect-picker" style={{ '--connect-left': `${left}px` } as React.CSSProperties}>
      <div className="analysis-search-input">
        <input type="search" autoFocus value={query} placeholder={`연결할 ${label} 검색`} aria-label={`연결할 ${label} 검색`}
          onChange={(event) => setQuery(event.target.value)} />
        <button type="button" onClick={onClose} aria-label="닫기">✕</button>
      </div>
      <div className="analysis-search-results">
        {error ? <StatusMessage title={`${label} 목록을 불러오지 못했습니다.`} description={error} tone="error" />
          : isLoading ? <StatusMessage title="목록을 불러오는 중..." />
          : found.length === 0 ? <StatusMessage title={name ? '검색 결과가 없습니다.' : `등록된 ${label}이 없습니다.`.replace('리그이', '리그가')} />
          : found.map((option) => (
            <button key={(option.team ?? option.league).id} type="button" disabled={isBusy} onClick={() => connect(() => option)}
              className="analysis-search-row analysis-search-result">
              <span className="analysis-search-year">{option.league.year}</span>
              <span className="analysis-search-name">{nameOf(option)}</span>
              {option.team && <span className="analysis-search-parent">{teamParentLabel(option.team)}</span>}
            </button>
          ))}
      </div>
      <div className="analysis-search-row analysis-search-create">
        {kind === 'league' ? <Link to="/league" target="_blank">새 리그</Link>
          : <button type="button" disabled={!canAddTeam || isBusy} onClick={() => connect(addTeam)}>
            {canAddTeam ? `'${name}' 팀 추가` : yearlyLeagueId ? '새 팀은 이름을 입력해 추가' : '새 팀은 리그를 먼저 선택'}
          </button>}
      </div>
    </div>
  );
}
