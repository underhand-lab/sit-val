import React, { MouseEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Box, Button, Div, H1 } from "@shared/bridges/UIBridge";
import vars from "@shared/components/ui-brick/variables";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  style?: any;
  surfaceColor?: string;
  action?: { label: string; onClick: () => void };
}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  style,
  surfaceColor,
  action,
}) => {
  if (!isOpen) return null;
  const rootBody = document.body;
  if (!rootBody) return null;

  return createPortal(
    <Div
      className="panel"
      style={{ ...overlayStyle, fontFamily: vars.font }}
      onClick={onClose}
    >
      <Box
        className="pop-up container"
        style={{
          ...modalStyle,
          backgroundColor: surfaceColor || 'var(--panel-background)',
          color: 'var(--panel-text)',
          ...style,
        }}
        onClick={(e: MouseEvent) => e.stopPropagation()}
      >
        {title && <Div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <H1>{title}</H1>
        </Div>}
        <Div style={{ padding: 0, flex: "1 1 auto", minHeight: 0, width: "100%", boxSizing: "border-box" }}>{children}</Div>
        <Div style={{ display: "flex", justifyContent: action ? "space-between" : "center", alignItems: "center", gap: "10px", flexShrink: 0, marginTop: action ? "20px" : 0 }}>
          {action && <Button onClick={action.onClick} style={getGlassButtonStyle()}>{action.label}</Button>}
          <Button onClick={onClose} style={getGlassButtonStyle()}>닫기</Button>
        </Div>
      </Box>
    </Div>,
    rootBody,
  );
};

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 100,
  backgroundColor: "rgba(0, 0, 0, 0.72)",
  backdropFilter: "blur(3px)",
  WebkitBackdropFilter: "blur(3px)",
};

const modalStyle: React.CSSProperties = {
  maxWidth: "500px",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
  borderRadius: "10px",
  border: "1px solid rgba(255, 255, 255, 0.14)",
  boxShadow: "0 18px 48px rgba(0, 0, 0, 0.45)",
};

const getGlassButtonStyle = (): React.CSSProperties => ({
  color: 'var(--panel-text)',
  backgroundColor: 'color-mix(in srgb, var(--panel-surface) 72%, transparent)',
  border: '1px solid color-mix(in srgb, var(--panel-text) 18%, transparent)',
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
});

export default Modal;
