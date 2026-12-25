import { useEffect, type RefObject } from 'react';

/** 바깥을 누르거나 Esc를 누르면 닫는다. 펼친 버튼(aria-expanded)은 스스로 닫으므로 바깥으로 보지 않는다. */
export function useDismiss(rootRef: RefObject<HTMLElement | null>, opener: Element | null, onClose: () => void) {
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || rootRef.current?.contains(event.target)) return;
      if (!event.target.closest('[aria-expanded="true"]')) onClose();
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      onClose();
      if (opener instanceof HTMLElement) opener.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose, opener, rootRef]);
}
