import { Div, Modal } from '@shared/bridges/UIBridge';
import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LeadoffVisualizer from '../features/lineup/components/LeadoffVisualizer';
import LineupBigInningVisualizer from '../features/lineup/components/LineupBigInningVisualizer';
import LineupRE24 from '../features/lineup/components/LineupRE24';
import LineupVisualizer from '../features/lineup/components/LineupVisualizer';
import { useLineupPageModel } from './hooks/useLineupPageModel';
import LineupInfoPage from './lineup/LineupInfoPage';
import LineupSearchPage from './lineup/LineupSearchPage';
import { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
	{ type: 'lineup-info', name: '라인업 정보', Component: LineupVisualizer },
	{ type: 'lineup-leadoff', name: '선두타자 분석', Component: LeadoffVisualizer },
	{ type: 'lineup-re24', name: '팀 RE24', Component: LineupRE24 },
	{ type: 'lineup-big-inning', name: '득점 확률', Component: LineupBigInningVisualizer },
];

const NewLineupPage: React.FC = () => {
	const navigate = useNavigate();
	const [isSearchOpen, setIsSearchOpen] = React.useState(true);
	const [searchParams] = useSearchParams();
	const id = searchParams.get('id') || undefined;
	const pageId = id || 'new';
	const model = useLineupPageModel(pageId, searchParams.get('from'), [
		{ type: 'lineup-info', name: '라인업 정보', Component: LineupVisualizer },
		{ type: 'lineup-re24', name: '팀 RE24', Component: LineupRE24 },
	]);
	const handleInlineSave = React.useCallback(async () => {
		try {
			const savedId = await model.handleSave();
			if (savedId) {
				navigate(`/lineup?id=${encodeURIComponent(savedId)}`, { replace: true });
			}
		} catch (error) {
			alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
		}
	}, [model.handleSave, navigate]);

	if (model.isLoading) return <><Div style={{ padding: '40px' }}>불러오는 중...</Div><Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} title="" style={searchModalStyle} action={{ label: '새로 생성', onClick: () => { setIsSearchOpen(false); navigate('/lineup'); } }}><LineupSearchPage onSelect={(targetId) => { setIsSearchOpen(false); navigate(`/lineup?id=${encodeURIComponent(targetId)}`); }} /></Modal></>;

	return (<>
		<LineupInfoPage
			id={pageId}
			lineupName={model.lineupName}
			setLineupName={model.setLineupName}
			selectedYear={model.selectedYear}
			setSelectedYear={model.setSelectedYear}
			availablePlayers={model.availablePlayers}
			setAvailablePlayers={model.setAvailablePlayers}
			currentLineupPlayers={model.currentLineupPlayers}
			setCurrentLineupPlayers={model.setCurrentLineupPlayers}
			lineupOrder={model.lineupOrder}
			setLineupOrder={model.setLineupOrder}
			lineupRunnerStats={model.lineupRunnerStats}
			runnerProfiles={model.runnerProfiles}
			setRunnerProfiles={model.setRunnerProfiles}
			handleInlineSave={handleInlineSave}
			isMetaValid={model.isMetaValid}
			activeTools={model.activeTools}
			setActiveTools={model.setActiveTools}
			vizData={model.vizData}
			analysisError={model.analysisError}
			isAnalysisLoading={model.isAnalysisLoading}
			isToolMenuOpen={model.isToolMenuOpen}
			setIsToolMenuOpen={model.setIsToolMenuOpen}
			addTool={model.addTool}
			toolOptions={TOOL_OPTIONS}
			startInEditMode={model.isEditMode}
			onSearch={() => setIsSearchOpen(true)}
		/>
		<Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} title="" style={searchModalStyle} action={{ label: '새로 생성', onClick: () => { setIsSearchOpen(false); navigate('/lineup'); } }}>
			<LineupSearchPage onSelect={(targetId) => { setIsSearchOpen(false); navigate(`/lineup?id=${encodeURIComponent(targetId)}`); }} />
		</Modal>
	</>);
};

const searchModalStyle: React.CSSProperties = { width: 'min(380px, calc(100vw - 32px))', maxWidth: 380, height: 'min(390px, calc(100dvh - 40px))' };

export default NewLineupPage;
