import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { SerializedPanelLayout, PanelLayout } from '@packages/panel-layout/components/GenericPanelLayout';

interface VisualizerTool {
  id?: string;
  type: string;
  name: string;
  Component: React.ComponentType<any>;
  liveProps?: Record<string, unknown>;
  props?: Record<string, any>;
}

interface UseVisualizerToolsAndLayoutProps {
  tools: VisualizerTool[];
  toolOptions?: VisualizerTool[];
  storageKey?: string;
  onLayoutChange?: (layout: SerializedPanelLayout) => void;
  onToolsSync?: (tools: VisualizerTool[]) => void;
  resolveRef: React.MutableRefObject<((value: any) => void) | null>;
}

export const useVisualizerToolsAndLayout = ({
  tools,
  toolOptions,
  storageKey,
  onLayoutChange,
  onToolsSync,
  resolveRef,
}: UseVisualizerToolsAndLayoutProps) => {
  const [isLayoutReady, setIsLayoutReady] = useState(false);
  const hasInitialSyncedRef = useRef<string | null>(null);
  const prevToolsRef = useRef(tools);

  // 로컬 스토리지 데이터 로드 및 도구(Component) 복구
  const { initialLayout, reconciledTools } = useMemo(() => {
    if (!storageKey) return { initialLayout: undefined, reconciledTools: tools };

    const saved = localStorage.getItem(storageKey);
    if (!saved) {
      return { initialLayout: undefined, reconciledTools: tools };
    }

    try {
      const parsed = JSON.parse(saved);

      if (storageKey === 'league-visualizer-layout' && parsed.groups) {
        const legacyTypes = new Set(['league-meta-editor', 'league-batter-editor', 'league-runner-editor']);
        const tabs = parsed.groups.flatMap((col: any) => col.flatMap((row: any) => row.tabs || []));
        const existing = tabs.find((tab: any) => (tab.data || tab).type === 'league-editor');
        const selected = existing || tabs.find((tab: any) => legacyTypes.has((tab.data || tab).type));
        if (selected) {
          parsed.groups = parsed.groups.map((col: any) => col.map((row: any) => ({
            ...row,
            tabs: (row.tabs || []).filter((tab: any) => {
              const item = tab.data || tab;
              return !legacyTypes.has(item.type) || tab === selected;
            }).map((tab: any) => {
              if (tab !== selected || existing) return tab;
              return tab.data
                ? { ...tab, data: { ...tab.data, type: 'league-editor', name: '리그 편집' } }
                : { ...tab, type: 'league-editor', name: '리그 편집' };
            }),
          })));
        }
      }

      const savedItemsById = new Map<string, any>(
        Object.entries(parsed.itemsMap || {}).map(([id, wrapped]: [string, any]) => [
          id, { ...(wrapped.data || wrapped), id },
        ]),
      );
      for (const item of parsed.items || []) {
        if (item?.id) savedItemsById.set(item.id, item);
      }
      const savedItems: any[] = parsed.groups
        ? parsed.groups.flat(2).flatMap((row: any) => (row.tabs || []).map((tab: any) => {
          if (typeof tab === 'string') return savedItemsById.get(tab);
          return tab?.data ? { ...tab.data, id: tab.id ?? tab.data.id } : tab;
        }))
        : parsed.items ?? Array.from(savedItemsById.values());

      const restored = savedItems.map(sItem => {
        if (!sItem || typeof sItem !== 'object') return null;
        const option = toolOptions?.find(opt =>
          (sItem.type && opt.type === sItem.type) || (sItem.name && opt.name === sItem.name)
        );
        return option ? { ...sItem, type: option.type, name: option.name, Component: option.Component, liveProps: option.liveProps } : null;
      }).filter((t): t is VisualizerTool => t !== null && t.Component !== undefined);

      const ids = new Set(restored.flatMap(tool => tool.id ? [tool.id] : []));
      const groups = parsed.groups?.map((column: any[]) => column.map(row => ({
        ...row,
        tabs: (row.tabs || [])
          .map((tab: any) => typeof tab === 'string' ? tab : (tab?.id ?? tab?.data?.id))
          .filter((id: string) => ids.has(id)),
      })).filter(row => row.tabs.length > 0)).filter((column: any[]) => column.length > 0);
      const initialLayout = groups?.length ? { ...parsed, groups } : undefined;

      return { initialLayout, reconciledTools: restored.length > 0 ? restored : tools };
    } catch (e) {
      console.error('[VisualizerList][Load] Parsing error:', e);
      return { initialLayout: undefined, reconciledTools: tools };
    }
  }, [storageKey, toolOptions, tools]);

  // 복구된 도구 목록을 부모 상태와 동기화 (저장소 키별로 최초 1회만 수행하여 도구 추가 시 덮어쓰기 방지)
  useEffect(() => {
    if (onToolsSync && storageKey && hasInitialSyncedRef.current !== storageKey) {
      const currentNames = tools.map(t => t.type || t.name).join(',');
      const restoredNames = reconciledTools.map(t => t.type || t.name).join(',');

      if (currentNames !== restoredNames || tools.some((t, i) => t.id !== reconciledTools[i]?.id)) {
        onToolsSync(reconciledTools);
      }
      hasInitialSyncedRef.current = storageKey;
    }
  }, [reconciledTools, onToolsSync, storageKey, tools]);

  // tools 배열이 증가할 때(즉, 새로운 도구가 성공적으로 상위 상태에 추가되었을 때)
  // 대기 중인 promise를 해당 도구 오브젝트로 resolve 해줍니다.
  useEffect(() => {
    if (tools.length > prevToolsRef.current.length) {
      const prevToolIds = new Set(prevToolsRef.current.map(t => t.id));
      const newTool = tools.find((t) => t.id && !prevToolIds.has(t.id));

      if (newTool) {
        if (resolveRef.current) {
          resolveRef.current(newTool);
          resolveRef.current = null;
        }
      }
    }
    prevToolsRef.current = tools;
  }, [tools, resolveRef]);

  // 레이아웃 변경 핸들러
  const handleLayoutChange = useCallback((layoutJson: PanelLayout<any>) => {
    if (!isLayoutReady) {
      setIsLayoutReady(true);
      return;
    }

    const rows = layoutJson.groups.flat().filter(row => row.tabs.length > 0);
    if (rows.length === 0 || rows.some(row =>
      !row.tabs.some(tab => tab.id === layoutJson.activeTabMap[row.id])
    )) return;

    const newLayout: SerializedPanelLayout = {
      groups: layoutJson.groups.map(col => col.map(row => ({
        id: row.id,
        width: row.width,
        height: row.height,
        tabs: row.tabs.map(tab => ({
          id: tab.id,
          type: (tab.data as any).type,
          name: (tab.data as any).name,
          props: (tab.data as any).props
        })) as any
      }))),
      activeTabMap: Object.fromEntries(rows.map(row => [row.id, layoutJson.activeTabMap[row.id]])),
      panelTypes: (initialLayout as any)?.panelTypes || {}
    };

    if (storageKey) {
      const serialized = JSON.stringify(newLayout);
      if (localStorage.getItem(storageKey) !== serialized) {
        localStorage.setItem(storageKey, serialized);
      }
    }
    onLayoutChange?.(newLayout);
  }, [storageKey, onLayoutChange, isLayoutReady, initialLayout]);

  return {
    reconciledTools,
    isLayoutReady,
    handleLayoutChange,
    layoutToInject: isLayoutReady ? undefined : initialLayout,
  };
};