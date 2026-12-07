import { type ReactNode } from 'react';
export type TabFadeMode = boolean | 'always' | 'right' | 'overflow-right';
export declare function PanelTabOverflow({ mode, children }: {
    mode?: TabFadeMode;
    children: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
