import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusMessage } from '../../common/components/StatusMessage';
import { matchesWords } from '../../common/utils/hangulMatch';
import { db } from '../../services/db';
import type { YearlyLeagueRef, YearlyTeamRef } from '../../services/db/hierarchyRepository';
import { userTeamLabel } from '../hierarchy/trail';
import { useLoad } from '../hierarchy/useLoad';
import { SearchPopup } from '../search/SearchPopup';
import { SearchRowContent } from '../search/SearchRowContent';

export interface PlayerConnection {
  /** 리그가 없는 팀이면 비어 있다. */
  league?: YearlyLeagueRef;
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

const itemOf = ({ league, team }: PlayerConnection) => (team ?? league)!;
const nameOf = (option: PlayerConnection) => itemOf(option).name;

export function ConnectPicker({ kind, yearlyLeagueId, left, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const openerRef = useRef(document.activeElement);
  const { data: options, error, isLoading } = useLoad(kind, loadOptions);
  const label = kind === 'league' ? '리그' : '팀';
  const name = query.trim();
  const candidates = (options ?? [])
    .filter(({ league, team }) => !team || !yearlyLeagueId || league?.id === yearlyLeagueId)
    .sort((a, b) => itemOf(b).year - itemOf(a).year || nameOf(a).localeCompare(nameOf(b)));
  const found = candidates.filter((option) => matchesWords([itemOf(option).year, option.league?.name, nameOf(option)].filter(Boolean).join(' '), query));
  const canAddTeam = kind === 'team' && Boolean(yearlyLeagueId && name && options)
    && !candidates.some((option) => nameOf(option) === name);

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
    const team = await db.saveYearlyTeam({ name, yearlyLeagueId, year: new Date().getFullYear(), playerIds: [] });
    return { league: team.league, team };
  };

  return (
    <SearchPopup label={`연결할 ${label} 검색`} value={query} onChange={setQuery} opener={openerRef.current} left={left} onClose={onClose}>
      <div className="analysis-search-results">
        {error ? <StatusMessage title={`${label} 목록을 불러오지 못했습니다.`} description={error} tone="error" />
          : isLoading ? <StatusMessage title="목록을 불러오는 중..." />
          : found.length === 0 ? <StatusMessage title={name ? '검색 결과가 없습니다.' : `등록된 ${label}이 없습니다.`.replace('리그이', '리그가')} />
          : found.map((option) => (
            <button key={itemOf(option).id} type="button" disabled={isBusy} onClick={() => connect(() => option)}
              className="analysis-search-row analysis-search-result">
              <SearchRowContent year={itemOf(option).year} league={option.team && option.league?.name} name={nameOf(option)}
                parent={option.team && userTeamLabel(option.team)} />
            </button>
          ))}
      </div>
      <div className="analysis-search-row analysis-search-create">
        {kind === 'league' ? <Link to="/league" target="_blank">새 리그</Link>
          : <button type="button" disabled={!canAddTeam || isBusy} onClick={() => connect(addTeam)}>
            {canAddTeam ? `'${name}' 팀 추가` : yearlyLeagueId ? '새 팀은 이름을 입력해 추가' : '새 팀은 리그를 먼저 선택'}
          </button>}
      </div>
    </SearchPopup>
  );
}
