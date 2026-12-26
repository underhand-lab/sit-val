import React, { Suspense, lazy } from "react";
import { HashRouter as Router, Route, Routes } from "react-router-dom";
import Navigation from "@front/apps/common/components/Navigation";
import { StatusMessage } from "@front/apps/common/components/StatusMessage";
import LoginModal from "@front/apps/features/auth/components/LoginModal";
import { RecentViewRecorder } from "@front/apps/features/recent/RecentViewRecorder";

const HomePage = lazy(() => import("@front/apps/pages/HomePage"));
const PlayerPage = lazy(() => import("@front/apps/pages/PlayerPage"));
const LeaguePage = lazy(() => import("@front/apps/pages/LeaguePage"));
const TeamPage = lazy(() => import("@front/apps/pages/TeamPage"));
const LineupPage = lazy(() => import("@front/apps/pages/LineupPage"));
const AccountPage = lazy(() => import("@front/apps/pages/AccountPage"));

export default function AppShell(): React.JSX.Element {
  return (
    <Router future={{ v7_startTransition: true }}>
      <div
        className="app-shell"
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          background: "var(--panel-background)",
          color: "var(--panel-text)",
        } as React.CSSProperties}
      >
        <Navigation />
        <LoginModal />
        <RecentViewRecorder />

        <Suspense
          fallback={
            <StatusMessage
              isDelayed
              title="페이지를 불러오는 중..."
              description="필요한 화면 모듈을 준비하고 있습니다."
            />
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/player" element={<PlayerPage />} />
            <Route path="/league" element={<LeaguePage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/lineup" element={<LineupPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </Suspense>
      </div>
    </Router>
  );
}
