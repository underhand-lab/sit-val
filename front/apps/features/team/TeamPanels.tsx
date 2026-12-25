import { SearchableSelect } from '@shared/bridges/UIBridge';
import { StatusMessage } from '../../common/components/StatusMessage';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { PlayerTable } from '../hierarchy/PlayerTable';
import LineupVisualizer from '../lineup/components/LineupVisualizer';
import { useTeamLineupParam } from './useTeamLineupParam';

export interface TeamPanelContext {
  id: string;
  players: NamedYearlyPlayer[];
  /** 고를 수 있는 라인업. 첫 번째가 처음 보여줄 라인업이다. */
  lineupOptions: { value: string; label: string }[];
}

export function TeamLineupInfo({ team, data }: { team: TeamPanelContext; data: any }) {
  const { lineupId, selectLineup } = useTeamLineupParam();
  const value = team.lineupOptions.some((option) => option.value === lineupId) ? lineupId! : team.lineupOptions[0].value;
  return (<>
    <SearchableSelect value={value} onChange={selectLineup}
      sections={[{ label: '라인업 목록', options: team.lineupOptions }]} searchOptions={team.lineupOptions} searchResultsLabel="검색 결과"
      placeholder="라인업 이름 검색..." allowCustomValue={false} />
    <LineupVisualizer data={data} />
  </>);
}

export function TeamPlayers({ team }: { team: TeamPanelContext }) {
  return team.players.length ? <PlayerTable players={team.players} teamId={team.id} /> : <StatusMessage title="등록된 선수가 없습니다." />;
}
