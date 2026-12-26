import { createPageTool } from '../types/pageTools';
import React from 'react';
import { Div } from '@shared/bridges/UIBridge';
import { PageHeader } from '../../common/components/PageHeader';
import { VisualizerList } from '../../features/visualizer/components/VisualizerList';
import { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import { LineupPlayerAbilityEditor } from './LineupPlayerAbilityEditor';
import type { Crumb, SwitchTarget } from '../../features/hierarchy/trail';
import { useTrail } from '../../features/hierarchy/useTrail';
import type { YearlyTeamRef } from '../../services/db/hierarchyRepository';
import type { CommonRunnerEditing } from './LineupCommonRunner';
import { LineupInlineEditor } from './LineupInlineEditor';

interface LineupInfoPageProps {
	id: string;
	yearlyTeamId?: string;
	/** 있으면 저장할 팀을 고를 수 있다. */
	onSelectTeam?: (team: YearlyTeamRef) => void;
	lineupName: string;
	setLineupName: (val: string) => void;
	selectedYear: number;
	setSelectedYear: (val: number) => void;
	availablePlayers: LineupPlayerDisplay[];
	setAvailablePlayers: React.Dispatch<React.SetStateAction<LineupPlayerDisplay[]>>;
	currentLineupPlayers: LineupPlayerDisplay[];
	setCurrentLineupPlayers: React.Dispatch<React.SetStateAction<LineupPlayerDisplay[]>>;
	lineupOrder: string[];
	setLineupOrder: React.Dispatch<React.SetStateAction<string[]>>;
	lineupRunnerStats: RunnerStats;
	commonRunner: CommonRunnerEditing;
	runnerProfiles: Record<string, IndividualRunnerStats>;
	setRunnerProfiles: React.Dispatch<React.SetStateAction<Record<string, IndividualRunnerStats>>>;
	handleInlineSave: () => Promise<void>;
	isMetaValid: boolean;
	activeTools: Array<{ type: string, name: string, Component: React.ComponentType<any>, props?: any }>;
	setActiveTools: (tools: any) => void;
	vizData: any;
	analysisError?: string;
	isAnalysisLoading?: boolean;
	isToolMenuOpen: boolean;
	setIsToolMenuOpen: (val: boolean) => void;
	addTool: (option: { type: string, name: string, Component: React.ComponentType<any>, props?: any }) => void;
	toolOptions: Array<{ type: string, name: string, Component: React.ComponentType<any>, props?: any }>;
	startInEditMode?: boolean;
	isLoading?: boolean;
	/** 라인업이 아닌 화면에서 쓸 때의 상단 표시 */
	header?: { title: string; titleTarget?: SwitchTarget; trail: Crumb[]; subTitle: string; isPreparing: boolean };
	storageKey?: string;
	/** 화면에 표시한 대상이 라인업이 아닐 때의 id */
	documentId?: string;
	commonItemProps?: Record<string, unknown>;
	/** 화면을 열 때 먼저 보여줄 도구 */
	openToolType?: string;
}

const LineupInfoPage: React.FC<LineupInfoPageProps> = ({
	id, yearlyTeamId, onSelectTeam, lineupName, setLineupName, selectedYear, setSelectedYear,
	availablePlayers, setAvailablePlayers, currentLineupPlayers, setCurrentLineupPlayers,
	lineupOrder, setLineupOrder, lineupRunnerStats, commonRunner, runnerProfiles, setRunnerProfiles,
	handleInlineSave, isMetaValid,
	activeTools, setActiveTools, vizData, analysisError = '', isAnalysisLoading = false, isToolMenuOpen, setIsToolMenuOpen, addTool, toolOptions,
	startInEditMode = false, isLoading = false, header, storageKey = 'lineup-visualizer-layout', commonItemProps, documentId = id, openToolType
}) => {
	const { trail, isLoading: isTrailLoading } = useTrail(undefined, header || onSelectTeam ? undefined : yearlyTeamId);
	const editorToolOptions = React.useMemo(() => {
		return [
			{ type: 'lineup-editor', name: '라인업 정보 편집', Component: LineupInlineEditor, liveProps: {
				yearlyTeamId, onSelectTeam, lineupName, setLineupName, selectedYear, setSelectedYear, availablePlayers, setAvailablePlayers,
				currentLineupPlayers, setCurrentLineupPlayers, lineupOrder, setLineupOrder,
				lineupRunnerStats, commonRunner, runnerProfiles, handleSave: handleInlineSave, isSaveDisabled: !isMetaValid,
			} },
			{ type: 'lineup-player-editor', name: '선수 능력 편집', Component: LineupPlayerAbilityEditor, liveProps: {
				currentLineupPlayers, setCurrentLineupPlayers, setAvailablePlayers, setLineupOrder,
				runnerProfiles, setRunnerProfiles, common: lineupRunnerStats,
			} },
		];
	}, [availablePlayers, commonRunner, currentLineupPlayers, handleInlineSave, isMetaValid, lineupName, lineupOrder, lineupRunnerStats, onSelectTeam, selectedYear, setAvailablePlayers, setCurrentLineupPlayers, setLineupName, setLineupOrder, runnerProfiles, setRunnerProfiles, setSelectedYear, yearlyTeamId]);

	const allToolOptions = React.useMemo(
		() => [...toolOptions, ...editorToolOptions],
		[editorToolOptions, toolOptions]
	);

	React.useEffect(() => {
		if (!startInEditMode) return;
		const editorTools = editorToolOptions.map(createPageTool);
		setActiveTools((previous: typeof activeTools) => (
		  previous.some((tool) => ['lineup-editor', 'lineup-player-editor'].includes(tool.type))
		    ? previous
		    : [...previous, ...editorTools]
		));
	}, [editorToolOptions, setActiveTools, startInEditMode]);

	React.useEffect(() => {
		setActiveTools((prev: any[]) =>
			prev.filter(tool => tool.type !== 'lineup-runner-editor').map((tool) => {
				const latestOption = editorToolOptions.find((option) => option.type === tool.type);
				return latestOption ? { ...tool, ...latestOption, id: tool.id } : tool;
			})
		);
	}, [editorToolOptions, setActiveTools]);

	return (
		<Div id="wrapper">
			<PageHeader
				title={trail.length ? lineupName : `${lineupName} (${selectedYear})`}
				trail={trail}
				subTitle={id === 'new' ? '' : id}
				isPreparing={isLoading || isTrailLoading}
				{...header}
				loading={isAnalysisLoading}
				error={analysisError}
			/> 

			<VisualizerList 
				isLoading={isLoading}
				isPending={isAnalysisLoading}
				documentId={documentId}
				openToolType={openToolType}
				tools={activeTools} 
				data={vizData} 
				onToolsSync={setActiveTools}
				toolOptions={allToolOptions}
				onAddTool={addTool}
				isToolMenuOpen={isToolMenuOpen}
				setIsToolMenuOpen={setIsToolMenuOpen}
				storageKey={storageKey}
				commonItemProps={commonItemProps}
			/>
		</Div>
	);
};
export default LineupInfoPage;
