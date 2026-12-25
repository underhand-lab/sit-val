import { createPageTool } from '../types/pageTools';
import { YearlyLeague, YearlyPlayer } from '@packages/sit-val/types/Database';
import { Button, Div, InputNumber } from '@shared/bridges/UIBridge';
import { PlayerAbilityEditor } from '../../features/player/components/PlayerAbilityEditor';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import { BatterStats } from '@sit-val/types/BatterStats';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConnectPicker, type ResolveConnection } from '../../features/connect/ConnectPicker';
import { usePlayerTrail } from '../../features/connect/usePlayerTrail';
import { pickTeamId, playerPath } from '../../features/hierarchy/trail';
import { PageHeader } from '../../common/components/PageHeader';
import { SearchSelect } from '../../features/search/SearchSelect';
import { db } from '../../services/db';
import type { YearlyLeagueRef } from '../../services/db/hierarchyRepository';
import { VisualizerList } from '../../features/visualizer/components/VisualizerList';
import { INITIAL_BATTER_STATS } from '../hooks/usePlayerPageModel';
import { calculateBasicStats } from '../../common/api/baseball';

interface PlayerInfoPageProps {
  id: string;
  playerName: string;
  playerInfo: YearlyPlayer | null;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  setPlayerName: (name: string) => void;
  leagueData: YearlyLeague | null;
  currentBatterStats: any;
  setCurrentBatterStats: (stats: any) => void;
  currentRunnerStats: IndividualRunnerStats;
  setCurrentRunnerStats: (stats: IndividualRunnerStats) => void;
  commonRunnerStats: RunnerStats;
  yearlyLeagueId: string;
  setYearlyLeagueId: (id: string) => void;
  yearlyTeamIds: string[];
  connect: (resolve: ResolveConnection) => Promise<string | null>;
  activeTools: Array<{ type: string; name: string; Component: React.ComponentType<any>; props?: any }>;
  setActiveTools: (tools: any) => void;
  vizData: any;
  analysisError?: string;
  isAnalysisLoading?: boolean;
  isToolMenuOpen: boolean;
  setIsToolMenuOpen: (val: boolean) => void;
  addTool: (option: { type: string, name: string, Component: React.ComponentType<any>, props?: any }) => void;
  toolOptions: Array<{ type: string, name: string, Component: React.ComponentType<any>, props?: any }>;
  handleSave: () => Promise<string | undefined | null>;
  isMetaValid: boolean;
  startInEditMode?: boolean;
  isLoading?: boolean;
}

