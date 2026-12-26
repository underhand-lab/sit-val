import { PageHeader } from '../common/components/PageHeader';
import { Div } from '@shared/bridges/UIBridge';
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import PlayerBattingVisualizer from '../features/player/components/PlayerBattingVisualizer';
import { usePlayerPageModel } from './hooks/usePlayerPageModel';
import PlayerInfoPage from './player/PlayerInfoPage';
import { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
  { type: 'player-batting', name: '타격 지표', Component: PlayerBattingVisualizer },
];

const PlayerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || undefined;
  const pageId = id || 'new';
  const model = usePlayerPageModel(pageId, searchParams.get('from'), TOOL_OPTIONS, searchParams.get('team'));

  const fallback = !model.isLoading && pageId !== 'new' && !model.playerYearlyStats ? '404 - 선수를 찾을 수 없습니다.' : null;

  return (<>
    {fallback ? <>
      <PageHeader title="선수" subTitle="" loading={false} error="" />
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
        isTeamAverage={model.isTeamAverage}
        currentBatterStats={model.currentBatterStats}
        setCurrentBatterStats={model.setCurrentBatterStats}
        currentRunnerStats={model.currentRunnerStats}
        setCurrentRunnerStats={model.setCurrentRunnerStats}
        commonRunnerStats={model.commonRunnerStats}
        runnerStatsError={model.runnerStatsError}
        yearlyLeagueId={model.yearlyLeagueId}
        setYearlyLeagueId={model.setYearlyLeagueId}
        yearlyTeamIds={model.yearlyTeamIds}
        connect={model.connect}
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
        isLoading={model.isLoading}
      />
    )}
  </>);
};

export default PlayerPage;
