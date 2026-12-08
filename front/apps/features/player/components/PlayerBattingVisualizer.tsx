import { Div } from '@shared/bridges/UIBridge';
import PlayerBasicVisualizer from './PlayerBasicVisualizer';
import PlayerPersonalVisualizer from './PlayerPersonalVisualizer';
import type { BatterStatsData } from '@sit-val/types/BatterStats';
import type { PlayerVizData } from '@front/apps/pages/hooks/usePlayerPageModel';

export default function PlayerBattingVisualizer({ data, batterStats }: {
  data: PlayerVizData;
  batterStats: BatterStatsData;
}) {
  return <Div style={{ display: 'grid', gap: '8px', minWidth: 0, overflowX: 'hidden' }}>
    <PlayerBasicVisualizer batterStats={batterStats} />
    <PlayerPersonalVisualizer data={data} batterStats={batterStats} />
  </Div>;
}
