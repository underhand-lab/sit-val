import React, { useLayoutEffect, useState } from "react";
import { Button, Div, vars } from "@shared/bridges/UIBridge";

interface AnalysisToolOption {
  type: string;
  name: string;
  Component: React.ComponentType<any>;
  props?: Record<string, any>;
}

interface AnalysisToolDropdownProps {
  options: AnalysisToolOption[];
  onSelect: (option: AnalysisToolOption) => void;
  panelId: string;
  containerRef: React.RefObject<HTMLDivElement>;
}

export const AnalysisToolDropdown: React.FC<AnalysisToolDropdownProps> = ({ options, onSelect, panelId, containerRef }) => {
  const [anchor, setAnchor] = useState({ top: 32, right: 0, joinWidth: 0 });

  useLayoutEffect(() => {
    const [column, row] = panelId.split(":");
    const panel = containerRef.current?.querySelector<HTMLElement>(`[data-panel-column="${column}"][data-panel-row="${row}"]`);
    const tabBar = panel?.querySelector<HTMLElement>("[data-panel-tab-bar]");
    const button = tabBar?.querySelector<HTMLElement>(":scope > .panel-layout-icon-button:last-child");
    if (!containerRef.current || !tabBar || !button) return;
    const parent = containerRef.current.getBoundingClientRect();
    const target = tabBar.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(button).getPropertyValue("--panel-corner-radius")) || 0;
    setAnchor({
      top: target.bottom - parent.top - 1,
      right: parent.right - target.right,
      joinWidth: button.classList.contains("panel-layout-add-open")
        ? target.right - button.getBoundingClientRect().left + radius
        : 0,
    });
  }, [containerRef, panelId]);

  return (
    <Div role="menu" style={{
      position: "absolute", top: anchor.top, right: anchor.right, zIndex: 1000,
      width: "min(187px, calc(100vw - 32px))", padding: "10px", boxSizing: "border-box",
      backgroundColor: "var(--panel-box, #fff)", color: vars.text,
      backgroundImage: `linear-gradient(to left, transparent ${anchor.joinWidth}px, ${vars.surface} ${anchor.joinWidth}px)`,
      backgroundOrigin: "border-box",
      backgroundSize: "100% 1px",
      backgroundRepeat: "no-repeat",
      animation: "analysis-tool-dropdown-in 180ms ease both",
      border: `1px solid ${vars.surface}`, borderTopColor: "transparent", borderRadius: "10px 0 8px 8px",
    }}>
      <style>{`@keyframes analysis-tool-dropdown-in {
        from { clip-path: inset(0 0 calc(100% - 1px) 0); }
        to { clip-path: inset(0); }
      }`}</style>
      <Div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        {options.map((option) => (
          <Button key={option.type} role="menuitem" onClick={() => onSelect(option)} style={{
            width: "100%", textAlign: "left", justifyContent: "flex-start",
            backgroundColor: "transparent", boxShadow: "none", border: "none", borderRadius: "4px",
          }}>{option.name}</Button>
        ))}
      </Div>
    </Div>
  );
};
