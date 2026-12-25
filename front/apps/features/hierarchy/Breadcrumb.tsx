import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Crumb, SwitchTarget } from './trail';
import './breadcrumb.css';

export interface BreadcrumbSwitch {
  /** 펼친 목록의 id */
  popupId: string;
  openId?: string;
  onToggle: (target: SwitchTarget, button: HTMLElement) => void;
}

interface Props {
  trail: Crumb[];
  title: string;
  titleTarget?: SwitchTarget;
  /** 있으면 항목 옆에 같은 종류를 찾는 버튼을 둔다. */
  switcher?: BreadcrumbSwitch;
}

/** 자리가 모자라면 가로로 넘기며, 처음에는 현재 위치가 보이게 끝을 맞춘다. */
export function Breadcrumb({ trail, title, titleTarget, switcher }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [trail, title]);

  return (
    <nav ref={ref} className="breadcrumb" aria-label="현재 위치">
      <ol>
        {trail.map((crumb, index) => (
          <li key={index}>
            {crumb.to !== undefined ? <Link to={crumb.to}>{crumb.label}</Link>
              : <button type="button" aria-haspopup="dialog" onClick={crumb.onSelect}>{crumb.label}</button>}
            {switcher && crumb.target && <SwitchButton target={crumb.target} switcher={switcher} />}
          </li>
        ))}
        <li>
          <span aria-current="page" title={title}>{title}</span>
          {switcher && titleTarget && <SwitchButton target={titleTarget} switcher={switcher} />}
        </li>
      </ol>
    </nav>
  );
}

function SwitchButton({ target, switcher: { popupId, openId, onToggle } }: { target: SwitchTarget; switcher: BreadcrumbSwitch }) {
  const isOpen = openId === target.id;
  return (
    <button type="button" className="breadcrumb-switch" aria-label={`다른 ${target.kind} 찾기`} title={`다른 ${target.kind} 찾기`}
      aria-haspopup="dialog" aria-expanded={isOpen} aria-controls={isOpen ? popupId : undefined}
      onClick={(event) => onToggle(target, event.currentTarget)}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
      </svg>
    </button>
  );
}
