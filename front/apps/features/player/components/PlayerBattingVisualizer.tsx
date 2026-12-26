import { Div } from '@shared/bridges/UIBridge';
import PlayerBasicVisualizer from './PlayerBasicVisualizer';
import PlayerPersonalVisualizer from './PlayerPersonalVisualizer';
import type { BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { PlayerVizData } from '../playerVizData';
import type { BasicStats } from '@sit-val/types/BasicStats';

export default function PlayerBattingVisualizer({ data, batterStats, leagueBasic, isTeamAverage = false }: {
  data: PlayerVizData;
  batterStats: BatterStatsData;
  leagueBasic?: BasicStats;
  /** 연동한 리그가 없어 팀 평균과 비교하면 참 */
  isTeamAverage?: boolean;
}) {
  return <Div style={{ display: 'grid', gap: '8px', minWidth: 0, overflowX: 'hidden' }}>
    <PlayerBasicVisualizer batterStats={batterStats} leagueBasic={leagueBasic} />
    <PlayerPersonalVisualizer data={data} batterStats={batterStats} />
    {isTeamAverage && <span style={{ fontSize: '13px', opacity: 0.7 }}>연동한 리그가 없어 팀원 성적의 평균을 리그 평균으로 썼습니다.</span>}
  </Div>;
}
