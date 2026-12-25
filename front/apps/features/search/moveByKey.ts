import type { KeyboardEvent } from 'react';

/** 방향키로 입력창과 결과 사이를 옮긴다. 검색어를 넣고 Enter를 누르면 onEnter를 부른다. */
export function moveFocus(event: KeyboardEvent<HTMLElement>, input: HTMLInputElement, list: HTMLElement | null, onEnter: (results: HTMLElement[]) => void) {
  if (event.nativeEvent.isComposing || !(event.target instanceof HTMLElement)) return;
  const results = [...list?.querySelectorAll<HTMLElement>('.analysis-search-result') ?? []];
  if (event.key === 'Enter' && event.target === input && input.value.trim()) {
    event.preventDefault();
    onEnter(results);
    return;
  }
  const stops = [input, ...results];
  const from = stops.indexOf(event.target as HTMLInputElement);
  if (from < 0 || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
  event.preventDefault();
  stops[from + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
}

/** 검색 창의 키 동작. Enter는 첫 결과로 이동하되, 저장이 따르는 버튼 결과는 누르지 않는다. */
export function moveByKey(event: KeyboardEvent<HTMLElement>) {
  const input = event.currentTarget.querySelector<HTMLInputElement>('input[type="search"]');
  if (input) moveFocus(event, input, event.currentTarget, ([first]) => { if (first instanceof HTMLAnchorElement) first.click(); });
}
