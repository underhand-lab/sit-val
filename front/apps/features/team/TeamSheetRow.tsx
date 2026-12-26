import { Button } from '@shared/bridges/UIBridge';
import { db } from '../../services/db';
import { recordAnalysisEdit } from '../../services/recentAnalysisEdits';
import { buildTeamCsv, parsePlayerSheet, TEAM_TEMPLATE } from '../sheet/playerSheet';
import { describeSaved, downloadCsv, SheetUpload } from '../sheet/SheetUpload';
import type { TeamPanelContext } from './TeamPanels';
import type { TeamForm } from './useTeamForm';

/** 내 팀의 선수 기록과 타순을 파일로 저장하고 불러온다. */
export function TeamSheetRow({ team, teamForm }: { team: TeamPanelContext; teamForm: TeamForm }) {
  const { value, isDirty, canSave } = teamForm;
  const { savedLineup } = team;

  const upload = async (rows: string[][], userId?: string) => {
    if (team.id && isDirty) return ['저장하지 않은 팀 정보가 있습니다. 먼저 저장해주세요.'];
    if (userId && !team.id && !canSave) return ['팀 이름과 연도를 먼저 입력해주세요.'];

    const lineup = savedLineup?.creatorId === userId ? savedLineup : undefined;
    const league = value.yearlyLeagueId ? await db.getYearlyLeagueById(value.yearlyLeagueId) : null;
    const parsed = parsePlayerSheet(rows, { kind: 'team', leagueStats: league?.stats, lineupOrder: lineup?.playerIds });
    if (parsed.errors.length) return parsed.errors;
    if (!userId) {
      if (parsed.players.some(({ id }) => id)) return ['선수 id가 있는 파일은 로그인한 뒤에 올릴 수 있습니다.'];
      team.onSheetDraft?.(parsed.players, league?.year ?? value.year);
      alert(`선수 ${parsed.players.length}명을 화면에 넣었습니다. 저장하려면 로그인해주세요.`);
      return;
    }
    const limitError = await db.explainPlayerLimit(parsed.players.filter(({ id }) => !id).length);
    if (limitError) return [limitError];

    const saved = await db.saveTeamSheet({
      teamId: team.id, name: value.name.trim(), year: league?.year ?? value.year, yearlyLeagueId: value.yearlyLeagueId,
      lineupId: lineup?.id, rosterIds: team.id ? [] : value.roster.map(({ id }) => id), players: parsed.players, isPrivate: value.isPrivate,
    });
    recordAnalysisEdit('/team', saved.teamId);
    alert(describeSaved(parsed));
    team.onSheetSaved(saved);
  };

  const download = async () => {
    const user = await db.getCurrentUser();
    const own = team.players.filter((player) => user && player.creatorId === user.id);
    const excluded = team.players.length - own.length;
    if (excluded && !confirm(`내가 등록하지 않은 선수 ${excluded}명은 파일에 넣지 않습니다. 계속하시겠습니까?`)) return;
    await downloadCsv(buildTeamCsv(own, savedLineup?.playerIds), `${value.name}-${value.year}.csv`);
  };

  return (
    <SheetUpload label="선수 파일" onUpload={upload} allowGuest={Boolean(team.onSheetDraft)}>
      {team.id && <Button onClick={download} style={{ margin: 0 }}>CSV 저장</Button>}
      <Button onClick={() => downloadCsv(TEAM_TEMPLATE, '팀 양식.csv')} style={{ margin: 0 }}>양식 받기</Button>
    </SheetUpload>
  );
}
