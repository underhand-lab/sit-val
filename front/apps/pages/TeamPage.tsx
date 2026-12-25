import { useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Div } from '@shared/bridges/UIBridge';
import { PageHeader } from '../common/components/PageHeader';
import { StatusMessage } from '../common/components/StatusMessage';
import { PlayerPeek } from '../features/hierarchy/PlayerPeek';
import { leagueCrumb, lineupPath } from '../features/hierarchy/trail';
import { useLoad } from '../features/hierarchy/useLoad';
import LeadoffVisualizer from '../features/lineup/components/LeadoffVisualizer';
import LineupBigInningVisualizer from '../features/lineup/components/LineupBigInningVisualizer';
import LineupRE24 from '../features/lineup/components/LineupRE24';
import { loadTeam, type TeamOverview } from '../features/team/loadTeam';
import { TeamLineupInfo, TeamLineups, TeamPlayers, type TeamPanelContext } from '../features/team/TeamPanels';
import { useLineupPageModel } from './hooks/useLineupPageModel';
import LineupInfoPage from './lineup/LineupInfoPage';
import type { PageToolOption } from './types/pageTools';

const TOOL_OPTIONS: PageToolOption[] = [
  { type: 'team-lineup-info', name: '라인업 정보', Component: TeamLineupInfo },
  { type: 'team-players', name: '선수', Component: TeamPlayers },
  { type: 'team-lineups', name: '다른 라인업', Component: TeamLineups },
  { type: 'lineup-re24', name: '팀 RE24', Component: LineupRE24 },
  { type: 'lineup-leadoff', name: '선두타자 분석', Component: LeadoffVisualizer },
  { type: 'lineup-big-inning', name: '득점 확률', Component: LineupBigInningVisualizer },
];

export default function TeamPage() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || undefined;
  const { data, error, isLoading } = useLoad(id, loadTeam);

  return (<>
    {data ? <TeamAnalysis key={data.ref.id} team={data} /> : <>
      <PageHeader title="팀" subTitle="" loading={false} error="" />
      <Div style={{ padding: '40px' }}>
        {error ? <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />
          : <StatusMessage title={isLoading ? '팀을 불러오는 중...' : '팀을 찾을 수 없습니다.'} />}
      </Div>
    </>}
    <PlayerPeek />
  </>);
}

function describeLineup(team: TeamOverview, name: string, order: string[]) {
  if (!team.draft) return `대표 라인업 · ${name}`;
  const isUntouched = team.draft.playerIds.every((playerId, index) => order[index] === playerId);
  return isUntouched ? '임시 라인업 · 타석이 많은 순서' : '임시 라인업 · 수정함';
}

function TeamAnalysis({ team }: { team: TeamOverview }) {
  const { ref, players, lineups, defaultLineupId, draft } = team;
  const navigate = useNavigate();
  const model = useLineupPageModel(defaultLineupId ?? 'new', draft ? `team:${ref.id}` : null, TOOL_OPTIONS, draft);
  const { handleSave, currentLineupPlayers, lineupName, lineupOrder } = model;
  const trail = useMemo(() => [leagueCrumb(ref.league)], [ref]);

  const handleInlineSave = useCallback(async () => {
    try {
      const savedId = await handleSave();
      if (savedId) navigate(lineupPath(savedId));
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    }
  }, [handleSave, navigate]);

  const commonItemProps = useMemo<{ team: TeamPanelContext }>(() => ({ team: {
    id: ref.id,
    players,
    otherLineups: lineups.filter((lineup) => lineup.id !== defaultLineupId),
    lineupLabel: describeLineup(team, lineupName, lineupOrder),
    battingOrder: currentLineupPlayers.map((player) => player.name),
  } }), [currentLineupPlayers, defaultLineupId, lineupName, lineupOrder, lineups, players, ref.id, team]);

  if (model.isLoading) return (<>
    <PageHeader title={ref.name} trail={trail} subTitle={ref.id} loading={false} error="" />
    <Div style={{ padding: '40px' }}><StatusMessage title="라인업을 불러오는 중..." /></Div>
  </>);

  return (
    <LineupInfoPage
      {...model}
      id={defaultLineupId ?? 'new'}
      header={{ title: ref.name, trail, subTitle: ref.id }}
      storageKey="team-visualizer-layout"
      commonItemProps={commonItemProps}
      handleInlineSave={handleInlineSave}
      toolOptions={TOOL_OPTIONS}
      startInEditMode={model.isEditMode}
    />
  );
}
