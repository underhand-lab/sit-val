import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { GenericPanelLayoutHandle, PanelLayout } from '@underhand-lab/panel-layout';

/** type의 도구가 레이아웃에 놓이면 한 번만 그 탭을 연다. type이 없어지면 다음에 다시 연다. */
export function useOpenTool(layoutRef: RefObject<GenericPanelLayoutHandle<any> | null>, type: string | undefined, isLayoutReady: boolean) {
  const layout = useRef<PanelLayout<any> | null>(null);
  const isOpened = useRef(false);

  const open = useCallback(() => {
    if (!type || !isLayoutReady || isOpened.current) return;
    const tab = layout.current?.groups.flat().flatMap((row) => row.tabs).find((item) => item.data.type === type);
    if (!tab) return;
    isOpened.current = true;
    layoutRef.current?.activateItem?.(tab.id);
  }, [isLayoutReady, layoutRef, type]);

  useEffect(() => {
    if (!type) isOpened.current = false;
    open();
  }, [open, type]);

  return useCallback((next: PanelLayout<any>) => {
    layout.current = next;
    open();
  }, [open]);
}
