import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 라벨 행과 첫 열을 고정하고 나머지만 스크롤하는 표.
 * 표 전체가 좌우로 움직여야 하면 TableScrollFade를 쓴다.
 */
export function FixedTable({ children, resetKey }: {
  children: ReactNode;
  /** 값이 바뀌면 맨 위 행으로 돌아간다. */
  resetKey?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [resetKey]);

  return <div ref={ref} className="fixed-table"><table>{children}</table></div>;
}
