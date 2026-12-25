import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';

const START_DISTANCE = 4;
const SCROLL_EDGE = 48;
const SCROLL_STEP = 8;

interface DragState { from: number; to: number; offset: number; distance: number }

export function swapItems<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function findScroller(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return null;
}

/** 목록의 줄은 그대로 두고 내용물만 끌어 다른 줄의 내용물과 맞바꾼다. 놓을 때만 onSwap을 부른다. */
export function useDragSwap(onSwap: (from: number, to: number) => void) {
  const listRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<() => void>(undefined);
  const onSwapRef = useRef(onSwap);
  onSwapRef.current = onSwap;
  const [drag, setDrag] = useState<DragState | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const start = (event: ReactPointerEvent, from: number) => {
    const list = listRef.current;
    if (!list || event.button !== 0 || !event.isPrimary || stopRef.current) return;
    const scroller = findScroller(list);
    const scrollTop = () => scroller?.scrollTop ?? 0;
    const startY = event.clientY;
    const startScroll = scrollTop();
    const pointerId = event.pointerId;
    const tops = Array.from(list.children, (row) => row.getBoundingClientRect().top);
    const distances = tops.map((top) => top - tops[from]);
    let pointerY = startY;
    let current: DragState | null = null;
    let frame = 0;

    const update = () => {
      const offset = Math.max(distances[0], Math.min(distances[distances.length - 1], pointerY - startY + scrollTop() - startScroll));
      const to = distances.reduce((nearest, distance, index) =>
        Math.abs(distance - offset) < Math.abs(distances[nearest] - offset) ? index : nearest, from);
      current = { from, to, offset, distance: distances[to] };
      setDrag(current);
    };
    const autoScroll = () => {
      if (current && scroller) {
        const { top, bottom } = scroller.getBoundingClientRect();
        const before = scroller.scrollTop;
        if (pointerY < top + SCROLL_EDGE) scroller.scrollTop -= SCROLL_STEP;
        else if (pointerY > bottom - SCROLL_EDGE) scroller.scrollTop += SCROLL_STEP;
        if (scroller.scrollTop !== before) update();
      }
      frame = requestAnimationFrame(autoScroll);
    };
    const handleMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return;
      pointerY = move.clientY;
      if (current || Math.abs(pointerY - startY) >= START_DISTANCE) update();
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('keydown', handleKey);
      stopRef.current = undefined;
      setDrag(null);
    };
    const handleUp = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      const result = current;
      stop();
      if (result && result.to !== from) onSwapRef.current(from, result.to);
    };
    const handleCancel = (cancel: PointerEvent) => { if (cancel.pointerId === pointerId) stop(); };
    const handleKey = (key: KeyboardEvent) => { if (key.key === 'Escape') stop(); };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('keydown', handleKey);
    frame = requestAnimationFrame(autoScroll);
    stopRef.current = stop;
  };

  const contentStyle = (index: number): CSSProperties => {
    if (!drag) return {};
    if (index === drag.from) return { position: 'relative', zIndex: 2, transform: `translateY(${drag.offset}px)` };
    const moved = index === drag.to ? -drag.distance : 0;
    return { position: 'relative', zIndex: 1, transform: `translateY(${moved}px)`, transition: 'transform 150ms ease' };
  };

  return { listRef, start, contentStyle, isDragging: drag !== null };
}
