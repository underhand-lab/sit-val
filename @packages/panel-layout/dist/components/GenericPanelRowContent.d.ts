import { GenericPanelLayoutProps } from './GenericPanelLayout';
import { useGenericPanelLayout } from '../hooks/useGenericPanelLayout';
interface GenericPanelRowContentProps<T> {
    cIdx: number;
    rIdx: number;
    row: {
        id: string;
        tabs: string[];
    };
    layout: ReturnType<typeof useGenericPanelLayout<T>>;
    externalProps: GenericPanelLayoutProps<T>;
}
/**
 * 개별 패널(로우)의 내부 콘텐츠(탭 그룹 및 라이프사이클)를 담당하는 컴포넌트
 */
export declare function GenericPanelRowContent<T>({ cIdx, rIdx, row, layout, externalProps, }: GenericPanelRowContentProps<T>): import("react/jsx-runtime").JSX.Element;
export {};
