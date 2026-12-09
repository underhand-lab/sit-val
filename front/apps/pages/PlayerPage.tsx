import { AnalysisSearch } from '../common/components/AnalysisSearch';
import { PageHeader } from '../common/components/PageHeader';
import { Div } from '@shared/bridges/UIBridge';
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PlayerBattingVisualizer from '../features/player/components/PlayerBattingVisualizer';
import { usePlayerPageModel } from './hooks/usePlayerPageModel';
import PlayerInfoPage from './player/PlayerInfoPage';
import PlayerSearchPage from './player/PlayerSearchPage';
import { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
  { type: 'player-batting', name: '타격 지표', Component: PlayerBattingVisualizer },
];

const PlayerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isSearchOpen, setIsSearchOpen] = useState(!searchParams.has('id'));
  const id = searchParams.get('id') || undefined;
  const pageId = id || 'new';
  const model = usePlayerPageModel(pageId, searchParams.get('from'), TOOL_OPTIONS);

  const fallback = model.isLoading ? '불러오는 중...' : pageId !== 'new' && !model.playerYearlyStats ? '404 - 선수를 찾을 수 없습니다.' : null;

  return (<>
    <AnalysisSearch open={isSearchOpen} onClose={() => setIsSearchOpen(false)} path="/player" SearchPage={PlayerSearchPage} />
    {fallback ? <>
      <PageHeader title="선수" subTitle="" loading={false} error="" onSearch={() => setIsSearchOpen(true)} />
      <Div style={{ padding: '40px' }}>{fallback}</Div>
    </> : (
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
    )}
  </>);
};

export default PlayerPage;
