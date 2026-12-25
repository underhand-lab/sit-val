import React, { useLayoutEffect, useRef, useState } from "react";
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
  const menuRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    const place = () => {
      const [column, row] = panelId.split(":");
      const tabBar = containerRef.current?.querySelector<HTMLElement>(
        `[data-panel-column="${column}"][data-panel-row="${row}"] [data-panel-tab-bar]`);
      const button = tabBar?.querySelector<HTMLElement>(":scope > .panel-layout-icon-button:last-child");
      if (!containerRef.current || !menuRef.current || !tabBar || !button) return;
      const parent = containerRef.current.getBoundingClientRect();
      const target = button.getBoundingClientRect();
      const maxLeft = tabBar.getBoundingClientRect().right - parent.left - menuRef.current.offsetWidth;
      setAnchor({ top: target.bottom - parent.top, left: Math.max(0, Math.min(target.left - parent.left, maxLeft)) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [containerRef, panelId]);

  return (
    <Div ref={menuRef} role="menu" style={{
      position: "absolute", top: anchor.top, left: anchor.left, zIndex: 1000,
      width: "min(187px, calc(100vw - 32px))", padding: "10px", boxSizing: "border-box",
      backgroundColor: "var(--panel-box, #fff)", color: vars.text,
      animation: "analysis-tool-dropdown-in 180ms ease both",
      border: `1px solid ${vars.surface}`, borderRadius: "8px",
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
