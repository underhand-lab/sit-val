import { createPageTool } from '../types/pageTools';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Div, InputNumber } from '@shared/bridges/UIBridge';
import { PageHeader } from '../../common/components/PageHeader';
import { AbilityEditorTabs } from '../../features/visualizer/components/AbilityEditorTabs';
import BatterInput from '@sit-val/components/BatterInput';
import { RunnerAbilityInput } from '../../features/visualizer/components/RunnerAbilityInput';
import { BatterStatsData } from '@sit-val/types/BatterStats';
import { RunnerStats } from '@sit-val/types/RunnerStats';
import { BatterStats } from '@sit-val/types/BatterStats';
import { db } from '../../services/db';
import { useLoad } from '../../features/hierarchy/useLoad';
import { VisualizerList } from '../../features/visualizer/components/VisualizerList';

interface LeagueInfoPageProps {
	id: string;
	leagueIdInput: string;
	setLeagueIdInput: (val: string) => void;
	selectedYear: number;
	setSelectedYear: (val: number) => void;
	leagueBatterStats: BatterStatsData;
	setLeagueBatterStats: (val: BatterStatsData) => void;
	leagueRunnerStats: RunnerStats;
	setLeagueRunnerStats: (val: RunnerStats) => void;
	activeTools: Array<{ type: string, name: string, Component: React.ComponentType<any>, props?: any }>;
	setActiveTools: (tools: any) => void;
	vizData: any;
	analysisError?: string;
	isAnalysisLoading?: boolean;
	isToolMenuOpen: boolean;
	setIsToolMenuOpen: (val: boolean) => void;
	addTool: (option: { type: string, name: string, Component: React.ComponentType<any>, props?: any }) => void;
	toolOptions: Array<{ type: string, name: string, Component: React.ComponentType<any>, props?: any }>;
	handleSave: () => Promise<string | null>;
	/** 새 리그이거나 내가 만든 리그 */
	canEdit: boolean;
	isMetaValid: boolean;
	startInEditMode?: boolean;
	isLoading?: boolean;
}

const LeagueInfoPage: React.FC<LeagueInfoPageProps> = ({
	id, leagueIdInput, setLeagueIdInput, selectedYear, setSelectedYear,
	leagueBatterStats, setLeagueBatterStats, leagueRunnerStats, setLeagueRunnerStats,
	activeTools, setActiveTools, vizData, isToolMenuOpen, setIsToolMenuOpen, addTool, toolOptions,
	handleSave, canEdit, isMetaValid, analysisError = '', isAnalysisLoading = false, startInEditMode = false, isLoading = false
}) => {
	const navigate = useNavigate();
	const { data: league, isLoading: isNameLoading } = useLoad(id === 'new' ? undefined : id, db.getYearlyLeagueRef, { keep: true });
	const handleEditorSave = React.useCallback(async () => {
		try {
			const savedId = await handleSave();
			if (savedId) {
				navigate(`/league?id=${encodeURIComponent(savedId)}`);
			}
		} catch (error) {
			alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
		}
	}, [handleSave, navigate]);

	const editorToolOptions = React.useMemo(() => {
    const infoContent = (
      <Div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
          <label style={{ minWidth: '72px' }}>리그 명칭</label>
          <InputNumber type="text" value={leagueIdInput} onChange={e => setLeagueIdInput(e.target.value)} />
        </Div>
        <Div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '220px' }}>
          <label style={{ minWidth: '72px' }}>연도</label>
          <InputNumber value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} />
        </Div>
      </Div>
    );
    return [{ type: 'league-editor', name: '리그 편집', Component: AbilityEditorTabs, liveProps: {
      label: '리그 편집', infoContent,
      batterContent: <BatterInput initialStats={leagueBatterStats} onDataChange={setLeagueBatterStats} />,
      runnerContent: <RunnerAbilityInput runnerStats={leagueRunnerStats} includePassedball
        onRunnerChange={stats => setLeagueRunnerStats({ ...leagueRunnerStats, ...stats })} />,
      onSave: canEdit ? handleEditorSave : undefined, canSave: isMetaValid,
    } }];
	}, [canEdit, handleEditorSave, isMetaValid, leagueBatterStats, leagueIdInput, leagueRunnerStats, selectedYear, setLeagueBatterStats, setLeagueIdInput, setLeagueRunnerStats, setSelectedYear]);

	const allToolOptions = React.useMemo(
		() => [...toolOptions.map(option => option.type === 'league-personal' ? { ...option, liveProps: { year: selectedYear } } : option), ...editorToolOptions],
		[editorToolOptions, selectedYear, toolOptions]
	);

	const commonItemProps = React.useMemo(() => ({
		batterStats: new BatterStats(leagueBatterStats),
		yearlyLeagueId: id === 'new' ? undefined : id,
	}), [id, leagueBatterStats]);

	React.useEffect(() => {
		if (!startInEditMode) return;
		const editorTools = editorToolOptions.map(createPageTool);
		setActiveTools((previous: typeof activeTools) => (
		  previous.some((tool) => tool.type === 'league-editor')
		    ? previous
		    : [...previous, ...editorTools]
		));
	}, [editorToolOptions, setActiveTools, startInEditMode]);

	React.useEffect(() => {
		setActiveTools((prev: any[]) =>
			prev.map((tool) => {
				const latestOption = editorToolOptions.find((option) => option.type === tool.type);
				return latestOption ? { ...tool, ...latestOption, id: tool.id } : tool;
			})
		);
	}, [editorToolOptions, setActiveTools]);

	return (
		<Div id="wrapper">
			<PageHeader
				isPreparing={isLoading || isNameLoading}
				title={league?.leagueId === leagueIdInput ? `${league.name} ${selectedYear}` : `${leagueIdInput} (${selectedYear})`}
				subTitle={id === 'new' ? '' : id}
				loading={isAnalysisLoading}
				error={analysisError}
			/>

			<Div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
				<VisualizerList 
					isLoading={isLoading}
					isPending={isAnalysisLoading}
					documentId={id}
					tools={activeTools} 
					data={vizData} 
					commonItemProps={commonItemProps}
					onToolsSync={setActiveTools}
					toolOptions={allToolOptions}
					onAddTool={addTool}
					isToolMenuOpen={isToolMenuOpen}
					setIsToolMenuOpen={setIsToolMenuOpen}
					storageKey="league-visualizer-layout"
				/>
			</Div>
		</Div>
	);
};

export default LeagueInfoPage;
