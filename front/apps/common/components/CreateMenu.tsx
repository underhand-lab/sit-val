import { useCallback, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDismiss } from '../hooks/useDismiss';
import { PlusIcon } from './NavigationIcons';

const CREATE_OPTIONS = [
  { label: '새 리그', to: '/league' },
  { label: '새 팀', to: '/team' },
  { label: '새 선수', to: '/player' },
  { label: '새 라인업', to: '/lineup' },
];

export function CreateMenu({ buttonStyle }: { buttonStyle: React.CSSProperties }) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <div className="navigation-create">
      <button ref={buttonRef} type="button" aria-label="새로 만들기" title="새로 만들기" aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined} onClick={() => setIsOpen(!isOpen)} style={buttonStyle}>
        <PlusIcon />
      </button>
      {isOpen && <CreateList id={listId} opener={buttonRef.current} onClose={close} />}
    </div>
  );
}

function CreateList({ id, opener, onClose }: { id: string; opener: HTMLElement | null; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(rootRef, opener, onClose);
  return (
    <div ref={rootRef} id={id} className="navigation-create-list">
      {CREATE_OPTIONS.map(({ label, to }) => <Link key={to} to={to} onClick={onClose}>{label}</Link>)}
    </div>
  );
}
