import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import React, { useState, useImperativeHandle, forwardRef, useEffect, ChangeEvent, useMemo } from 'react';
import { InputNumber } from '@shared/bridges/UIBridge';

import { BatterStatsData, BatterStats } from '../types/BatterStats';

export interface BatterInputHandle {
  setData: (newData: BatterStatsData) => void;
  getAbilityRaw: () => BatterStatsData;
  getAbility: () => {
    '1B': number;
    '2B': number;
    '3B': number;
    hr: number;
    bb: number;
    so: number;
    go: number;
    fo: number;
  };
}

interface BatterInputProps {
  onDataChange?: (stats: BatterStatsData) => void;
  id?: string;
  initialStats?: BatterStatsData;
}

const BatterInput = forwardRef<BatterInputHandle, BatterInputProps>(({ onDataChange, id, initialStats }, ref) => {
  const [stats, setStats] = useState<BatterStatsData>(initialStats ? { ...initialStats } : new BatterStats());

  // initialStats prop이 변경될 때마다 내부 stats 상태를 업데이트
  useEffect(() => {
    if (initialStats) {
      setStats(initialStats);
    }
  }, [initialStats]);

  // BatterStats 인스턴스를 통해 pa 자동 계산 활용
  const statsInstance = useMemo(() => new BatterStats(stats), [stats]);
  const inputGroups = [
    { label: '안타·출루', fields: [
      ['bb', '볼넷'], ['hbp', '사구'], ['1B', '1루타'], ['2B', '2루타'], ['3B', '3루타'], ['hr', '홈런'],
    ] },
    { label: '아웃·희생', fields: [
      ['so', '삼진 아웃'], ['go', '땅볼 아웃'], ['fo', '뜬공 아웃'], ['sf', '희생플라이'], ['sh', '희생번트'],
    ] },
  ] as const;


  useImperativeHandle(ref, (): BatterInputHandle => ({
    setData: (newData) => setStats(newData),
    getAbilityRaw: () => statsInstance,
    getAbility: () => {
      const validPa = Math.max(1, statsInstance.pa);
      return {
        '1B': (statsInstance['1B'] || 0) / validPa,
        '2B': (statsInstance['2B'] || 0) / validPa,
        '3B': (statsInstance['3B'] || 0) / validPa,
        hr: (statsInstance.hr || 0) / validPa,
        bb: (statsInstance.bb || 0) / validPa,
        so: (statsInstance.so || 0) / validPa,
        go: (statsInstance.go || 0) / validPa,
        fo: (statsInstance.fo || 0) / validPa,
      };
    }
  }));

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const val = Math.max(0, parseFloat(value) || 0);
    
    const nextStats = { ...stats, [name]: val } as BatterStatsData;
    // pa는 입력 값이 아니므로 명시적으로 제거하여 오동작 방지
    delete nextStats.pa;

    setStats(nextStats);
    if (onDataChange) onDataChange(nextStats);
  };

  return (
    <div
      id={id}
      className="batter-input-container"
      style={{ width: '100%', minWidth: 0, overflowX: 'hidden' }}
    >
      <div style={{ display: 'grid', gap: '12px', minWidth: 0 }}>
        {inputGroups.map(group => (
          <section key={group.label} style={{ textAlign: 'left', minWidth: 0 }}>
            <strong>{group.label}</strong>
            <TableScrollFade style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>
              <table style={{ width: 'max-content', minWidth: '100%', margin: '4px 0', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>{group.fields.map(([name, label]) => <th key={name} style={{ width: '64px', minWidth: '64px', padding: '4px', backgroundColor: 'var(--panel-box)', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</th>)}</tr>
                </thead>
                <tbody><tr>{group.fields.map(([name]) => (
                  <td key={name} style={{ width: '64px', minWidth: '64px', padding: '4px' }}>
                    <InputNumber name={name} value={stats[name] || 0} onChange={handleChange} min="0"
                      aria-label={group.fields.find(([field]) => field === name)?.[1]} style={{ width: '100%', boxSizing: 'border-box' }} />
                  </td>
                ))}</tr></tbody>
              </table>
            </TableScrollFade>
          </section>
        ))}
      </div>
    </div>
  );
});

BatterInput.displayName = 'BatterInput';
export default BatterInput;
