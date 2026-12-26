import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { teamPath } from '../../features/hierarchy/trail';
import { PlayerPeek } from '../../features/hierarchy/PlayerPeek';
import { isDefaultOrder, LINEUP_SIZE } from '../../features/team/pickRegulars';
import type { TeamPanelContext } from '../../features/team/TeamPanels';
import { TEAM_EDITOR_TOOL, TEAM_TOOLS } from '../../features/team/teamTools';
import { useNewTeamLineup } from '../../features/team/useNewTeamLineup';
import type { TeamForm } from '../../features/team/useTeamForm';
import { DEFAULT_COMMON_RUNNER } from '../../services/commonRunnerStats';
import type { TeamSheetSaved } from '../../services/db/playerSheetRepository';
import { isLineupPlayerId } from '../../services/lineupPlayerId';
import { INITIAL_LINEUP_NAME, INITIAL_YEAR, useLineupPageModel, type LineupDraft } from '../hooks/useLineupPageModel';
import LineupInfoPage from '../lineup/LineupInfoPage';
import { createPageTool, type PageToolOption } from '../types/pageTools';

const TOOLS = [TEAM_EDITOR_TOOL, ...TEAM_TOOLS];
const EMPTY_DRAFT: LineupDraft = {
  name: INITIAL_LINEUP_NAME, year: INITIAL_YEAR, ...DEFAULT_COMMON_RUNNER, playerIds: [], players: [],
};

/** 저장하기 전에도 팀 화면과 같은 패널에서 분석해 본다. 저장하면 바꾼 타순도 함께 남긴다. */
export function NewTeamPage({ teamForm }: { teamForm: TeamForm }) {
  const model = useLineupPageModel('new', 'team:new', TOOLS, EMPTY_DRAFT);
  const { handleSave, keepPendingEdit, dropPendingEdit, lineupName, lineupOrder, setActiveTools } = model;
  const { value: { name, roster, year, yearlyLeagueId }, canSave, save: saveTeam } = teamForm;
  const { qualifiedPa } = useNewTeamLineup(model, roster, yearlyLeagueId, year);
  const navigate = useNavigate();

  const emptySlotCount = LINEUP_SIZE - lineupOrder.filter(isLineupPlayerId).length;

  const save = useCallback(() => saveTeam({
    keep: keepPendingEdit,
    finish: async (team) => {
      if (isDefaultOrder(lineupOrder, roster)) {
        dropPendingEdit();
        return teamPath(team.id);
      }
      const lineupId = await handleSave({
        yearlyTeamId: team.id, year: team.year, name: lineupName === INITIAL_LINEUP_NAME ? `${team.name} 라인업` : lineupName,
      });
      return `${teamPath(team.id)}${lineupId ? `&lineup=${encodeURIComponent(lineupId)}` : ''}`;
    },
  }), [dropPendingEdit, handleSave, keepPendingEdit, lineupName, lineupOrder, roster, saveTeam]);
  const saveFromLineup = useCallback(async () => {
    if (canSave) await save();
    else alert('팀 편집에서 팀 이름과 연도를 먼저 입력해주세요.');
  }, [canSave, save]);

  useEffect(() => {
    setActiveTools((previous: PageToolOption[]) => previous.some((tool) => tool.type === TEAM_EDITOR_TOOL.type)
      ? previous : [...previous, createPageTool(TEAM_EDITOR_TOOL)]);
  }, [setActiveTools]);

  const onSheetSaved = useCallback(({ teamId }: TeamSheetSaved) => {
    dropPendingEdit();
    navigate(teamPath(teamId));
  }, [dropPendingEdit, navigate]);

  const commonItemProps = useMemo<{ team: TeamPanelContext; teamForm: TeamForm }>(() => ({
    teamForm: { ...teamForm, save },
    team: { players: roster, qualifiedPa, emptySlotCount, lineupOptions: [{ value: 'draft', label: '저장 전 라인업' }], onSheetSaved },
  }), [emptySlotCount, onSheetSaved, qualifiedPa, roster, save, teamForm]);
  const header = useMemo(() => ({ title: name.trim() || '새 팀', trail: [], subTitle: '', isPreparing: false }), [name]);

  return (<>
    <LineupInfoPage
      {...model}
      analysisError={emptySlotCount ? '' : model.analysisError}
      id="new"
      documentId="new-team"
      header={header}
      storageKey="new-team-visualizer-layout"
      openToolType={TEAM_EDITOR_TOOL.type}
      commonItemProps={commonItemProps}
      handleInlineSave={saveFromLineup}
      toolOptions={TOOLS}
      startInEditMode
    />
    <PlayerPeek />
  </>);
}
