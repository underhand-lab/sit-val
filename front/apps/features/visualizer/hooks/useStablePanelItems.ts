import { useMemo, useRef } from 'react';

interface PanelItem {
  id?: string;
  type: string;
  name: string;
}

// 패널 레이아웃은 객체 참조가 바뀐 항목을 새 탭으로 보고 활성화한다.
export function useStablePanelItems<T extends PanelItem>(tools: T[]): T[] {
  const itemsRef = useRef(new Map<string, T>());

  return useMemo(() => {
    const items = tools.map((tool) => {
      const existing = tool.id ? itemsRef.current.get(tool.id) : undefined;
      return existing?.type === tool.type && existing.name === tool.name ? existing : tool;
    });
    itemsRef.current = new Map(items.flatMap((item) => item.id ? [[item.id, item] as const] : []));
    return items;
  }, [tools]);
}
