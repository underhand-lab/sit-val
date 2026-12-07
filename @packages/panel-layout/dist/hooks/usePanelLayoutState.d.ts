import { type DragEvent } from 'react';
import { PanelRow } from './usePanelGroups';
export type PanelDropZone = 'top' | 'bottom' | 'left' | 'right' | 'center';
export type PanelDropPoint = {
    element: Element;
    clientX: number;
    clientY: number;
    tabBar?: Element;
};
export declare function nativePanelDropPoint(event: DragEvent, zone?: 'center'): PanelDropPoint;
export declare function usePanelLayoutState<T extends {
    id: string;
}>(items: T[], onReorderItems?: (newItems: T[]) => void, maxColumns?: number, maxRows?: number, layout?: any): {
    groups: PanelRow[][];
    itemsMap: Record<string, T>;
    activeTabMap: Record<string, string>;
    setActiveTabMap: import("react").Dispatch<import("react").SetStateAction<Record<string, string>>>;
    setDraggedPos: (position: NonNullable<{
        cIdx: number;
        rIdx: number;
        iIdx: number;
    } | null>) => void;
    getPanelDropZone: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: "center") => PanelDropZone | null;
    dragOverPos: {
        cIdx: number;
        rIdx: number;
    } | null;
    dropZone: PanelDropZone | null;
    tabInsertion: {
        cIdx: number;
        rIdx: number;
        slot: number;
    } | null;
    commitTabReorder: (cIdx: number, rIdx: number, point: PanelDropPoint) => boolean;
    lastInteractedItemId: import("react").RefObject<string | null>;
    previewPanelDrop: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: "center") => void;
    onPanelDragOver: (cIdx: number, rIdx: number, event: DragEvent, zone?: "center") => void;
    onPanelDrop: (cIdx: number, rIdx: number, targetZone: PanelDropZone) => void;
    onPanelDragLeave: () => void;
    handleDragEnd: () => void;
    setGroups: import("react").Dispatch<import("react").SetStateAction<PanelRow[][]>>;
};
