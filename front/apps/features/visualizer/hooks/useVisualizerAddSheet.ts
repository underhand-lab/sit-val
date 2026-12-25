import { useState, useCallback, useRef } from 'react';

interface VisualizerToolOption {
  type: string;
  name: string;
  Component: React.ComponentType<any>;
  props?: Record<string, any>;
}

interface UseVisualizerAddSheetProps {
  toolOptions?: VisualizerToolOption[];
  onAddTool?: (option: VisualizerToolOption) => void;
  resolveRef: React.MutableRefObject<((value: any) => void) | null>;
}

export const useVisualizerAddSheet = ({
  toolOptions,
  onAddTool,
  resolveRef,
}: UseVisualizerAddSheetProps) => {
  const clickedPanelIdRef = useRef<string | null>(null);
  const [openPanelId, setOpenPanelId] = useState<string | null>(null);

  const handleClickCapture = useCallback((event: React.MouseEvent) => {
    const button = (event.target as Element).closest('[data-panel-tab-bar] > .panel-layout-icon-button');
    const panel = button?.closest<HTMLElement>('[data-panel-column][data-panel-row]');
    clickedPanelIdRef.current = panel ? `${panel.dataset.panelColumn}:${panel.dataset.panelRow}` : null;
  }, []);

  const handleAddItem = useCallback((requestedPanelId?: string) => {
    const panelId = requestedPanelId ?? clickedPanelIdRef.current ?? '0:0';
    if (!toolOptions || toolOptions.length === 0 || !onAddTool) {
      return Promise.resolve(undefined);
    }
    if (openPanelId === panelId) {
      setOpenPanelId(null);
      resolveRef.current?.(undefined);
      resolveRef.current = null;
      return Promise.resolve(undefined);
    }
    resolveRef.current?.(undefined);
    resolveRef.current = null;
    setOpenPanelId(panelId);
    return new Promise<any>((resolve) => {
      resolveRef.current = resolve;
    });
  }, [openPanelId, toolOptions, onAddTool, resolveRef]);

  const handleSelectToolOption = useCallback((option: VisualizerToolOption) => {
    setOpenPanelId(null);
    if (onAddTool) {
      // The tools sync resolves the promise with the added tool for this panel.
      onAddTool(option);
    } else {
      console.warn('[VisualizerList] onAddTool callback is missing, cancelling promise');
      resolveRef.current?.(undefined);
      resolveRef.current = null;
    }
  }, [onAddTool, resolveRef]);

  const handleCloseSheet = useCallback(() => {
    setOpenPanelId(null);
    if (resolveRef.current) {
      resolveRef.current(undefined);
      resolveRef.current = null;
    }
  }, [resolveRef]);

  return {
    openPanelId,
    isAddSheetOpen: openPanelId !== null,
    handleClickCapture,
    handleAddItem,
    handleSelectToolOption,
    handleCloseSheet,
  };
};
