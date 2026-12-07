import React from 'react';
import { type PanelDropPoint } from './usePanelLayoutState';
/** 레이아웃 시스템 내부에서 아이템 관리를 위해 사용하는 래퍼 타입 */
export interface LayoutItem<T> {
    id: string;
    data: T;
}
/** 외부에서 레이아웃 내부의 상태를 조회하기 위한 핸들 */
export interface GenericPanelLayoutHandle<T> {
    getInternalId: (item: T) => string | undefined;
    activateItem?: (id: string) => void;
    placeItemInLastPanel?: (item: T) => void;
}
/** 저장소에 기록되는 직렬화된 레이아웃 행 정보 */
export interface SerializedPanelRow {
    id: string;
    width: number;
    height: number;
    tabs: string[];
}
/** 저장소에 기록되는 전체 레이아웃 정보 */
export interface SerializedPanelLayout {
    groups: SerializedPanelRow[][];
    activeTabMap: Record<string, string>;
    panelTypes: Record<string, string>;
}
/** 런타임에서 데이터(T)를 포함하는 레이아웃 구조 */
export interface PanelLayout<T> {
    groups: {
        id: string;
        width: number;
        height: number;
        tabs: LayoutItem<T>[];
    }[][];
    activeTabMap: Record<string, string>;
}
export interface UseGenericPanelLayoutProps<T> {
    items: T[];
    onRemoveItem?: (item: T, id: string) => void;
    onReorderItems?: (newItems: T[]) => void;
    layout?: SerializedPanelLayout;
    onLayoutChange?: (layoutJson: PanelLayout<T>) => void;
    onLayoutChangeEnd?: (layoutJson: PanelLayout<T>) => void;
    maxColumns?: number;
    maxRows?: number;
}
export declare function useGenericPanelLayout<T>({ items, onRemoveItem, onReorderItems, layout, onLayoutChange, onLayoutChangeEnd, maxColumns, maxRows, }: UseGenericPanelLayoutProps<T>, ref: React.ForwardedRef<GenericPanelLayoutHandle<T>>): {
    rememberPanel: (rowId: string) => void;
    placeAddedItem: (item: T, rowId: string, afterId?: string) => void;
    commitPanelDrop: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: "center") => void;
    onPanelDrop: (cIdx: number, rIdx: number, event: React.DragEvent, zone?: "center") => void;
    colSizes: import("react-resizable-panels").Layout;
    setColSizes: React.Dispatch<React.SetStateAction<import("react-resizable-panels").Layout>>;
    rowSizesMap: Record<number, import("react-resizable-panels").Layout>;
    setRowSizesMap: React.Dispatch<React.SetStateAction<Record<number, import("react-resizable-panels").Layout>>>;
    isColChanged: boolean;
    isRowChanged: boolean;
    lastStructureRef: React.RefObject<{
        colCount: number;
        rowCounts: number[];
    }>;
    handleResizeEnd: () => void;
    handleRemoveItem: (id: string, rowId: string, tabIds: string[]) => void;
    groups: import("./usePanelGroups").PanelRow[][];
    itemsMap: Record<string, LayoutItem<T>>;
    activeTabMap: Record<string, string>;
    setActiveTabMap: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setDraggedPos: (position: {
        cIdx: number;
        rIdx: number;
        iIdx: number;
    }) => void;
    getPanelDropZone: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: "center") => import("./usePanelLayoutState").PanelDropZone | null;
    dragOverPos: {
        cIdx: number;
        rIdx: number;
    } | null;
    dropZone: import("./usePanelLayoutState").PanelDropZone | null;
    tabInsertion: {
        cIdx: number;
        rIdx: number;
        slot: number;
    } | null;
    commitTabReorder: (cIdx: number, rIdx: number, point: PanelDropPoint) => boolean;
    lastInteractedItemId: React.RefObject<string | null>;
    previewPanelDrop: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: "center") => void;
    onPanelDragOver: (cIdx: number, rIdx: number, event: React.DragEvent, zone?: "center") => void;
    onPanelDragLeave: () => void;
    handleDragEnd: () => void;
    setGroups: React.Dispatch<React.SetStateAction<import("./usePanelGroups").PanelRow[][]>>;
};
