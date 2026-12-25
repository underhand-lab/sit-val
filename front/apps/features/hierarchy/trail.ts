import type { MouseEvent } from 'react';
import type { YearlyLeagueRef, YearlyTeamRef } from '../../services/db/hierarchyRepository';

export type Crumb = { label: string } & (
  | { to: string; onSelect?: undefined }
  | { to?: undefined; onSelect: (event: MouseEvent<HTMLElement>) => void }
);

export const leaguePath = (id: string) => `/league?id=${encodeURIComponent(id)}`;
export const teamPath = (id: string) => `/team?id=${encodeURIComponent(id)}`;
export const lineupPath = (id: string) => `/lineup?id=${encodeURIComponent(id)}`;
export const playerPath = (id: string, teamId?: string) =>
  `/player?id=${encodeURIComponent(id)}${teamId ? `&team=${encodeURIComponent(teamId)}` : ''}`;

export const teamParentLabel = (team: YearlyTeamRef) => `${team.league.name}${team.creatorId ? ' · 사용자 팀' : ''}`;

export const leagueLabel = (league: YearlyLeagueRef) => `${league.name} ${league.year}`;

export const leagueCrumb = (league: YearlyLeagueRef): Crumb => ({ label: leagueLabel(league), to: leaguePath(league.id) });
export const teamCrumb = (team: YearlyTeamRef): Crumb => ({ label: team.name, to: teamPath(team.id) });

export function pickTeamId(teamIds: string[], enteredFrom: string | null, rosterTeamIds: string[] = teamIds): string | undefined {
  return enteredFrom && (teamIds.includes(enteredFrom) || rosterTeamIds.includes(enteredFrom)) ? enteredFrom : teamIds[teamIds.length - 1];
}
