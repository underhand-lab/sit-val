import { Layout } from 'react-resizable-panels';
import { SerializedPanelLayout } from './useGenericPanelLayout';
import { PanelRow } from './usePanelGroups';
import type { PanelDropZone } from './usePanelLayoutState';
export declare const extractSizes: (layoutObj: SerializedPanelLayout | undefined) => {
    colSizes: Layout;
    rowSizesMap: Record<number, Layout>;
};
export declare function usePanelSizeManager(layout: SerializedPanelLayout | undefined, groups: PanelRow[][], originalOnPanelDrop: (cIdx: number, rIdx: number, targetZone: PanelDropZone) => void): {
    colSizes: Layout;
    setColSizes: import("react").Dispatch<import("react").SetStateAction<Layout>>;
    rowSizesMap: Record<number, Layout>;
    setRowSizesMap: import("react").Dispatch<import("react").SetStateAction<Record<number, Layout>>>;
    onPanelDrop: (cIdx: number, rIdx: number, dropZone: PanelDropZone) => void;
    updateFromLayout: (layout: SerializedPanelLayout) => void;
};
