import React from 'react';
import { usePanelTabLeftOffset } from '../hooks/usePanelTabLeftOffset';
import { panelTokens as uiTokens, panelColors as vars } from '../theme';
import { PanelTabOverflow, type TabFadeMode } from './PanelTabOverflow';

const Div = 'div';

export interface PanelGroupProps<T> {
  labels: { close: string; add: string };
  cIdx: number;
  rIdx: number;
  group: string[];
  itemsMap: Record<string, T>;
  activeTabId: string;
  scrollable?: boolean;
  onSelectTab: (id: string) => void;
  onInteract?: () => void;
  onAddItem?: (panelId: string) => void;
  addButtonStyle?: React.CSSProperties;
  addButtonOpen?: boolean;
  fadeOverflowTabs?: TabFadeMode;
  onRemoveItem: (id: string) => void;
  renderItem: (item: T, handlers: any) => React.ReactNode;
  renderTabLabel?: (item: T, isActive: boolean) => React.ReactNode;
  dragOverPos: { cIdx: number; rIdx: number } | null;
  insertionSlot?: number;
  dropZone: string | null; // This is still needed for overlay logic
  onPanelDragOver: (
    cIdx: number,
    rIdx: number,
    e: React.DragEvent,
    zone?: "center",
  ) => void;
  onPanelDrop: (cIdx: number, rIdx: number, event: React.DragEvent, zone?: "center") => void;
  onPanelDragLeave: () => void;
  onTabDragStart: (iIdx: number, e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function PanelGroup<T>({
  labels,
  cIdx,
  rIdx,
  group,
  itemsMap,
  activeTabId,
  scrollable,
  onSelectTab,
  onInteract,
  onAddItem,
  addButtonStyle,
  addButtonOpen = false,
  fadeOverflowTabs,
  onRemoveItem,
  renderItem,
  renderTabLabel,
  dragOverPos,
  dropZone,
  insertionSlot,
  onPanelDragOver,
  onPanelDrop,
  onPanelDragLeave,
  onTabDragStart,
  onDragEnd,
}: PanelGroupProps<T>) {
  const { panelRef, tabListRef } = usePanelTabLeftOffset();
  const handleDrop = (event: React.DragEvent, zone?: "center") => {
    event.preventDefault();
    event.stopPropagation();
    onPanelDrop(cIdx, rIdx, event, zone);
  };

  return (
    <Div
      ref={panelRef}
      data-panel-column={cIdx}
      data-panel-row={rIdx}
      onClickCapture={onInteract}
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        backgroundColor: vars.background,
        '--panel-corner-radius': `${uiTokens.radius.md}px`,
        borderRadius: "var(--panel-corner-radius)",
        overflow: "hidden",
        position: "relative",
        minWidth: 0,
        minHeight: 0,
        boxSizing: "border-box",
        touchAction: scrollable ? "auto" : "none",
      } as React.CSSProperties}
      onDragEnter={(e) => e.preventDefault()} // 드롭 타겟 활성화를 위해 필요
      onDragOver={(e) => {
        e.preventDefault(); // 드롭 대상임을 브라우저 및 폴리필에 명시적으로 알림
        onPanelDragOver(cIdx, rIdx, e);
      }}
      onDrop={handleDrop}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          onPanelDragLeave();
        }
      }}
    >
      {/* Tab Bar: 탭 영역 드래그 시 stopPropagation으로 'center' 드롭 유도 */}
      <Div
        data-panel-tab-bar
        style={{
          display: "flex",
          backgroundColor: vars.background,
          zIndex: 100,
          minHeight: "32px",
          flexDirection: "row",
          WebkitTapHighlightColor: "transparent", // 모바일 터치 하이라이트 제거
          touchAction: "none",
          WebkitUserSelect: "none",
        }}
        onDrop={(event) => handleDrop(event, "center")}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onPanelDragOver(cIdx, rIdx, e, "center");
        }}
      >
        {/* Scrollable Tab List */}
        <PanelTabOverflow mode={fadeOverflowTabs}>
        <Div
          ref={tabListRef}
          data-panel-tab-list
          style={{
            display: "flex",
            overflowX: "auto",
            overflowY: "hidden",
            flex: 1,
            width: 0,
            minWidth: 0,
            scrollbarWidth: "none",
            flexDirection: "row",
            WebkitOverflowScrolling: "touch", // iOS 부드러운 스크롤
            touchAction: "pan-x",
            WebkitUserSelect: "none",
          }}
        >
          {group.map((id, iIdx) => {
            const item = itemsMap[id];
            // itemsMap이 갱신되었지만 groups가 아직 정리되지 않은 타이밍에
            // item이 undefined인 경우 해당 탭을 렌더링하지 않아 깜빡임 방지
            if (!item) return null;
            const isActive = activeTabId === id;
            return (
              <Div
                key={id}
                data-panel-tab={iIdx}
                data-tab-insertion={insertionSlot === iIdx ? 'before' :
                  insertionSlot === group.length && iIdx === group.length - 1 ? 'after' : undefined}
                data-panel-tab-active={isActive || undefined}
                draggable={true}
                onDragStart={(e) => onTabDragStart(iIdx, e)}
                onDragEnd={onDragEnd}
                onClick={() => onSelectTab(id)}
                style={{
                  cursor: "pointer",
                  display: "flex",
                  borderTopLeftRadius: "var(--panel-corner-radius)",
                  borderTopRightRadius: "var(--panel-corner-radius)",
                  minWidth: "fit-content",
                  whiteSpace: "nowrap",
                  userSelect: "none",
                  transition: "all 0.1s",
                  opacity: isActive ? 1 : 0.6,
                  WebkitUserSelect: "none",
                  touchAction: "none", // 폴리필이 터치 제스처를 캡처하여 드래그로 변환할 수 있도록 브라우저 기본 동작 차단
                }}
              >
                <Div className="panel-layout-tab-content">
                  {renderTabLabel ? (
                    renderTabLabel(item, isActive)
                  ) : (
                    <span
                      style={{
                        fontSize: "12px",
                        color: vars.text,
                        fontWeight: "bold",
                        pointerEvents: "none", // 글자 선택 방지
                        userSelect: "none",
                        WebkitUserSelect: "none",
                        msUserSelect: "none",
                        MozUserSelect: "none",
                      }}
                    >
                      {(item as any).title ?? ((item as any).name || id)}
                    </span>
                  )}
                  <Div className="panel-layout-tab-action">
                    <button
                      type="button"
                      aria-label={labels.close}
                      onClick={(e) => { e.stopPropagation(); onRemoveItem(id); }}
                      className="panel-layout-icon-button" style={{ display: 'flex', alignItems: 'center' }}
                    >
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
                        <path d="m6 6 12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </Div>
                </Div>
              </Div>
            );
          })}
        </Div>
        </PanelTabOverflow>

        {onAddItem && (
          <button
            type="button"
            aria-label={labels.add}
            onClick={(e) => { e.stopPropagation(); onAddItem(`${cIdx}:${rIdx}`); }}
            className={`panel-layout-icon-button${addButtonOpen ? ' panel-layout-add-open' : ''}`}
            style={{
              flexShrink: 0,
              padding: 0,
              justifyContent: 'center',
                borderRadius: addButtonOpen ? `${uiTokens.radius.md}px 0 0 0` : 0,
              display: 'flex',
              alignItems: 'center',
                position: 'relative',
              zIndex: addButtonOpen ? 1001 : undefined,
              color: addButtonOpen ? vars.text : undefined,
              border: addButtonOpen ? `1px solid ${vars.surface}` : '1px solid transparent',
              borderBottom: 0,
              width: 36,
              boxSizing: 'border-box',
              backgroundColor: addButtonOpen ? vars.box : 'transparent',
              transition: 'background-color 180ms ease, color 180ms ease, border-radius 180ms ease',
              ...addButtonStyle,
            }}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              style={{ transform: addButtonOpen ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'transform 180ms ease' }}>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </Div>

      {/* Content Area */}
      <Div style={{
        flex: 1,
        position: "relative",
        overflow: "hidden",
        backgroundColor: vars.box,
        borderTopLeftRadius: "var(--panel-content-left-radius)",
        borderTopRightRadius: "var(--panel-corner-radius)",
      }}>
        {group.map((id) => {
          const item = itemsMap[id];
          if (!item || activeTabId !== id) return null;
          return (
            <React.Fragment key={id}>
              {renderItem(item, {
                onDragStart: () => {},
                onDragEnd,
              })}
            </React.Fragment>
          );
        })}

        {/* Drop Overlay */}
        {dragOverPos?.cIdx === cIdx &&
          dragOverPos?.rIdx === rIdx &&
          dropZone && <DropOverlay zone={dropZone} />}
      </Div>
    </Div>
  );
}

function DropOverlay({ zone }: { zone: string }) {
  const style: React.CSSProperties = {
    position: "absolute",
    backgroundColor: vars.primary,
    opacity: 0.2,
    zIndex: 100,
    pointerEvents: "none",
    transition: "all 0.15s ease-out",
  };

  switch (zone) {
    case "left":
      return (
        <Div style={{ ...style, top: 0, left: 0, bottom: 0, width: "50%" }} />
      );
    case "right":
      return (
        <Div style={{ ...style, top: 0, right: 0, bottom: 0, width: "50%" }} />
      );
    case "top":
      return (
        <Div style={{ ...style, top: 0, left: 0, right: 0, height: "50%" }} />
      );
    case "bottom":
      return (
        <Div
          style={{ ...style, bottom: 0, left: 0, right: 0, height: "50%" }}
        />
      );
    default: // center
      return <Div style={{ ...style, top: 0, left: 0, right: 0, bottom: 0 }} />;
  }
}
