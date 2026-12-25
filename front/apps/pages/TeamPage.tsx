import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Div } from '@shared/bridges/UIBridge';
import { PageHeader } from '../common/components/PageHeader';
import { StatusMessage } from '../common/components/StatusMessage';
import { PlayerPeek } from '../features/hierarchy/PlayerPeek';
import { leagueCrumb, lineupPath, teamTarget, teamTitle } from '../features/hierarchy/trail';
import { useLoad } from '../features/hierarchy/useLoad';
import { loadTeam, type TeamOverview } from '../features/team/loadTeam';
import { useTeamLineupParam } from '../features/team/useTeamLineupParam';
import { useTeamForm, type TeamForm } from '../features/team/useTeamForm';
import type { TeamSheetSaved } from '../services/db/playerSheetRepository';
import type { TeamPanelContext } from '../features/team/TeamPanels';
import { TEAM_EDITOR_TOOL, TEAM_TOOLS } from '../features/team/teamTools';
import { useLineupPageModel } from './hooks/useLineupPageModel';
import LineupInfoPage from './lineup/LineupInfoPage';
import { NewTeamPage } from './team/NewTeamPage';

const TOOL_OPTIONS = [...TEAM_TOOLS, TEAM_EDITOR_TOOL];

export default function TeamPage() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || undefined;
  const [revision, setRevision] = useState(0);
  const { data, error, isLoading } = useLoad(id, loadTeam, { revision });
  const reload = useCallback(() => setRevision((previous) => previous + 1), []);
  const teamForm = useTeamForm(id, data, reload);

  if (!id) return <NewTeamPage teamForm={teamForm} />;

  return (<>
    {data || isLoading ? <TeamAnalysis teamId={id} team={data ?? undefined} teamForm={teamForm} reload={reload} /> : <>
      <PageHeader title="팀" subTitle="" loading={false} error="" />
      <Div style={{ padding: '40px' }}>
        {error ? <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />
          : <StatusMessage title="팀을 찾을 수 없습니다." />}
      </Div>
    </>}
    <PlayerPeek />
  </>);
}

const DRAFT_LINEUP = 'draft';

function listLineupOptions({ lineups, defaultLineupId }: TeamOverview) {
  const others = lineups.filter((lineup) => lineup.id !== defaultLineupId).map(({ id, name }) => ({ value: id, label: name }));
  const defaultName = lineups.find((lineup) => lineup.id === defaultLineupId)?.name;
  return [defaultLineupId
    ? { value: defaultLineupId, label: ['대표 라인업', defaultName].filter(Boolean).join(' · ') }
    : { value: DRAFT_LINEUP, label: '임시 라인업 · 타석이 많은 순서' }, ...others];
}

/** 팀을 불러오는 동안에도 같은 화면을 유지해 탭이 다시 그려지지 않게 한다. */
function TeamAnalysis({ teamId, team, teamForm, reload }: { teamId: string; team?: TeamOverview; teamForm: TeamForm; reload: () => void }) {
  const { ref } = team ?? {};
  const navigate = useNavigate();
  const { lineupId: requestedId, selectLineup } = useTeamLineupParam();
  const [lineupRevision, setLineupRevision] = useState(0);
  const lineupOptions = useMemo(() => team && listLineupOptions(team), [team]);
  const selectedId = (lineupOptions?.find((option) => option.value === requestedId) ?? lineupOptions?.[0])?.value;
  const draft = selectedId === DRAFT_LINEUP ? team?.draft : undefined;
  const lineupId = draft ? 'new' : selectedId;
  const model = useLineupPageModel(lineupId, draft ? `team:${draft.yearlyTeamId}` : null, TEAM_TOOLS, draft, lineupRevision);
  const { handleSave } = model;

  const handleInlineSave = useCallback(async () => {
    try {
      const savedId = await handleSave();
      if (savedId) navigate(lineupPath(savedId));
    } catch (error) {
      alert(error instanceof Error ? error.message : '저장에 실패했습니다.');
    }
  }, [handleSave, navigate]);

  /** 파일로 바뀐 선수와 타순을 다시 불러온다. */
  const onSheetSaved = useCallback(({ lineupId: savedId }: TeamSheetSaved) => {
    reload();
    setLineupRevision((previous) => previous + 1);
    if (savedId) selectLineup(savedId);
  }, [reload, selectLineup]);

  const commonItemProps = useMemo<{ team: TeamPanelContext; teamForm: TeamForm } | undefined>(() => team && lineupOptions && ({ teamForm, team: {
    id: team.ref.id,
    players: team.players,
    qualifiedPa: team.qualifiedPa,
    lineupOptions,
    savedLineup: team.lineups.find((lineup) => lineup.id === selectedId),
    onSheetSaved,
  } }), [lineupOptions, onSheetSaved, selectedId, team, teamForm]);
  const header = useMemo(() => ref
    ? { title: teamTitle(ref), titleTarget: teamTarget(ref), trail: ref.league ? [leagueCrumb(ref.league)] : [], subTitle: ref.id, isPreparing: false }
    : { title: '', trail: [], subTitle: '', isPreparing: true }, [ref]);

  return (
    <LineupInfoPage
      {...model}
      id={lineupId ?? 'new'}
      documentId={`${teamId}|${requestedId ?? ''}`}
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
