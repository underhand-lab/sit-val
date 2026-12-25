import React, {
  useRef,
  useCallback,
  memo,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button, Div, vars } from "@shared/bridges/UIBridge";
import {
  GenericPanelLayout,
  type PanelLayout,
  type SerializedPanelLayout,
  type GenericPanelLayoutHandle,
} from "@underhand-lab/panel-layout";
import "@underhand-lab/panel-layout/style.css";
import { useVisualizerAddSheet } from "../hooks/useVisualizerAddSheet";
import { useVisualizerToolsAndLayout } from "../hooks/useVisualizerToolsAndLayout";
import { useOpenTool } from "../hooks/useOpenTool";
import { useStablePanelItems } from "../hooks/useStablePanelItems";
import { useDocumentTransition } from "../hooks/useDocumentTransition";
import { StatusMessage } from "../../../common/components/StatusMessage";
import { AnalysisToolDropdown } from "./AnalysisToolDropdown";

interface VisualizerListProps {
  tools: Array<{
    id?: string;
    type: string;
    name: string;
    Component: React.ComponentType<any>;
    props?: Record<string, any>;
  }>;
  data: any;
  toolOptions?: Array<{
    type: string;
    name: string;
    Component: React.ComponentType<any>;
    props?: Record<string, any>;
  }>;
  onAddTool?: (option: {
    type: string;
    name: string;
    Component: React.ComponentType<any>;
    props?: Record<string, any>;
  }) => void;
  storageKey?: string;
  isToolMenuOpen?: boolean;
  setIsToolMenuOpen?: (val: boolean) => void;
  onLayoutChange?: (layout: SerializedPanelLayout) => void;
  onToolsSync?: (tools: VisualizerListProps["tools"]) => void;
  commonItemProps?: Record<string, any>;
  /** 탭은 그대로 두고 분석 영역에만 불러오는 중임을 표시한다. */
  isLoading?: boolean;
  /** 화면에 표시한 대상. 바뀌면 글자를 지웠다가 새 값을 나타낸다. */
  documentId?: string;
  /** 새 분석 결과를 계산하는 중 */
  isPending?: boolean;
  /** 화면을 열 때 먼저 보여줄 도구의 type. 없으면 마지막에 본 탭을 연다. */
  openToolType?: string;
}

