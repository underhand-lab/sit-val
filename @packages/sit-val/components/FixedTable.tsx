import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 라벨 행과 첫 열을 고정하고 나머지만 스크롤하는 표. 가려진 내용이 있는 가장자리는 흐려진다.
 * 표 전체가 좌우로 움직여야 하면 TableScrollFade를 쓴다.
 */
export function FixedTable({ children, resetKey }: {
  children: ReactNode;
  /** 값이 바뀌면 맨 위 행으로 돌아간다. */
  resetKey?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [resetKey]);

  useEffect(() => {
    const [frame, element] = [frameRef.current, ref.current];
    if (!frame || !element) return;
    const update = () => {
      const corner = element.querySelector<HTMLElement>('thead th');
      frame.style.setProperty('--fixed-head', `${corner?.offsetHeight ?? 0}px`);
      frame.style.setProperty('--fixed-column', `${corner?.offsetWidth ?? 0}px`);
      frame.style.setProperty('--view-width', `${element.clientWidth}px`);
      frame.style.setProperty('--view-height', `${element.clientHeight}px`);
      frame.toggleAttribute('data-more-top', element.scrollTop > 1);
      frame.toggleAttribute('data-more-bottom', element.scrollTop < element.scrollHeight - element.clientHeight - 1);
      frame.toggleAttribute('data-more-left', element.scrollLeft > 1);
      frame.toggleAttribute('data-more-right', element.scrollLeft < element.scrollWidth - element.clientWidth - 1);
    };
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    [element, element.firstElementChild, element.querySelector('thead th')].forEach((target) => target && observer.observe(target));
    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={frameRef} className="fixed-table">
      <div ref={ref} className="fixed-table-scroll"><table>{children}</table></div>
      {['top', 'bottom', 'left', 'right'].map((edge) => <span key={edge} aria-hidden="true" className={`fixed-table-fade ${edge}`} />)}
    </div>
  );
}