const PlayerInfoPage: React.FC<PlayerInfoPageProps> = ({
  id, playerName, playerInfo, selectedYear, setSelectedYear, setPlayerName, leagueData,
  currentBatterStats, setCurrentBatterStats, currentRunnerStats, setCurrentRunnerStats, commonRunnerStats,
  yearlyLeagueId, setYearlyLeagueId, yearlyTeamIds, connect,
  activeTools = [], setActiveTools, vizData, isToolMenuOpen, setIsToolMenuOpen, addTool, toolOptions,
  handleSave, isMetaValid, analysisError = '', isAnalysisLoading = false, startInEditMode = false, isLoading = false,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNew = id === 'new';
  const pathLeagueId = (isNew ? yearlyLeagueId : playerInfo?.yearlyLeagueId) || undefined;
  const pathTeamIds = isNew ? yearlyTeamIds : playerInfo?.yearlyTeamIds ?? [];
  const pathTeamId = pickTeamId(pathTeamIds, searchParams.get('team'), isNew ? undefined : playerInfo?.rosterTeamIds);
  const { trail, isLoading: isTrailLoading, isClassified, picker, closePicker } = usePlayerTrail({
    isNew, yearlyLeagueId: pathLeagueId, yearlyTeamId: pathTeamId,
  });
  const displayName = playerName || playerInfo?.name || '';
  const [yearlyLeagues, setYearlyLeagues] = useState<YearlyLeagueRef[]>([]);

  const handleEditorSave = useCallback(async () => {
    try {
      const savedId = await handleSave();
      if (savedId) {
        navigate(`/player?id=${encodeURIComponent(savedId)}`);
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    }
  }, [handleSave, navigate]);

  const handleConnect = useCallback(async (resolve: ResolveConnection) => {
    const savedId = await connect(resolve);
    closePicker();
    if (savedId && savedId !== id) navigate(playerPath(savedId));
  }, [closePicker, connect, id, navigate]);

  useEffect(() => {
    db.getAllYearlyLeagueRefs().then(setYearlyLeagues);
  }, []);

  const commonItemProps = useMemo(() => ({
    batterStats: new BatterStats(currentBatterStats || playerInfo?.stats || INITIAL_BATTER_STATS),
    leagueBasic: leagueData ? calculateBasicStats(new BatterStats(leagueData.stats)) : undefined,
  }), [currentBatterStats, playerInfo, leagueData]);

  const leagueOptions = useMemo(() => [
    { value: '', name: '선택 안함' },
    ...[...yearlyLeagues].sort((a, b) => b.year - a.year).map(({ id, year, name }) => ({ value: id, year, name })),
  ], [yearlyLeagues]);

  const editorToolOptions = useMemo(() => {
    const playerInfoContent = (
      <Div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
            <label style={{ minWidth: '72px' }}>선수 이름</label>
            <InputNumber type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value)} />
          </Div>
          <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
            <label style={{ minWidth: '72px' }}>분석 연도</label>
            <InputNumber value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} />
          </Div>
        </Div>
        <Div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label>연동 리그 설정</label>
          <SearchSelect label="리그 검색" value={yearlyLeagueId || ''} onChange={setYearlyLeagueId} options={leagueOptions} />
        </Div>
      </Div>
    );

    return [
      { type: 'player-editor', name: '선수 편집', Component: PlayerAbilityEditor, liveProps: {
        stats: currentBatterStats, onChange: setCurrentBatterStats, runnerStats: currentRunnerStats,
        onRunnerChange: setCurrentRunnerStats, common: commonRunnerStats, onSave: handleEditorSave, canSave: isMetaValid,
        infoContent: playerInfoContent,
      } },
    ];
  }, [commonRunnerStats, currentBatterStats, currentRunnerStats, setCurrentRunnerStats, handleEditorSave, isMetaValid, leagueOptions, playerName, selectedYear, setCurrentBatterStats, setPlayerName, setSelectedYear, setYearlyLeagueId, yearlyLeagueId]);

  const allToolOptions = useMemo(
    () => [...toolOptions, ...editorToolOptions],
    [editorToolOptions, toolOptions]
  );

  useEffect(() => {
    if (!startInEditMode) return;
    const editorTools = editorToolOptions.map(createPageTool);
    setActiveTools((previous: typeof activeTools) => (
      previous.some((tool) => tool.type === 'player-editor')
        ? previous
        : [...previous, ...editorTools]
    ));
  }, [editorToolOptions, setActiveTools, startInEditMode]);

  useEffect(() => {
    setActiveTools((prev: any[]) =>
      prev.map((tool) => {
        const latestOption = editorToolOptions.find((option) => option.type === tool.type);
        return latestOption ? { ...tool, ...latestOption, id: tool.id } : tool;
      })
    );
  }, [editorToolOptions, setActiveTools]);

  const mergedVizData = useMemo(() => {
    if (!vizData) return vizData;
    const statsInstance = new BatterStats(currentBatterStats || INITIAL_BATTER_STATS);
    const newData = [...vizData];
    if (newData[5]) {
      const h = statsInstance['1B'] + statsInstance['2B'] + statsInstance['3B'] + statsInstance.hr;
      const ab = statsInstance.pa - statsInstance.bb - statsInstance.hbp - statsInstance.sh - (currentBatterStats.sf || 0);
      newData[5] = {
        ...newData[5],
        ...currentBatterStats,
        pa: statsInstance.pa,
        ab,
        h,
        avg: h / (ab || 1),
        obp: (h + statsInstance.bb + statsInstance.hbp) / (statsInstance.pa - statsInstance.sh || 1),
        slg: (statsInstance['1B'] + statsInstance['2B'] * 2 + statsInstance['3B'] * 3 + statsInstance.hr * 4) / (ab || 1)
      };
    }
    return newData;
  }, [currentBatterStats, vizData]);

  return (
    <Div id="wrapper">
      <PageHeader 
        isPreparing={isLoading || isTrailLoading}
        title={isClassified ? displayName : `${displayName} (${selectedYear})`}
        titleTarget={isNew ? undefined : { kind: '선수', id, leagueId: pathLeagueId, teamId: pathTeamId }}
        trail={trail}
        subTitle={id === 'new' ? '' : id}
        loading={isAnalysisLoading}
        error={analysisError}
      />

      {picker && <ConnectPicker key={picker.kind} kind={picker.kind} left={picker.left} yearlyLeagueId={pathLeagueId} onSelect={handleConnect} onClose={closePicker} />}

      <VisualizerList 
        isLoading={isLoading}
        isPending={isAnalysisLoading}
        documentId={id}
        openToolType={isNew ? 'player-editor' : undefined}
        tools={activeTools} 
        data={mergedVizData} 
        commonItemProps={commonItemProps}
        onToolsSync={setActiveTools}
        toolOptions={allToolOptions}
        onAddTool={addTool}
        isToolMenuOpen={isToolMenuOpen}
        setIsToolMenuOpen={setIsToolMenuOpen}
        storageKey="player-visualizer-layout"
      />
    </Div>
  );
};
export default PlayerInfoPage;