export const VisualizerList: React.FC<VisualizerListProps> = memo(
  ({
    tools,
    data,
    toolOptions,
    onAddTool,
    storageKey,
    onLayoutChange,
    onToolsSync,
    commonItemProps,
    isLoading = false,
    documentId = "",
    isPending = false,
    openToolType,
  }) => {
    const [themeRevision, setThemeRevision] = useState(0);
    const resolveRef = useRef<((value: any) => void) | null>(null);
    const layoutRef = useRef<GenericPanelLayoutHandle<any>>(null);
    const visualizerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const updateTheme = () => setThemeRevision((revision) => revision + 1);
      window.addEventListener("app-theme-change", updateTheme);
      return () => window.removeEventListener("app-theme-change", updateTheme);
    }, []);

    const {
      openPanelId,
      isAddSheetOpen,
      handleClickCapture,
      handleAddItem,
      handleSelectToolOption,
    } = useVisualizerAddSheet({
      toolOptions,
      onAddTool,
      resolveRef,
    });

    const {
      reconciledTools,
      isLayoutReady,
      handleLayoutChange,
      layoutToInject,
    } = useVisualizerToolsAndLayout({
      tools,
      toolOptions,
      storageKey,
      onLayoutChange,
      onToolsSync,
      resolveRef,
    });

    const trackLayout = useOpenTool(layoutRef, openToolType, isLayoutReady);
    const syncLayout = useCallback((layout: PanelLayout<any>) => {
      handleLayoutChange(layout);
      trackLayout(layout);
    }, [handleLayoutChange, trackLayout]);

    const view = useMemo(() => ({ data, commonItemProps }), [commonItemProps, data]);
    const { shown, phase } = useDocumentTransition({ documentId, view, isLoading, isPending });

    const latestTools = isLayoutReady ? tools : reconciledTools;
    const panelItems = useStablePanelItems(latestTools);

    const renderItem = useCallback(
      (item: any, _id: string, _handlers: any) => {
        const tool = latestTools.find(({ id }) => id && id === item.id) ?? item;
        const Component = tool.Component;
        if (!Component) return null;
        // 편집 도구는 현재 값을 직접 다루므로 이전 화면을 남기지 않는다.
        const toolView = tool.liveProps ? (isLoading ? null : view) : shown;
        if (!toolView) return <StatusMessage title="불러오는 중..." isDelayed />;

        const type = typeof Component;
        const isReactElement =
          React.isValidElement(Component) ||
          (type === "object" &&
            Component !== null &&
            (Component as any).$$typeof?.toString().includes("react.element"));

        if (isReactElement) {
          return (
            <Div
              style={{
                width: "100%",
                height: "100%",
                overflowY: "auto",
                scrollbarGutter: "stable",
                backgroundColor: vars.box,
                padding: "24px",
                boxSizing: "border-box",
              }}
            >
              {Component}
            </Div>
          );
        }

        const isComponentType =
          type === "function" ||
          type === "string" ||
          (type === "object" &&
            Component !== null &&
            (Component as any).$$typeof);

        if (isComponentType) {
          const ActiveComponent = Component as React.ComponentType<any>;
          return (
            <Div
              className="analysis-view"
              data-phase={tool.liveProps ? undefined : phase}
              style={{
                width: "100%",
                height: "100%",
                overflowY: "auto",
                scrollbarGutter: "stable",
                backgroundColor: vars.box,
                padding: "24px",
                boxSizing: "border-box",
              }}
            >
              <ActiveComponent
                data={toolView.data}
                {...(tool.props || {})}
                {...toolView.commonItemProps}
                {...tool.liveProps}
              />
            </Div>
          );
        }

        return (
          <Div
            style={{ color: vars.text, textAlign: "center", padding: "24px" }}
          >
            오류: 유효하지 않은 분석 도구 컴포넌트 형식입니다.
          </Div>
        );
      },
      [isLoading, latestTools, phase, shown, view],
    );

    const renderTabLabel = useCallback(
      (tool: any, isActive: boolean, _id: string) => {
        return (
          <span
            style={{
              fontSize: "14px",
              color: vars.text,
              fontWeight: isActive ? "bold" : "normal",
            }}
          >
            {tool.name}
          </span>
        );
      },
      [],
    );

    const emptyPlaceholder = (
      <Div
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: vars.text,
          flexDirection: "column",
          gap: "10px",
          padding: "24px",
        }}
      >
        <p>표시할 분석 도구가 없습니다.</p>
        <p style={{ fontSize: "12px" }}>
          상단에서 도구를 추가하여 분석을 시작하세요.
        </p>
      </Div>
    );

    return (
      <>
        <Div
          ref={visualizerRef}
          onClickCapture={handleClickCapture}
          data-theme-revision={themeRevision}
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            overflow: "hidden",
            position: "relative",
            height: "100%",
            boxSizing: "border-box",
          }}
        >
          <GenericPanelLayout
            ref={layoutRef}
            // 중요: 초기화 전에는 스토리지에서 복구된 도구(ID 일치 보장)를 사용하고,
            // 동기화가 완료되면 부모의 최신 tools 상태를 사용합니다.
            items={panelItems}
            renderItem={renderItem}
            renderTabLabel={renderTabLabel}
            onRemoveItem={(tool) => {
              onToolsSync?.(tools.filter((t) => t !== tool && (!t.id || t.id !== tool.id)));
            }}
            onAddItem={toolOptions && onAddTool ? handleAddItem : undefined}
            addButtonOpen={(panelId) => openPanelId === panelId}
            emptyPlaceholder={emptyPlaceholder}
            // 중요: 이미 초기화가 끝났다면 layout prop을 undefined로 전달하여
            // 엔진이 내부 상태(현재 배치)를 유지하도록 합니다.
            layout={layoutToInject}
            onLayoutChange={syncLayout}
          />
          {toolOptions && isAddSheetOpen && (
            <AnalysisToolDropdown
              options={toolOptions}
              onSelect={handleSelectToolOption}
              panelId={openPanelId!}
              containerRef={visualizerRef}
            />
          )}
        </Div>
      </>
    );
  },
);
