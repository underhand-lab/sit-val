import { PageHeader } from '../common/components/PageHeader';
import { Div } from '@shared/bridges/UIBridge';
import React from 'react';
import { useSearchParams } from 'react-router-dom';

import LeagueVisualizer from '../features/league/components/LeagueVisualizer';
import PersonalVisualizer from '../features/league/components/PersonalVisualizer';
import RunValueVisualizer from '../features/league/components/RunValueVisualizer';

import LeagueBigInningVisualizer from '@front/apps/features/league/components/LeagueBigInningVisualizer';
import RE24Visualizer from '@front/apps/features/league/components/RE24Visualizer';
import { useLeaguePageModel } from './hooks/useLeaguePageModel';
import LeagueInfoPage from './league/LeagueInfoPage';
import { introducePanelTools } from '../features/hierarchy/introducePanelTools';
import LeaguePlayers from '../features/hierarchy/LeaguePlayers';
import LeagueTeams from '../features/hierarchy/LeagueTeams';
import { PlayerPeek } from '../features/hierarchy/PlayerPeek';
import { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
	{ type: 'league-info', name: '리그 정보', Component: LeagueVisualizer },
	{ type: 'league-teams', name: '팀', Component: LeagueTeams },
	{ type: 'league-players', name: '선수', Component: LeaguePlayers },
	{ type: 'league-re24', name: 'RE24', Component: RE24Visualizer },
	{ type: 'league-big-inning', name: '득점 확률', Component: LeagueBigInningVisualizer },
	{ type: 'league-run-value', name: '타구 가치', Component: RunValueVisualizer },
	{ type: 'league-personal', name: '개인 가치', Component: PersonalVisualizer },
];

introducePanelTools('league-visualizer-layout', TOOL_OPTIONS.filter(({ type }) => ['league-teams', 'league-players'].includes(type)));

function LeaguePage() {
	const [searchParams] = useSearchParams();
	const id = searchParams.get('id') || undefined;
	const pageId = id || 'new';
	const model = useLeaguePageModel(pageId, TOOL_OPTIONS);

	const fallback = !model.isLoading && pageId !== 'new' && !model.yearlyLeagueData ? '404 - 리그를 찾을 수 없습니다.' : null;

	return (<>
		{fallback ? <>
			<PageHeader title="리그" subTitle="" loading={false} error="" />
			<Div style={{ padding: '40px' }}>{fallback}</Div>
		</> : (
			<LeagueInfoPage
				id={pageId}
				leagueIdInput={model.leagueIdInput}
				leagues={model.leagues}
				newLeagueName={model.newLeagueName}
				setLeagueChoice={model.setLeagueChoice}
				canRenameLeague={model.canRenameLeague}
				leagueRename={model.leagueRename}
				setLeagueRename={model.setLeagueRename}
				selectedYear={model.selectedYear}
				setSelectedYear={model.setSelectedYear}
				qualifying={model.qualifying}
				setQualifying={model.setQualifying}
				qualifiedPa={model.qualifiedPa}
				leagueBatterStats={model.leagueBatterStats}
				setLeagueBatterStats={model.setLeagueBatterStats}
				leagueRunnerStats={model.leagueRunnerStats}
				setLeagueRunnerStats={model.setLeagueRunnerStats}
				runnerStatsError={model.runnerStatsError}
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
				canEdit={model.canEdit}
				isMetaValid={model.isMetaValid}
				startInEditMode={model.isEditMode}
				isLoading={model.isLoading}
			/>
		)}
		<PlayerPeek />
	</>);
}

export default LeaguePage
