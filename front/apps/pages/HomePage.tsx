import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Div, Modal } from "@shared/bridges/UIBridge";

type AnalysisType = "player" | "league" | "lineup";

const analysisOptions: Array<{ type: AnalysisType; label: string; description: string }> = [
  { type: "player", label: "선수 분석", description: "선수를 찾아 타격 및 주루 지표를 살펴봅니다." },
  { type: "league", label: "리그 분석", description: "리그를 선택해 시즌 흐름과 주요 지표를 봅니다." },
  { type: "lineup", label: "라인업 분석", description: "라인업을 찾아 타순별 결과를 비교합니다." },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const openSearch = (type: AnalysisType) => {
    setIsSearchOpen(false);
    navigate(`/${type}`);
  };

  return (
    <Div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", alignItems: "safe center", justifyContent: "center", padding: "32px 20px", boxSizing: "border-box" }}>
      <Div style={{ width: "100%", maxWidth: "720px", textAlign: "center" }}>
        <h1 style={{ color: 'var(--panel-text)', fontSize: "clamp(28px, 6vw, 44px)", lineHeight: 1.2, margin: "0 0 12px" }}>무엇을 분석할까요?</h1>
        <p style={{ color: 'var(--panel-text)', opacity: 0.65, margin: "0 0 32px" }}>분석할 대상을 선택하고 검색을 시작하세요.</p>
        <Button onClick={() => setIsSearchOpen(true)} style={{ minWidth: "220px", padding: "14px 24px", fontSize: "16px" }}>
          분석 대상 검색
        </Button>
      </Div>

      <Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} title="분석 유형 선택">
        <Div style={{ minWidth: "min(360px, 70vw)", display: "flex", flexDirection: "column", gap: "8px" }}>
          {analysisOptions.map(({ type, label, description }) => (
            <Box key={type} style={{ padding: "12px 14px", backgroundColor: 'var(--panel-background)', color: 'var(--panel-text)', textAlign: "left" }}>
              <Button onClick={() => openSearch(type)} style={{ width: "100%", textAlign: "left", margin: 0, padding: "8px 10px" }}>
                <span style={{ display: "block", fontSize: "15px", fontWeight: 600 }}>{label}</span>
                <span style={{ display: "block", fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>{description}</span>
              </Button>
            </Box>
          ))}
        </Div>
      </Modal>
    </Div>
  );
};

export default HomePage;
