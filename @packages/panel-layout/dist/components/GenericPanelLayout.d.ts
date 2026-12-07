import React from 'react';
import '../panel-layout.css';
import { GenericPanelLayoutHandle, LayoutItem, PanelLayout, SerializedPanelLayout } from '../hooks/useGenericPanelLayout';
import type { TabFadeMode } from './PanelTabOverflow';
export type { GenericPanelLayoutHandle, LayoutItem, PanelLayout, SerializedPanelLayout };
export interface GenericPanelLayoutProps<T> {
    items: T[];
    resizeLocked?: boolean;
    controlLabels?: {
        close: string;
        add: string;
    };
    style?: React.CSSProperties;
    renderItem: (item: T, id: string, // 내부에서 발급한 ID를 외부로 전달
    handlers: {
        onDragStart: () => void;
        onDragEnd: () => void;
    }) => React.ReactNode;
    scrollableItem?: (item: T) => boolean;
    renderTabLabel?: (item: T, isActive: boolean, id: string) => React.ReactNode;
    onItemInit?: (item: T, id: string) => void;
    onItemCleanup?: (item: T, id: string) => void;
    getItemDeps?: (item: T, id: string) => any[];
    onRemoveItem?: (item: T, id: string) => void;
    onReorderItems?: (newItems: T[]) => void;
    onAddItem?: () => Promise<T | undefined>;
    addButtonStyle?: React.CSSProperties;
    fadeOverflowTabs?: TabFadeMode;
    emptyPlaceholder?: React.ReactNode;
    labels?: {
        toVertical: string;
        toHorizontal: string;
    };
    maxColumns?: number;
    maxRows?: number;
    layout?: SerializedPanelLayout;
    onLayoutChange?: (layoutJson: PanelLayout<T>) => void;
    onLayoutChangeEnd?: (layoutJson: PanelLayout<T>) => void;
}
export declare const GenericPanelLayout: <T>(props: GenericPanelLayoutProps<T> & {
    ref?: React.Ref<GenericPanelLayoutHandle<T>>;
}) => React.ReactElement;
