import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { analysisSearchSlotId } from './Navigation';

interface Props {
  open: boolean;
  onClose: () => void;
  path: string;
  SearchPage: React.ComponentType<{
    onSelect?: (id: string) => void;
    onClose?: () => void;
    onCreate?: () => void;
  }>;
}

export function AnalysisSearch({ open, onClose, path, SearchPage }: Props) {
  const navigate = useNavigate();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [present, setPresent] = useState(open);
  const searchRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);

  const closeSearch = useCallback(() => {
    restoreFocus.current = true;
    onClose();
  }, [onClose]);

  useLayoutEffect(() => {
    setSlot(document.getElementById(analysisSearchSlotId));
  }, []);

  useLayoutEffect(() => {
    if (open) {
      restoreFocus.current = false;
      setPresent(true);
    }
    if (searchRef.current) searchRef.current.inert = !open;
    if (!open && !present && restoreFocus.current) {
      restoreFocus.current = false;
      slot?.parentElement?.querySelector<HTMLButtonElement>(`[aria-controls="${analysisSearchSlotId}"]`)?.focus();
    }
  }, [open, present, slot]);

  useEffect(() => {
    if (open || !present || !slot) return;
    let cancelled = false;
    Promise.allSettled(slot.getAnimations().map(animation => animation.finished)).then(() => {
      if (!cancelled) setPresent(false);
    });
    return () => { cancelled = true; };
  }, [open, present, slot]);

  useEffect(() => {
    if (!open || !slot) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !slot?.parentElement?.contains(event.target)) onClose();
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) closeSearch();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open, slot, onClose, closeSearch]);

  if ((!open && !present) || !slot) return null;

  return createPortal(
    <div
      ref={searchRef}
      className="analysis-search"
      data-state={open ? 'open' : 'closing'}
    >
      <SearchPage
        onSelect={(id) => {
          onClose();
          navigate(`${path}?id=${encodeURIComponent(id)}`);
        }}
        onCreate={() => {
          onClose();
          navigate(path);
        }}
        onClose={closeSearch}
      />
    </div>,
    slot,
  );
}
