import React, { Suspense, lazy } from "react";
import { HashRouter as Router, Route, Routes } from "react-router-dom";
import Navigation from "@front/apps/common/components/Navigation";
import { StatusMessage } from "@front/apps/common/components/StatusMessage";
import LoginModal from "@front/apps/features/auth/components/LoginModal";
import { vars } from "@shared/bridges/UIBridge";

const HomePage = lazy(() => import("@front/apps/pages/HomePage"));
const PlayerPage = lazy(() => import("@front/apps/pages/PlayerPage"));
const LeaguePage = lazy(() => import("@front/apps/pages/LeaguePage"));
const LineupPage = lazy(() => import("@front/apps/pages/LineupPage"));
const AccountPage = lazy(() => import("@front/apps/pages/AccountPage"));

export default function AppShell(): React.JSX.Element {
  return (
    <Router>
      <div
        className="app-shell"
        style={{
          minHeight: "100vh",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          background: vars.background,
          "--panel-background": vars.background,
          "--panel-border": vars.surface,
          "--panel-surface": vars.surface,
          "--panel-box": vars.box,
          "--panel-text": vars.text,
          "--panel-primary": vars.primary,
          "--panel-font": vars.font,
        } as React.CSSProperties}
      >
        <Navigation />
        <LoginModal />

        <Suspense
          fallback={
            <StatusMessage
              title="페이지를 불러오는 중..."
              description="필요한 화면 모듈을 준비하고 있습니다."
            />
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/player/:id?" element={<PlayerPage />} />
            <Route path="/league/:id?" element={<LeaguePage />} />
            <Route path="/lineup/:id?" element={<LineupPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </Suspense>
      </div>
    </Router>
  );
}
