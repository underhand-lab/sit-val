import React from "react";
import { Button, Div } from "@shared/bridges/UIBridge";
import { useNavigate } from "react-router-dom";
import { CREATE_OPTIONS } from "../common/createOptions";
import { RecentViews } from "../features/recent/RecentViews";

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", alignItems: "safe center", justifyContent: "center", padding: "32px 20px 20vh", boxSizing: "border-box" }}>
      <Div style={{ width: "100%", maxWidth: "720px", textAlign: "center" }}>
        <h1 style={{ color: 'var(--panel-text)', fontSize: "clamp(28px, 6vw, 44px)", lineHeight: 1.2, margin: "0 0 32px" }}>무엇을 분석할까요?</h1>
        <RecentViews />
        <Div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px" }}>
          {CREATE_OPTIONS.map(({ name, to }) => <Button key={to} onClick={() => navigate(to)} style={{ margin: 0 }}>+ {name}</Button>)}
        </Div>
      </Div>
    </Div>
  );
};

export default HomePage;
