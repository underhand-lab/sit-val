import type { MouseEvent } from 'react';
import type { YearlyLeagueRef, YearlyTeamRef } from '../../services/db/hierarchyRepository';

/** 경로에서 같은 종류의 다른 항목을 찾을 때의 기준. 상위가 있으면 그 안의 것을 먼저 보여준다. */
export interface SwitchTarget {
  kind: '리그' | '팀' | '선수';
  id: string;
  leagueId?: string;
  teamId?: string;
}

export type Crumb = { label: string; target?: SwitchTarget } & (
  | { to: string; onSelect?: undefined }
  | { to?: undefined; onSelect: (event: MouseEvent<HTMLElement>) => void }
);

export const leaguePath = (id: string) => `/league?id=${encodeURIComponent(id)}`;
export const teamPath = (id: string) => `/team?id=${encodeURIComponent(id)}`;
export const lineupPath = (id: string) => `/lineup?id=${encodeURIComponent(id)}`;
export const playerPath = (id: string, teamId?: string) =>
  `/player?id=${encodeURIComponent(id)}${teamId ? `&team=${encodeURIComponent(teamId)}` : ''}`;

export const userTeamLabel = (team: YearlyTeamRef) => team.creatorId ? '사용자 팀' : '';

export const leagueLabel = (league: YearlyLeagueRef) => `${league.name} ${league.year}`;

export const teamTarget = (team: YearlyTeamRef): SwitchTarget => ({ kind: '팀', id: team.id, leagueId: team.league?.id });

export const leagueCrumb = (league: YearlyLeagueRef): Crumb => ({
  label: leagueLabel(league), to: leaguePath(league.id), target: { kind: '리그', id: league.id },
});
/** 리그가 없으면 경로에 연도가 나오지 않으므로 이름에 붙인다. */
export const teamTitle = (team: YearlyTeamRef) => team.league ? team.name : `${team.name} (${team.year})`;
export const teamCrumb = (team: YearlyTeamRef): Crumb => ({ label: teamTitle(team), to: teamPath(team.id), target: teamTarget(team) });

export function pickTeamId(teamIds: string[], enteredFrom: string | null, rosterTeamIds: string[] = teamIds): string | undefined {
  return enteredFrom && (teamIds.includes(enteredFrom) || rosterTeamIds.includes(enteredFrom)) ? enteredFrom : teamIds[teamIds.length - 1];
}
