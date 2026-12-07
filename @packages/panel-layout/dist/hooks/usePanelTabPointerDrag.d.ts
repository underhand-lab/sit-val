import { type PointerEvent } from 'react';
import type { PanelDropPoint } from './usePanelLayoutState';
interface TabPointerDragOptions {
    setDraggedPos: (position: {
        cIdx: number;
        rIdx: number;
        iIdx: number;
    }) => void;
    previewPanelDrop: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: 'center') => void;
    commitPanelDrop: (cIdx: number, rIdx: number, point: PanelDropPoint, zone?: 'center') => void;
    onPanelDragLeave: () => void;
    handleDragEnd: () => void;
}
export declare function usePanelTabPointerDrag(options: TabPointerDragOptions): {
    onPointerDownCapture(event: PointerEvent<HTMLDivElement>): void;
    onPointerMoveCapture(event: PointerEvent<HTMLDivElement>): void;
    onPointerUpCapture(event: PointerEvent<HTMLDivElement>): void;
    onPointerCancelCapture: (event: PointerEvent) => void;
    onLostPointerCapture: (event: PointerEvent) => void;
    onDragStartCapture(event: React.DragEvent): void;
    onClickCapture(event: React.MouseEvent): void;
};
export {};
