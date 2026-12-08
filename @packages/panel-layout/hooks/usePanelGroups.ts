import { useState, useLayoutEffect, useMemo, useRef } from 'react';

export interface PanelRow {
  id: string;
  tabs: string[];
}

export const generateId = () => Math.random().toString(36).substring(2, 11);

function reconcileGroups(groups: PanelRow[][], itemIds: string[]): PanelRow[][] {
  const availableIds = new Set(itemIds);
  const next = groups.map(column => column.map(row => ({
    ...row,
    tabs: row.tabs.filter(id => availableIds.has(id)),
  })).filter(row => row.tabs.length > 0)).filter(column => column.length > 0);
  if (next.length === 0) {
    next.push([{ id: groups[0]?.[0]?.id ?? generateId(), tabs: [] }]);
  }

  const placedIds = new Set(next.flatMap(column => column.flatMap(row => row.tabs)));
  next[0][0].tabs.push(...itemIds.filter(id => !placedIds.has(id)));
  return next;
}

function reconcileActiveTabs(
  groups: PanelRow[][],
  previous: Record<string, string>,
  previousGroups: PanelRow[][] = [],
): Record<string, string> {
  const next: Record<string, string> = {};
  const previousRows = previousGroups.flat();

  for (const row of groups.flat()) {
    if (row.tabs.length === 0) continue;
    const activeId = previous[row.id];
    if (row.tabs.includes(activeId)) {
      next[row.id] = activeId;
      continue;
    }
    const previousRow = previousRows.find(candidate => candidate.id === row.id);
    const previousIndex = previousRow?.tabs.indexOf(activeId) ?? -1;
    const nextIndex = Math.max(0, Math.min(previousIndex, row.tabs.length - 1));
    next[row.id] = row.tabs[nextIndex];
  }

  const keys = Object.keys(next);
  return keys.length === Object.keys(previous).length && keys.every(id => next[id] === previous[id])
    ? previous
    : next;
}

export function usePanelGroups<T extends { id: string }>(
  items: T[],
  onReorderItems?: (newItems: T[]) => void,
  layout?: any
) {
  const [groups, setGroups] = useState<PanelRow[][]>(() =>
    reconcileGroups(layout?.groups ?? [], items.map(item => item.id))
  );
  const [activeTabMap, setActiveTabMap] = useState<Record<string, string>>(() =>
    reconcileActiveTabs(groups, layout?.activeTabMap ?? {})
  );
  const previousGroupsRef = useRef(groups);
  const previousItemsRef = useRef(items);
  const previousLayoutRef = useRef(layout);

  const itemsMap = useMemo(() => {
    return items.reduce((acc, item) => ({ ...acc, [item.id]: item }), {} as Record<string, T>);
  }, [items]);

  useLayoutEffect(() => {
    const previousLayout = previousLayoutRef.current;
    const previousItems = previousItemsRef.current;
    previousLayoutRef.current = layout;
    previousItemsRef.current = items;

    const injectedLayout = layout && layout !== previousLayout ? layout : undefined;
    const itemIds = items.map(item => item.id);
    if (injectedLayout?.groups) {
      const nextGroups = reconcileGroups(injectedLayout.groups, itemIds);
      setGroups(nextGroups);
      setActiveTabMap(previous => reconcileActiveTabs(nextGroups, injectedLayout.activeTabMap ?? previous));
    } else if (previousItems.length !== items.length ||
      previousItems.some((item, index) => item.id !== itemIds[index])) {
      setGroups(previous => reconcileGroups(previous, itemIds));
    }
  }, [items, layout]);

  useLayoutEffect(() => {
    if (groups === previousGroupsRef.current) return;
    const previousGroups = previousGroupsRef.current;
    previousGroupsRef.current = groups;
    setActiveTabMap(previous => reconcileActiveTabs(groups, previous, previousGroups));
  }, [groups]);

  const handleDropLogic = ( // Explicitly type parameters for clarity
    draggedPos: { cIdx: number; rIdx: number; iIdx: number },
    target: { cIdx: number; rIdx: number },
    dropZone: 'top' | 'bottom' | 'left' | 'right' | 'center',
    insertionIndex?: number,
  ) => {
    const next = groups.map(col => col.map(row => ({ ...row, tabs: [...row.tabs] })));
    const movedId = next[draggedPos.cIdx][draggedPos.rIdx].tabs[draggedPos.iIdx];

    next[draggedPos.cIdx][draggedPos.rIdx].tabs.splice(draggedPos.iIdx, 1);

    let destinationId = next[target.cIdx][target.rIdx].id;
    if (dropZone === 'center') {
      const targetTabs = next[target.cIdx][target.rIdx].tabs;
      targetTabs.splice(insertionIndex ?? targetTabs.length, 0, movedId);
    } else if (dropZone === 'left' || dropZone === 'right') {
      const ins = dropZone === 'right' ? target.cIdx + 1 : target.cIdx;
      destinationId = generateId();
      next.splice(ins, 0, [{ id: destinationId, tabs: [movedId] }]);
    } else {
      const ins = dropZone === 'bottom' ? target.rIdx + 1 : target.rIdx;
      destinationId = generateId();
      next[target.cIdx].splice(ins, 0, { id: destinationId, tabs: [movedId] });
    }

    const cleaned = next.map(col => col.filter(r => r.tabs.length > 0)).filter(c => c.length > 0);
    setGroups(cleaned);
    if (insertionIndex === undefined) {
      setActiveTabMap(prev => ({ ...prev, [destinationId]: movedId }));
    }
    onReorderItems?.(cleaned.flatMap(col => col.flatMap(row => row.tabs)).map(id => itemsMap[id]));
  };

  return {
    groups,
    itemsMap,
    activeTabMap,
    setActiveTabMap,
    handleDropLogic,
    setGroups,
  };
}