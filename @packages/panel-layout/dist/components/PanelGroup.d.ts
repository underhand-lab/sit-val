import React from 'react';
import '../assets/icon-mask.css';
import { type TabFadeMode } from './PanelTabOverflow';
export interface PanelGroupProps<T> {
    labels: {
        close: string;
        add: string;
    };
    cIdx: number;
    rIdx: number;
    group: string[];
    itemsMap: Record<string, T>;
    activeTabId: string;
    scrollable?: boolean;
    onSelectTab: (id: string) => void;
    onInteract?: () => void;
    onAddItem?: () => void;
    addButtonStyle?: React.CSSProperties;
    fadeOverflowTabs?: TabFadeMode;
    onRemoveItem: (id: string) => void;
    renderItem: (item: T, handlers: any) => React.ReactNode;
    renderTabLabel?: (item: T, isActive: boolean) => React.ReactNode;
    dragOverPos: {
        cIdx: number;
        rIdx: number;
    } | null;
    insertionSlot?: number;
    dropZone: string | null;
    onPanelDragOver: (cIdx: number, rIdx: number, e: React.DragEvent, zone?: "center") => void;
    onPanelDrop: (cIdx: number, rIdx: number, event: React.DragEvent, zone?: "center") => void;
    onPanelDragLeave: () => void;
    onTabDragStart: (iIdx: number, e: React.DragEvent) => void;
    onDragEnd: () => void;
}
export declare function PanelGroup<T>({ labels, cIdx, rIdx, group, itemsMap, activeTabId, scrollable, onSelectTab, onInteract, onAddItem, addButtonStyle, fadeOverflowTabs, onRemoveItem, renderItem, renderTabLabel, dragOverPos, dropZone, insertionSlot, onPanelDragOver, onPanelDrop, onPanelDragLeave, onTabDragStart, onDragEnd, }: PanelGroupProps<T>): import("react/jsx-runtime").JSX.Element;
