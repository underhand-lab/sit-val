import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { Div, vars, H3 } from '@shared/bridges/UIBridge';
import React from 'react';
import { RECalculationResult } from '../api/re-league';
import { WOBAWeights } from '@sit-val/lib/sabermetrics/calc';
import { BasicStats } from '../../../types/BasicStats';

interface LeagueVisualizerProps {
  data: [RECalculationResult, WOBAWeights, number, number, number, BasicStats] | null;
}

const LeagueVisualizer: React.FC<LeagueVisualizerProps> = ({ data }) => {
  const [ret, , , wOBAScale, runPerPa, basic] = data ?? [];

  const customRunPerPa = ret?.R_PA_Custom;

  // League의 경우 R[0][0] * 9
  const R = ret?.R;
  const expectedRuns = R ? ((Array.isArray(R[0]) ? R[0][0] : R[0]) * 9).toFixed(3) : '—';

  const basicLabels = ['타석', '타수', '안타', '출루', '루타수', '타율', '출루율', '장타율', 'OPS'];
  const basicValues = basic ? [basic.pa, basic.ab, basic.h, basic.ob, basic.tb, basic.avg.toFixed(3), basic.obp.toFixed(3), basic.slg.toFixed(3), basic.ops.toFixed(3)] : [];
  const extendedLabels = ['wOBA Scale', 'R/PA', 'R/PA (Custom)'];
  const extendedValues = [wOBAScale?.toFixed(3), runPerPa?.toFixed(3), customRunPerPa !== undefined
    ? (Array.isArray(customRunPerPa) ? customRunPerPa[0] : customRunPerPa).toFixed(3)
    : data ? '0.000' : undefined];

  return (
    <Div className="result-visualizer" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0, overflowX: 'hidden' }}>
      <Div style={{ padding: '20px', textAlign: 'center' }}>
        <span style={{ fontSize: '0.9em', color: '#666' }}>9이닝당 리그 기대 득점</span>
        <Div style={{ fontSize: '2.4em', fontWeight: 'bold', color: '#e74c3c', marginTop: '5px' }}>
          {expectedRuns}
        </Div>
      </Div>

      <Div style={{ padding: '15px' }}>
        <H3 style={{ margin: '0 0 15px 0', fontSize: '1em', textAlign: 'left' }}>기본 통계</H3>
        <TableScrollFade style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
          <table style={{ width: 'max-content', minWidth: '100%', margin: 0, tableLayout: 'auto' }}>
            <thead><tr>{basicLabels.map(label => <th key={label} style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr></thead>
            <tbody><tr>{basicLabels.map((label, index) => <td key={label} style={{ color: index === 8 ? vars.primary : vars.text, fontWeight: 'bold', whiteSpace: 'nowrap' }}>{basicValues[index] ?? '—'}</td>)}</tr></tbody>
          </table>
        </TableScrollFade>
      </Div>

      <Div style={{ padding: '15px' }}>
        <H3 style={{ margin: '0 0 15px 0', fontSize: '1em', textAlign: 'left' }}>확장 타격 지표</H3>
        <TableScrollFade style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
          <table style={{ width: 'max-content', minWidth: '100%', margin: 0, tableLayout: 'auto' }}>
            <thead><tr>{extendedLabels.map(label => <th key={label} style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr></thead>
            <tbody><tr>{extendedLabels.map((label, index) => <td key={label} style={{ color: index === 0 ? vars.primary : vars.text, fontWeight: 'bold', whiteSpace: 'nowrap' }}>{extendedValues[index] ?? '—'}</td>)}</tr></tbody>
          </table>
        </TableScrollFade>
      </Div>
    </Div>
  );
};

export default LeagueVisualizer;
