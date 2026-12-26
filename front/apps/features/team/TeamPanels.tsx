import { StatusMessage } from '../../common/components/StatusMessage';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { PlayerTable } from '../hierarchy/PlayerTable';
import type { YearlyLineup } from '@packages/sit-val/types/Database';
import type { SheetPlayer, TeamSheetSaved } from '../../services/db/playerSheetRepository';
import { SearchSelect } from '../search/SearchSelect';
import LineupVisualizer from '../lineup/components/LineupVisualizer';
import { useTeamLineupParam } from './useTeamLineupParam';

export interface TeamPanelContext {
  /** 저장하기 전이면 없다. */
  id?: string;
  players: NamedYearlyPlayer[];
  qualifiedPa?: number;
  /** 분석하려면 더 채워야 하는 타순 수 */
  emptySlotCount?: number;
  /** 고를 수 있는 라인업. 첫 번째가 처음 보여줄 라인업이다. */
  lineupOptions: { value: string; label: string }[];
  /** 보고 있는 라인업이 저장된 것이면 있다. */
  savedLineup?: YearlyLineup;
  /** 있으면 로그인하지 않아도 파일의 선수를 화면에 넣어 볼 수 있다. */
  onSheetDraft?: (players: SheetPlayer[], year: number) => void;
  onSheetSaved: (saved: TeamSheetSaved) => void;
}

export function TeamLineupInfo({ team, data }: { team: TeamPanelContext; data: any }) {
  const { lineupId, selectLineup } = useTeamLineupParam();
  const value = team.lineupOptions.some((option) => option.value === lineupId) ? lineupId! : team.lineupOptions[0].value;
  return (<>
    <SearchSelect label="라인업 검색" value={value} onChange={selectLineup}
      options={team.lineupOptions.map((option) => ({ value: option.value, name: option.label }))} />
    {team.emptySlotCount ? <StatusMessage title={`타순에 선수 ${team.emptySlotCount}명을 더 채우면 분석 결과가 나옵니다.`} />
      : <LineupVisualizer data={data} />}
  </>);
}

export function TeamPlayers({ team }: { team: TeamPanelContext }) {
  return team.players.length ? <PlayerTable players={team.players} teamId={team.id} qualifiedPa={team.qualifiedPa} /> : <StatusMessage title="등록된 선수가 없습니다." />;
}
