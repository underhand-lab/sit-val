import { type Dispatch, type SetStateAction } from 'react';
import type { LayoutItem } from './useGenericPanelLayout';
import type { PanelRow } from './usePanelGroups';
export declare function useAddedPanelPlacement<T>(items: LayoutItem<T>[], groups: PanelRow[][], setGroups: Dispatch<SetStateAction<PanelRow[][]>>, selectTabs: Dispatch<SetStateAction<Record<string, string>>>, reorder: (items: LayoutItem<T>[]) => void): (item: T, rowId: string, afterId?: string) => void;
