import { createPageTool } from '../types/pageTools';
import React from 'react';
import { Div } from '@shared/bridges/UIBridge';
import { PageHeader } from '../../common/components/PageHeader';
import { VisualizerList } from '../../features/visualizer/components/VisualizerList';
import { LineupPlayerDisplay } from '../hooks/useLineupPageModel';
import { RunnerStats } from '@sit-val/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import { LineupPlayerAbilityEditor } from './LineupPlayerAbilityEditor';
import { LineupInlineEditor } from './LineupInlineEditor';

interface LineupInfoPageProps {
	id: string;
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
}

const LineupInfoPage: React.FC<LineupInfoPageProps> = ({
	id, lineupName, setLineupName, selectedYear, setSelectedYear,
	availablePlayers, setAvailablePlayers, currentLineupPlayers, setCurrentLineupPlayers,
	lineupOrder, setLineupOrder, lineupRunnerStats, runnerProfiles, setRunnerProfiles,
	handleInlineSave, isMetaValid,
	activeTools, setActiveTools, vizData, analysisError = '', isAnalysisLoading = false, isToolMenuOpen, setIsToolMenuOpen, addTool, toolOptions,
	startInEditMode = false
}) => {
	const editorToolOptions = React.useMemo(() => {
		const LineupEditor: React.FC = () => (
			<LineupInlineEditor
				lineupName={lineupName}
				setLineupName={setLineupName}
				selectedYear={selectedYear}
				setSelectedYear={setSelectedYear}
				availablePlayers={availablePlayers}
				setAvailablePlayers={setAvailablePlayers}
				currentLineupPlayers={currentLineupPlayers}
				setCurrentLineupPlayers={setCurrentLineupPlayers}
				lineupOrder={lineupOrder}
				setLineupOrder={setLineupOrder}
				handleSave={handleInlineSave}
				isSaveDisabled={!isMetaValid}
			/>
		);

		return [
			{ type: 'lineup-editor', name: '라인업 정보 편집', Component: LineupEditor },
			{ type: 'lineup-player-editor', name: '선수 능력 편집', Component: LineupPlayerAbilityEditor, liveProps: {
				currentLineupPlayers, setCurrentLineupPlayers, setAvailablePlayers, setLineupOrder,
				runnerProfiles, setRunnerProfiles, common: lineupRunnerStats,
			} },
		];
	}, [availablePlayers, currentLineupPlayers, handleInlineSave, isMetaValid, lineupName, lineupOrder, lineupRunnerStats, selectedYear, setAvailablePlayers, setCurrentLineupPlayers, setLineupName, setLineupOrder, runnerProfiles, setRunnerProfiles, setSelectedYear]);

	const allToolOptions = React.useMemo(
		() => [...toolOptions, ...editorToolOptions],
		[editorToolOptions, toolOptions]
	);

	React.useEffect(() => {
		if (!startInEditMode) return;
		if (activeTools.some((tool) => ['lineup-editor', 'lineup-player-editor'].includes(tool.type))) return;
		setActiveTools([...activeTools, ...editorToolOptions.map(createPageTool)]);
	}, [activeTools, editorToolOptions, setActiveTools, startInEditMode]);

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
				title={`${lineupName} (${selectedYear})`}
				subTitle={id}
			/> 
			{isAnalysisLoading ? <Div role="status">분석 계산 중...</Div> : null}
			{analysisError ? <Div role="alert" style={{ color: '#c0392b' }}>{analysisError}</Div> : null}
			<VisualizerList 
				tools={activeTools} 
				data={vizData} 
				onToolsSync={setActiveTools}
				toolOptions={allToolOptions}
				onAddTool={addTool}
				isToolMenuOpen={isToolMenuOpen}
				setIsToolMenuOpen={setIsToolMenuOpen}
				storageKey="lineup-visualizer-layout"
			/>
		</Div>
	);
};
export default LineupInfoPage;
