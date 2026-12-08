import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { Div, vars, H3 } from '@shared/bridges/UIBridge';
import React, { useMemo } from 'react';
import { RECalculationResult } from '../../league/api/re-league';
import { calculateCustomWOBA, calculateCustomWRAAPlus, type WOBAWeights } from '@sit-val/lib/sabermetrics/calc';
import { BatterStatsData, BatterStats } from '@sit-val/types/BatterStats';

interface PlayerPersonalVisualizerProps {
  data: [RECalculationResult, WOBAWeights, number, number, number] | null;
  batterStats: BatterStatsData;
}

const PlayerPersonalVisualizer: React.FC<PlayerPersonalVisualizerProps> = ({ data, batterStats }) => {
  if (!batterStats) return null;
  
  const stats = useMemo(() => new BatterStats(batterStats), [batterStats]);

  if (!data || !data[0] || !data[1]) {
    return (
      <Div style={{ padding: '20px', textAlign: 'center' }}>
        <H3 style={{ fontSize: '1em', marginBottom: '10px', textAlign: 'left' }}>확장 타격 지표</H3>
        <p style={{ color: '#666', fontSize: '0.9em' }}>
          리그 데이터가 연결되지 않았습니다.<br/>
          [정보 설정]에서 리그를 연동하면 wRC+, wRAA 등을 계산할 수 있습니다.
        </p>
      </Div>
    );
  }
  const [ret, weights, lgWobaRaw, wOBAScale, runPerPa] = data;

  const personalWoba = calculateCustomWOBA(weights, stats);
  const personalWobaScaled = personalWoba * wOBAScale;
  const wraa = (personalWoba - lgWobaRaw) * stats.pa;
  const wraaCustom = calculateCustomWRAAPlus(stats, ret.runValue);

  const calculateWrcPlus = (currentWraa: number, currentRunPerPa: number) => {
    if (!stats.pa || !currentRunPerPa) return 0;
    return ((currentWraa / stats.pa) / currentRunPerPa + 1) * 100;
  };

  const wrcPlus = calculateWrcPlus(wraa, runPerPa);
  const customRunPerPa = Array.isArray((ret as any)['R_PA_Custom']) ? (ret as any)['R_PA_Custom'][0] : (ret as any)['R_PA_Custom'];
  const wrcPlusCustom = calculateWrcPlus(wraaCustom, customRunPerPa || 0);

  const labels = ['wOBA', 'wRC+', 'wRAA (표준)', 'wRAA (커스텀)', 'wRC+ (커스텀)', '타석당 가치'];
  const values = [personalWobaScaled.toFixed(3), Math.round(wrcPlus), (wraa > 0 ? '+' : '') + wraa.toFixed(2),
    (wraaCustom > 0 ? '+' : '') + wraaCustom.toFixed(2), Math.round(wrcPlusCustom), (wraaCustom / (stats.pa || 1)).toFixed(3)];
  const aboveAverage = (value: number, average: number) =>
    value > average ? '#e74c3c' : value < average ? '#3498db' : vars.primary;
  const colors = [aboveAverage(personalWoba, lgWobaRaw), aboveAverage(wrcPlus, 100),
    wraa >= 0 ? '#e74c3c' : '#3498db', wraaCustom >= 0 ? '#e74c3c' : '#3498db',
    aboveAverage(wrcPlusCustom, 100), aboveAverage(wraaCustom / (stats.pa || 1), 0)];

  return (
    <Div className="result-personal" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0, overflowX: 'hidden' }}>
      <Div style={{ padding: '15px' }}>
        <H3 style={{ margin: '0 0 15px 0', fontSize: '1em', textAlign: 'left' }}>확장 타격 지표</H3>
        <TableScrollFade style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
          <table style={{ width: 'max-content', minWidth: '100%', margin: 0, tableLayout: 'auto' }}>
            <thead><tr>{labels.map(label => <th key={label} style={{ backgroundColor: 'var(--panel-box)', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr></thead>
            <tbody><tr>{values.map((value, index) => <td key={index} style={{ color: colors[index], fontWeight: 'bold', whiteSpace: 'nowrap' }}>{value}</td>)}</tr></tbody>
          </table>
        </TableScrollFade>
        <p style={{ fontSize: '0.85em', color: vars.text, marginTop: '10px' }}>
          ※ 해당 선수의 성적을 바탕으로 리그 환경 대비 가치를 산출한 결과입니다.
        </p>
      </Div>
    </Div>
  );
};

export default PlayerPersonalVisualizer;
