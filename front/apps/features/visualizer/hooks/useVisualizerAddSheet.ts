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
  const [openPanelId, setOpenPanelId] = useState<string | null>(null);

  const handleAddItem = useCallback((panelId: string) => {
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
      onAddTool(option);
    } else {
      console.warn('[VisualizerList] onAddTool callback is missing, cancelling promise');
      if (resolveRef.current) {
        resolveRef.current(undefined);
        resolveRef.current = null;
      }
    }
    resolveRef.current?.(undefined);
    resolveRef.current = null;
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
    handleAddItem,
    handleSelectToolOption,
    handleCloseSheet,
  };
};
