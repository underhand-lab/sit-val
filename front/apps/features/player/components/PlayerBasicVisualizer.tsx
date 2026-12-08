import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { Div, vars, H3 } from '@shared/bridges/UIBridge';
import React from 'react';
import { BatterStatsData } from '@sit-val/types/BatterStats';
import { calculateBasicStats } from '../../../common/api/baseball';
import type { BasicStats } from '@sit-val/types/BasicStats';

interface PlayerBasicVisualizerProps {
  batterStats: BatterStatsData;
  leagueBasic?: BasicStats;
}

const PlayerBasicVisualizer: React.FC<PlayerBasicVisualizerProps> = ({ batterStats, leagueBasic }) => {
  if (!batterStats) return null;
  const basic = calculateBasicStats(batterStats);

  const labels = ['타석', '타수', '안타', '출루', '루타수', '타율', '출루율', '장타율', 'OPS'];
  const values = [basic.pa, basic.ab, basic.h, basic.ob, basic.tb, basic.avg.toFixed(3), basic.obp.toFixed(3), basic.slg.toFixed(3), basic.ops.toFixed(3)];
  const colors = [vars.text, vars.text, vars.text, vars.text, vars.text,
    leagueBasic ? (basic.avg > leagueBasic.avg ? '#e74c3c' : basic.avg < leagueBasic.avg ? '#3498db' : vars.primary) : vars.text,
    leagueBasic ? (basic.obp > leagueBasic.obp ? '#e74c3c' : basic.obp < leagueBasic.obp ? '#3498db' : vars.primary) : vars.text,
    leagueBasic ? (basic.slg > leagueBasic.slg ? '#e74c3c' : basic.slg < leagueBasic.slg ? '#3498db' : vars.primary) : vars.text,
    leagueBasic ? (basic.ops > leagueBasic.ops ? '#e74c3c' : basic.ops < leagueBasic.ops ? '#3498db' : vars.primary) : vars.text];

  return (
    <Div className="result-basic" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0, overflowX: 'hidden' }}>
      <Div style={{ padding: '15px' }}>
        <H3 style={{ margin: '0 0 15px 0', fontSize: '1em', textAlign: 'left' }}>기본 타격 지표</H3>
        <TableScrollFade style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
          <table style={{ width: 'max-content', minWidth: '100%', margin: 0, tableLayout: 'auto' }}>
            <thead><tr>{labels.map(label => <th key={label} style={{ backgroundColor: 'var(--panel-box)', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr></thead>
            <tbody><tr>{values.map((value, index) => <td key={index} style={{ color: colors[index], fontWeight: 'bold', whiteSpace: 'nowrap' }}>{value}</td>)}</tr></tbody>
          </table>
        </TableScrollFade>
      </Div>
    </Div>
  );
};

export default PlayerBasicVisualizer;
