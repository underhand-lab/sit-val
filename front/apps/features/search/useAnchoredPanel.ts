import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

const MIN_SPACE = 240;
const MARGIN = 12;

/** 입력 칸에 붙는 목록의 자리. 아래가 좁으면 위로 열고, 화상 키보드가 가린 만큼은 뺀다. */
export function useAnchoredPanel(anchorRef: RefObject<HTMLElement | null>, isOpen: boolean): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });

  useLayoutEffect(() => {
    if (!isOpen) return;
    const viewport = window.visualViewport;
    const update = () => {
      if (!anchorRef.current) return;
      const { left, width, top, bottom } = anchorRef.current.getBoundingClientRect();
      const visibleTop = viewport?.offsetTop ?? 0;
      const visibleBottom = visibleTop + (viewport?.height ?? window.innerHeight);
      const below = visibleBottom - bottom - MARGIN;
      const above = top - visibleTop - MARGIN;
      const opensUp = below < MIN_SPACE && above > below;
      const next: CSSProperties & { '--panel-space': string } = { left, width, '--panel-space': `${opensUp ? above : below}px` };
      if (opensUp) next.bottom = window.innerHeight - top;
      else next.top = bottom;
      setStyle(next);
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
    };
  }, [anchorRef, isOpen]);

  return style;
}
