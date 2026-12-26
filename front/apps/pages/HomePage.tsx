import React from "react";
import { Button, Div } from "@shared/bridges/UIBridge";
import { useNavigate } from "react-router-dom";
import { CREATE_OPTIONS } from "../common/createOptions";
import { openSearch } from "../services/searchModal";

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", alignItems: "safe center", justifyContent: "center", padding: "32px 20px", boxSizing: "border-box" }}>
      <Div style={{ width: "100%", maxWidth: "720px", textAlign: "center" }}>
        <h1 style={{ color: 'var(--panel-text)', fontSize: "clamp(28px, 6vw, 44px)", lineHeight: 1.2, margin: "0 0 12px" }}>무엇을 분석할까요?</h1>
        <p style={{ color: 'var(--panel-text)', opacity: 0.65, margin: "0 0 32px" }}>리그, 팀, 선수, 라인업을 한 번에 찾을 수 있습니다.</p>
        <Button onClick={openSearch} style={{ minWidth: "220px", padding: "14px 24px", fontSize: "16px" }}>
          분석 대상 검색
        </Button>
        <Div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px", marginTop: "16px" }}>
          {CREATE_OPTIONS.map(({ label, to }) => <Button key={to} onClick={() => navigate(to)} style={{ margin: 0 }}>{label} 등록</Button>)}
        </Div>
      </Div>
    </Div>
  );
};

export default HomePage;
