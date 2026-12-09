import { Div, Modal } from '@shared/bridges/UIBridge';
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PlayerBattingVisualizer from '../features/player/components/PlayerBattingVisualizer';
import { usePlayerPageModel } from './hooks/usePlayerPageModel';
import PlayerInfoPage from './player/PlayerInfoPage';
import PlayerSearchPage from './player/PlayerSearchPage';
import { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
  { type: 'player-batting', name: '타격 지표', Component: PlayerBattingVisualizer },
];

const PlayerPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(true);
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || undefined;
  const pageId = id || 'new';
  const model = usePlayerPageModel(pageId, searchParams.get('from'), TOOL_OPTIONS);

  if (model.isLoading) return <><Div style={{ padding: '40px' }}>불러오는 중...</Div><Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} title="" style={searchModalStyle} action={{ label: '새로 생성', onClick: () => { setIsSearchOpen(false); navigate('/player'); } }}><PlayerSearchPage onSelect={(targetId) => { setIsSearchOpen(false); navigate(`/player?id=${encodeURIComponent(targetId)}`); }} /></Modal></>;
  if (pageId !== 'new' && !model.playerYearlyStats) return <Div style={{ padding: '40px' }}>404 - 선수를 찾을 수 없습니다.</Div>;

  return (<>
    <PlayerInfoPage 
      id={pageId}
      playerName={model.playerName}
      setPlayerName={model.setPlayerName}
      playerInfo={model.playerYearlyStats}
      selectedYear={model.selectedYear}
      setSelectedYear={model.setSelectedYear}
      leagueData={model.leagueData}
      currentBatterStats={model.currentBatterStats}
      setCurrentBatterStats={model.setCurrentBatterStats}
      currentRunnerStats={model.currentRunnerStats}
      setCurrentRunnerStats={model.setCurrentRunnerStats}
      commonRunnerStats={model.commonRunnerStats}
      yearlyLeagueId={model.yearlyLeagueId}
      setYearlyLeagueId={model.setYearlyLeagueId}
      activeTools={model.activeTools}
      setActiveTools={model.setActiveTools}
      vizData={model.vizData}
			analysisError={model.analysisError}
			isAnalysisLoading={model.isAnalysisLoading}
      isToolMenuOpen={model.isToolMenuOpen}
      setIsToolMenuOpen={model.setIsToolMenuOpen}
      addTool={model.addTool}
      toolOptions={TOOL_OPTIONS}
      handleSave={model.handleSave}
      isMetaValid={model.isMetaValid}
      startInEditMode={model.isEditMode}
      onSearch={() => setIsSearchOpen(true)}
    />
    <Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} title="" style={searchModalStyle} action={{ label: '새로 생성', onClick: () => { setIsSearchOpen(false); navigate('/player'); } }}>
      <PlayerSearchPage onSelect={(targetId) => { setIsSearchOpen(false); navigate(`/player?id=${encodeURIComponent(targetId)}`); }} />
    </Modal>
  </>);
};

const searchModalStyle: React.CSSProperties = { width: 'min(380px, calc(100vw - 32px))', maxWidth: 380, height: 'min(390px, calc(100dvh - 40px))' };

export default PlayerPage;
