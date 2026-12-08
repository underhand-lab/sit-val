import { Div } from '@shared/bridges/UIBridge';
import PlayerBasicVisualizer from './PlayerBasicVisualizer';
import PlayerPersonalVisualizer from './PlayerPersonalVisualizer';
import type { BatterStatsData } from '@sit-val/types/BatterStats';
import type { PlayerVizData } from '@front/apps/pages/hooks/usePlayerPageModel';
import type { BasicStats } from '@sit-val/types/BasicStats';

export default function PlayerBattingVisualizer({ data, batterStats, leagueBasic }: {
  data: PlayerVizData;
  batterStats: BatterStatsData;
  leagueBasic?: BasicStats;
}) {
  return <Div style={{ display: 'grid', gap: '8px', minWidth: 0, overflowX: 'hidden' }}>
    <PlayerBasicVisualizer batterStats={batterStats} leagueBasic={leagueBasic} />
    <PlayerPersonalVisualizer data={data} batterStats={batterStats} />
  </Div>;
}
