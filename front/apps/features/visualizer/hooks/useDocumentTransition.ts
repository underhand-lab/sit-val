import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const FADE_MS = 140;

interface Options<T> {
  documentId: string;
  view: T;
  /** 문서를 불러오는 중이라 view를 보여줄 수 없다. */
  isLoading: boolean;
  /** 새 문서의 값이 아직 준비되지 않았다. */
  isPending: boolean;
}

/** 문서가 바뀌면 이전 화면을 흐리게 지우고, 새 값이 준비되면 나타낸다. 같은 문서에서는 값을 바로 바꾼다. */
export function useDocumentTransition<T>({ documentId, view, isLoading, isPending }: Options<T>) {
  const [settledId, setSettledId] = useState<string | null>(null);
  const [isEntering, setIsEntering] = useState(false);
  const lastView = useRef<T | null>(null);
  const leftAt = useRef(0);
  const isLeaving = settledId !== documentId;
  const isHeld = isLeaving || isLoading;

  useLayoutEffect(() => { leftAt.current = performance.now(); }, [documentId]);
  useLayoutEffect(() => { if (!isHeld) lastView.current = view; }, [isHeld, view]);

  useEffect(() => {
    if (!isLeaving || isLoading || isPending) return;
    const remaining = lastView.current ? Math.max(0, FADE_MS - (performance.now() - leftAt.current)) : 0;
    const timer = setTimeout(() => { setSettledId(documentId); setIsEntering(true); }, remaining);
    return () => clearTimeout(timer);
  }, [documentId, isLeaving, isLoading, isPending]);

  useEffect(() => {
    if (!isEntering) return;
    const timer = setTimeout(() => setIsEntering(false), FADE_MS);
    return () => clearTimeout(timer);
  }, [isEntering, settledId]);

  return {
    /** 보여줄 화면. 처음 불러오는 중이면 null */
    shown: isHeld ? lastView.current : view,
    phase: isLeaving ? 'leaving' as const : isEntering ? 'entering' as const : undefined,
  };
}
