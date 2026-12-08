import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { Div, vars, H3 } from '@shared/bridges/UIBridge';
import React from 'react';
import { LineupCalculationResult } from '../api/re-line-up';
import { BasicStats } from '../../../types/BasicStats';
import type { BatterStatsData } from '@sit-val/types/BatterStats';

interface LineupVisualizerProps {
  data: [LineupCalculationResult, BasicStats, BatterStatsData] | null;
}

const LineupVisualizer: React.FC<LineupVisualizerProps> = ({ data }) => {
  const [ret, basic, batting] = data ?? [];
  const bbRate = basic?.pa && batting ? batting.bb / basic.pa : 0;
  const strikeoutRate = basic?.pa && batting ? batting.so / basic.pa : 0;
  const iso = basic?.ab ? basic.slg - basic.avg : 0;
  const babipDenominator = basic && batting ? basic.ab - batting.so - batting.hr + batting.sf : 0;
  const babip = basic && batting && babipDenominator > 0 ? (basic.h - batting.hr) / babipDenominator : 0;

  const expectedRuns = ret?.total_re.toFixed(3) ?? '—';

  const basicMetrics = [
    ['타석', basic?.pa],
    ['타수', basic?.ab],
    ['안타', basic?.h],
    ['출루', basic?.ob],
    ['루타수', basic?.tb],
    ['타율', basic?.avg.toFixed(3)],
    ['출루율', basic?.obp.toFixed(3)],
    ['장타율', basic?.slg.toFixed(3)],
    ['OPS', basic?.ops.toFixed(3)],
  ] as const;
  const extendedMetrics = [
    ['BB%', data ? `${(bbRate * 100).toFixed(1)}%` : undefined],
    ['K%', data ? `${(strikeoutRate * 100).toFixed(1)}%` : undefined],
    ['ISO', data ? iso.toFixed(3) : undefined],
    ['BABIP', data ? babip.toFixed(3) : undefined],
  ] as const;

  return (
    <Div className="result-visualizer" style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0, overflowX: 'hidden' }}>
      <Div style={{ padding: '20px', textAlign: 'center' }}>
        <span style={{ fontSize: '0.9em', color: '#666' }}>9이닝당 팀 기대 득점</span>
        <Div style={{ fontSize: '2.4em', fontWeight: 'bold', color: '#e74c3c', marginTop: '5px' }}>
          {expectedRuns}
        </Div>
      </Div>

      {[
        { title: '기본 통계', metrics: basicMetrics },
        { title: '확장 타격 지표', metrics: extendedMetrics },
      ].map(({ title, metrics }) => (
        <Div key={title} style={{ padding: '15px' }}>
          <H3 style={{ margin: '0 0 15px 0', fontSize: '1em', textAlign: 'left' }}>{title}</H3>
          <TableScrollFade style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
            <table aria-label={title} style={{ width: 'max-content', minWidth: '100%', margin: 0, tableLayout: 'auto' }}>
              <thead>
                <tr>{metrics.map(([label]) => <th key={label} scope="col" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr>
              </thead>
              <tbody>
                <tr>{metrics.map(([label, value]) => (
                  <td key={label} style={{ color: label === 'OPS' ? vars.primary : vars.text, fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                    {value ?? '—'}
                  </td>
                ))}</tr>
              </tbody>
            </table>
          </TableScrollFade>
        </Div>
      ))}
    </Div>
  );
};

export default LineupVisualizer;
