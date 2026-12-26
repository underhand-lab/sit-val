import React from 'react';
import BatterInput from '@sit-val/components/BatterInput';
import type { BatterStatsData } from '@sit-val-core/types/BatterStats';
import { Button, Div } from '@shared/bridges/UIBridge';

interface BatterAbilityEditorProps {
  stats: BatterStatsData;
  onChange: (stats: BatterStatsData) => void;
  onSave: () => void;
  canSave: boolean;
}

export function BatterAbilityEditor({ stats, onChange, onSave, canSave }: BatterAbilityEditorProps) {
  return (
    <Div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <BatterInput initialStats={stats} onDataChange={onChange} />
      <Div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button onClick={onSave} disabled={!canSave}>저장</Button>
      </Div>
    </Div>
  );
}
