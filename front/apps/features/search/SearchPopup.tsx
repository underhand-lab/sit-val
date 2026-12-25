import { useRef, type ReactNode } from 'react';
import { useDismiss } from '../../common/hooks/useDismiss';
import { moveByKey } from './moveByKey';
import { SearchField } from './SearchField';

interface Props {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** 닫은 뒤 포커스를 돌려줄 요소 */
  opener: Element | null;
  left: number;
  onClose: () => void;
  children: ReactNode;
}

/** 상단 경로 아래에 여는 검색 창. 상단 통합 검색과 같은 입력 줄과 목록 모양을 쓴다. */
export function SearchPopup({ id, label, value, onChange, opener, left, onClose, children }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(rootRef, opener, onClose);
  const close = () => {
    onClose();
    if (opener instanceof HTMLElement) opener.focus();
  };
  return (
    <div ref={rootRef} id={id} role="dialog" aria-label={label} onKeyDown={moveByKey}
      className="search-popup" style={{ '--popup-left': `${left}px` } as React.CSSProperties}>
      <SearchField label={label} value={value} onChange={onChange} onClose={close} />
      <div className="analysis-search-panel">{children}</div>
    </div>
  );
}
