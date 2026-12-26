import { createPageTool } from '../types/pageTools';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Div } from '@shared/bridges/UIBridge';
import { PageHeader } from '../../common/components/PageHeader';
import { LeagueInfoInput } from '../../features/league/components/LeagueInfoInput';
import type { QualifyingInput } from '../../features/league/qualifying';
import { AbilityEditorTabs } from '../../features/visualizer/components/AbilityEditorTabs';
import BatterInput from '@sit-val/components/BatterInput';
import { RunnerAbilityInput } from '../../features/visualizer/components/RunnerAbilityInput';
import { BatterStatsData } from '@sit-val-core/types/BatterStats';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import type { League } from '@packages/sit-val/types/Database';
import { db } from '../../services/db';
import { StatusMessage } from '../../common/components/StatusMessage';
import { useLoad } from '../../features/hierarchy/useLoad';
import { VisualizerList } from '../../features/visualizer/components/VisualizerList';

interface LeagueInfoPageProps {
	id: string;
	leagueIdInput: string;
	leagues: League[];
	newLeagueName: string;
	setLeagueChoice: (choice: { id: string; newName: string }) => void;
	canRenameLeague: boolean;
	/** 바꿀 리그 이름. 바꾸는 중이 아니면 null이다. */
	leagueRename: string | null;
	setLeagueRename: (name: string | null) => void;
	selectedYear: number;
	setSelectedYear: (val: number) => void;
	qualifying: QualifyingInput;
	setQualifying: (val: QualifyingInput) => void;
	/** 입력한 값으로 계산한 규정 타석 */
	qualifiedPa?: number;
	leagueBatterStats: BatterStatsData;
	setLeagueBatterStats: (val: BatterStatsData) => void;
	leagueRunnerStats: RunnerStats;
	setLeagueRunnerStats: (val: RunnerStats) => void;
	/** 있으면 저장할 수 없다. */
	runnerStatsError: string;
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
	id, leagueIdInput, leagues, newLeagueName, setLeagueChoice, canRenameLeague, leagueRename, setLeagueRename, selectedYear, setSelectedYear, qualifying, setQualifying, qualifiedPa,
	leagueBatterStats, setLeagueBatterStats, leagueRunnerStats, setLeagueRunnerStats, runnerStatsError,
	activeTools, setActiveTools, vizData, isToolMenuOpen, setIsToolMenuOpen, addTool, toolOptions,
	handleSave, canEdit, isMetaValid, analysisError = '', isAnalysisLoading = false, startInEditMode = false, isLoading = false
}) => {
	const navigate = useNavigate();
	const { data: league, isLoading: isNameLoading } = useLoad(id === 'new' ? undefined : id, db.getYearlyLeagueRef, { keep: true });
	const leagueName = newLeagueName || leagueRename?.trim() || leagues.find((item) => item.id === leagueIdInput)?.name
		|| (league?.leagueId === leagueIdInput ? league.name : '');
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
      <LeagueInfoInput leagues={leagues} leagueId={leagueIdInput} newLeagueName={newLeagueName} onLeagueChange={setLeagueChoice}
        canRename={canRenameLeague} rename={leagueRename} onRenameChange={setLeagueRename}
        year={selectedYear} onYearChange={setSelectedYear}
        qualifying={qualifying} onQualifyingChange={setQualifying} />
    );
    return [{ type: 'league-editor', name: '리그 편집', Component: AbilityEditorTabs, liveProps: {
      label: '리그 편집', infoContent,
      batterContent: <BatterInput initialStats={leagueBatterStats} onDataChange={setLeagueBatterStats} />,
      runnerContent: <>
        {runnerStatsError && <StatusMessage title="고칠 때까지 저장할 수 없고, 분석은 이전 결과를 보여줍니다." description={runnerStatsError} tone="error" />}
        <RunnerAbilityInput runnerStats={leagueRunnerStats} includePassedball
          onRunnerChange={stats => setLeagueRunnerStats({ ...leagueRunnerStats, ...stats })} />
      </>,
      onSave: canEdit ? handleEditorSave : undefined, canSave: isMetaValid,
    } }];
	}, [canEdit, canRenameLeague, handleEditorSave, isMetaValid, leagueBatterStats, leagueIdInput, leagueRename, leagueRunnerStats, leagues, newLeagueName, qualifying, runnerStatsError, selectedYear, setLeagueBatterStats, setLeagueChoice, setLeagueRename, setLeagueRunnerStats, setQualifying, setSelectedYear]);

	const allToolOptions = React.useMemo(
		() => [...toolOptions, ...editorToolOptions],
		[editorToolOptions, toolOptions]
	);

	const commonItemProps = React.useMemo(() => ({
		batterStats: new BatterStats(leagueBatterStats),
		yearlyLeagueId: id === 'new' ? undefined : id,
		qualifiedPa,
	}), [id, leagueBatterStats, qualifiedPa]);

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
				title={leagueName ? `${leagueName} ${selectedYear}` : `새 리그 (${selectedYear})`}
				titleTarget={id === 'new' ? undefined : { kind: '리그', id }}
				subTitle={id === 'new' ? '' : id}
				loading={isAnalysisLoading}
				error={analysisError}
			/>

			<Div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
				<VisualizerList 
					isLoading={isLoading}
					isPending={isAnalysisLoading}
					documentId={id}
					openToolType={id === 'new' ? 'league-editor' : undefined}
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
