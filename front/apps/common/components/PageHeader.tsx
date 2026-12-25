import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { analysisNavigationSlotId, analysisSearchSlotId } from './Navigation';
import { AnalysisStatus } from './AnalysisStatus';
import { Breadcrumb } from '../../features/hierarchy/Breadcrumb';
import type { Crumb } from '../../features/hierarchy/trail';

interface PageHeaderProps {
  title: string;
  trail?: Crumb[];
  subTitle: string;
  loading: boolean;
  error: string;
  onSearch: () => void;
}

const NO_TRAIL: Crumb[] = [];

function CopyId({ id }: { id: string }) {
  const [message, setMessage] = useState('');

  async function copyId() {
    try {
      await navigator.clipboard.writeText(id);
      setMessage('ID를 복사했습니다.');
    } catch {
      setMessage('ID를 복사하지 못했습니다.');
    }
  }

  return (
    <span style={{ display: 'inline-flex', flexShrink: 0 }}>
      <button
        type="button"
        aria-label="ID 복사"
        title={message || 'ID 복사'}
        onClick={copyId}
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, width: 28, height: 28, margin: 0, padding: 0,
          background: 'transparent', color: 'inherit', cursor: 'pointer',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2" />
        </svg>
      </button>
      <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {message}
      </span>
    </span>
  );
}

export function PageHeader({ title, trail = NO_TRAIL, subTitle, loading, error, onSearch }: PageHeaderProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setSlot(document.getElementById(analysisNavigationSlotId));
  }, []);

  if (!slot) return null;

  return createPortal(
    <div style={{ display: 'flex', alignItems: 'center', columnGap: 4, color: 'var(--panel-text)' }}>
      <button
        type="button"
        aria-label="검색"
        title="검색"
        aria-controls={analysisSearchSlotId}
        onClick={onSearch}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: 32, height: 32, margin: 0, padding: 0, cursor: 'pointer', color: 'inherit', background: 'transparent' }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      </button>
      <Breadcrumb trail={trail} title={title} />
      {subTitle && <CopyId key={subTitle} id={subTitle} />}
      <AnalysisStatus loading={loading} error={error} />
    </div>,
    slot,
  );
}
