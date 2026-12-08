import { useEffect, useRef, useState, type ReactNode } from 'react';

export function TableScrollFade({ children, className, style }: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState('none');

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const max = element.scrollWidth - element.clientWidth;
      const scrollOffset = Math.max(0, Math.min(element.scrollLeft, max));
      element.style.setProperty('--table-scroll-offset', `${scrollOffset}px`);
      element.style.setProperty('--table-scroll-width', `${element.clientWidth}px`);
      if (max <= 1) return setOverflow('none');
      const left = element.scrollLeft > 1;
      const right = element.scrollLeft < max - 1;
      setOverflow(left && right ? 'both' : left ? 'left' : 'right');
    };
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);

  return <div ref={ref} className={`table-scroll-fade ${className ?? ''}`} style={style} data-overflow={overflow}>{children}</div>;
}
