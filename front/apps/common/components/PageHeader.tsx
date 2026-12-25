import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { analysisNavigationSlotId } from './navigationSlots';
import { AnalysisStatus } from './AnalysisStatus';
import { Breadcrumb } from '../../features/hierarchy/Breadcrumb';
import type { Crumb } from '../../features/hierarchy/trail';

interface PageHeaderProps {
  title: string;
  trail?: Crumb[];
  subTitle: string;
  loading: boolean;
  error: string;
  /** 제목이나 상위 경로를 불러오는 중. 그동안 이전 화면의 상단을 유지한다. */
  isPreparing?: boolean;
}

const NO_TRAIL: Crumb[] = [];

type HeaderContent = Pick<PageHeaderProps, 'title' | 'subTitle'> & { trail: Crumb[] };

/** 화면 종류가 바뀌면 PageHeader도 새로 만들어지므로 마지막 내용을 밖에 둔다. */
let lastContent: HeaderContent | null = null;
let mountedCount = 0;

function useSteadyContent({ title, trail, subTitle }: HeaderContent, isPreparing: boolean): HeaderContent {
  useLayoutEffect(() => {
    if (!isPreparing) lastContent = { title, trail, subTitle };
  }, [isPreparing, subTitle, title, trail]);

  useLayoutEffect(() => {
    mountedCount += 1;
    return () => {
      mountedCount -= 1;
      // 상단이 없는 화면으로 나간 뒤에는 이전 내용을 다시 보여주지 않는다.
      queueMicrotask(() => { if (mountedCount === 0) lastContent = null; });
    };
  }, []);

  return isPreparing && lastContent ? lastContent : { title, trail, subTitle };
}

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

export function PageHeader({ loading, error, isPreparing = false, ...props }: PageHeaderProps) {
  const { title, trail, subTitle } = useSteadyContent({ title: props.title, trail: props.trail ?? NO_TRAIL, subTitle: props.subTitle }, isPreparing);
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setSlot(document.getElementById(analysisNavigationSlotId));
  }, []);

  if (!slot) return null;

  return createPortal(
    <div style={{ display: 'flex', alignItems: 'center', columnGap: 4, color: 'var(--panel-text)' }}>
      <Breadcrumb trail={trail} title={title} />
      {subTitle && <CopyId key={subTitle} id={subTitle} />}
      <AnalysisStatus loading={loading} error={error} />
    </div>,
    slot,
  );
}
