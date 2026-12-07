import { LayoutItem } from './useGenericPanelLayout';
export declare function usePanelRegistry<T>(items: T[], onRemoveItem?: (item: T, id: string) => void, onReorderItems?: (newItems: T[]) => void): {
    wrappedItems: LayoutItem<T>[];
    idRegistry: import("react").RefObject<Map<T, string>>;
    newlyAddedIdRef: import("react").RefObject<string | null>;
    prevItemsRef: import("react").RefObject<T[]>;
    handleRemoveItem: (id: string, rowId: string, tabIds: string[], activeTabMap: Record<string, string>, setActiveTabMap: React.Dispatch<React.SetStateAction<Record<string, string>>>, getItemByInternalId: (id: string) => T | undefined) => void;
};
