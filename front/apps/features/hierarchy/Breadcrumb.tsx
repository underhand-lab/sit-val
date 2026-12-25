import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Crumb } from './trail';
import './breadcrumb.css';

/** 자리가 모자라면 가로로 넘기며, 처음에는 현재 위치가 보이게 끝을 맞춘다. */
export function Breadcrumb({ trail, title }: { trail: Crumb[]; title: string }) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [trail, title]);

  return (
    <nav ref={ref} className="breadcrumb" aria-label="현재 위치">
      <ol>
        {trail.map((crumb) => <li key={crumb.to}><Link to={crumb.to}>{crumb.label}</Link></li>)}
        <li aria-current="page" title={title}>{title}</li>
      </ol>
    </nav>
  );
}
