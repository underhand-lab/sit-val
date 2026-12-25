import { StatusMessage } from '../../common/components/StatusMessage';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { PlayerTable } from '../hierarchy/PlayerTable';
import { SearchSelect } from '../search/SearchSelect';
import LineupVisualizer from '../lineup/components/LineupVisualizer';
import { useTeamLineupParam } from './useTeamLineupParam';

export interface TeamPanelContext {
  id: string;
  players: NamedYearlyPlayer[];
  qualifiedPa?: number;
  /** 고를 수 있는 라인업. 첫 번째가 처음 보여줄 라인업이다. */
  lineupOptions: { value: string; label: string }[];
}

export function TeamLineupInfo({ team, data }: { team: TeamPanelContext; data: any }) {
  const { lineupId, selectLineup } = useTeamLineupParam();
  const value = team.lineupOptions.some((option) => option.value === lineupId) ? lineupId! : team.lineupOptions[0].value;
  return (<>
    <SearchSelect label="라인업 검색" value={value} onChange={selectLineup}
      options={team.lineupOptions.map((option) => ({ value: option.value, name: option.label }))} />
    <LineupVisualizer data={data} />
  </>);
}

export function TeamPlayers({ team }: { team: TeamPanelContext }) {
  return team.players.length ? <PlayerTable players={team.players} teamId={team.id} qualifiedPa={team.qualifiedPa} /> : <StatusMessage title="등록된 선수가 없습니다." />;
}
