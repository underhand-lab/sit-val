import { useCallback, useMemo, useState } from 'react';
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
import { TeamEditor } from '../features/team/TeamEditor';
import { useTeamForm, type TeamForm } from '../features/team/useTeamForm';
import { TeamLineupInfo, TeamLineups, TeamPlayers, type TeamPanelContext } from '../features/team/TeamPanels';
import { useLineupPageModel } from './hooks/useLineupPageModel';
import LineupInfoPage from './lineup/LineupInfoPage';
import type { PageToolOption } from './types/pageTools';

const INITIAL_TOOLS: PageToolOption[] = [
  { type: 'team-lineup-info', name: '라인업 정보', Component: TeamLineupInfo },
  { type: 'team-players', name: '선수', Component: TeamPlayers },
  { type: 'team-lineups', name: '다른 라인업', Component: TeamLineups },
  { type: 'lineup-re24', name: '팀 RE24', Component: LineupRE24 },
  { type: 'lineup-leadoff', name: '선두타자 분석', Component: LeadoffVisualizer },
  { type: 'lineup-big-inning', name: '득점 확률', Component: LineupBigInningVisualizer },
];
const TOOL_OPTIONS: PageToolOption[] = [...INITIAL_TOOLS, { type: 'team-editor', name: '팀 편집', Component: TeamEditor }];

export default function TeamPage() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || undefined;
  const [revision, setRevision] = useState(0);
  const { data, error, isLoading } = useLoad(id, loadTeam, { revision });
  const reload = useCallback(() => setRevision((previous) => previous + 1), []);
  const teamForm = useTeamForm(id, data, reload);

  if (!id) return (<>
    <PageHeader title="새 팀" subTitle="" loading={false} error="" />
    <Div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '24px', boxSizing: 'border-box', width: '100%' }}>
      <TeamEditor teamForm={teamForm} />
    </Div>
  </>);

  return (<>
    {data || isLoading ? <TeamAnalysis teamId={id} team={data ?? undefined} teamForm={teamForm} /> : <>
      <PageHeader title="팀" subTitle="" loading={false} error="" />
      <Div style={{ padding: '40px' }}>
        {error ? <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />
          : <StatusMessage title="팀을 찾을 수 없습니다." />}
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

/** 팀을 불러오는 동안에도 같은 화면을 유지해 탭이 다시 그려지지 않게 한다. */
function TeamAnalysis({ teamId, team, teamForm }: { teamId: string; team?: TeamOverview; teamForm: TeamForm }) {
  const { ref, defaultLineupId, draft } = team ?? {};
  const navigate = useNavigate();
  const lineupId = team ? defaultLineupId ?? 'new' : undefined;
  const model = useLineupPageModel(lineupId, draft ? `team:${draft.yearlyTeamId}` : null, INITIAL_TOOLS, draft);
  const { handleSave, currentLineupPlayers, lineupName, lineupOrder } = model;

  const handleInlineSave = useCallback(async () => {
    try {
      const savedId = await handleSave();
      if (savedId) navigate(lineupPath(savedId));
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    }
  }, [handleSave, navigate]);

  const commonItemProps = useMemo<{ team: TeamPanelContext; teamForm: TeamForm } | undefined>(() => team && ({ teamForm, team: {
    id: team.ref.id,
    players: team.players,
    otherLineups: team.lineups.filter((lineup) => lineup.id !== team.defaultLineupId),
    lineupLabel: describeLineup(team, lineupName, lineupOrder),
    battingOrder: currentLineupPlayers.map((player) => player.name),
  } }), [currentLineupPlayers, lineupName, lineupOrder, team, teamForm]);
  const header = useMemo(() => ref
    ? { title: ref.name, trail: [leagueCrumb(ref.league)], subTitle: ref.id }
    : { title: '', trail: [], subTitle: '' }, [ref]);

  return (
    <LineupInfoPage
      {...model}
      id={lineupId ?? 'new'}
      documentId={teamId}
      header={header}
      storageKey="team-visualizer-layout"
      commonItemProps={commonItemProps}
      handleInlineSave={handleInlineSave}
      toolOptions={TOOL_OPTIONS}
      startInEditMode={model.isEditMode}
      isLoading={!team || model.isLoading}
    />
  );
}
