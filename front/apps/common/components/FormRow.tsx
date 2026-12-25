import type { ReactNode } from 'react';

/** 이름과 입력을 한 행에 놓는다. 이름을 누르면 입력이 선택된다. */
export function FormRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px', textAlign: 'left' }}>
      <span style={{ width: '112px', flexShrink: 0, whiteSpace: 'nowrap' }}>{label}</span>
      {children}
    </label>
  );
}
