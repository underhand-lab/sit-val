export interface PanelRow {
    id: string;
    tabs: string[];
}
export declare const generateId: () => string;
export declare function usePanelGroups<T extends {
    id: string;
}>(items: T[], onReorderItems?: (newItems: T[]) => void, layout?: any): {
    groups: PanelRow[][];
    itemsMap: Record<string, T>;
    activeTabMap: Record<string, string>;
    setActiveTabMap: import("react").Dispatch<import("react").SetStateAction<Record<string, string>>>;
    handleDropLogic: (draggedPos: {
        cIdx: number;
        rIdx: number;
        iIdx: number;
    }, target: {
        cIdx: number;
        rIdx: number;
    }, dropZone: "top" | "bottom" | "left" | "right" | "center", insertionIndex?: number) => void;
    setGroups: import("react").Dispatch<import("react").SetStateAction<PanelRow[][]>>;
};
