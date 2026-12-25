import { BatterStats } from '@sit-val/types/BatterStats';
import { db } from '../../services/db';
import type { YearlyTeamRef } from '../../services/db/hierarchyRepository';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import type { YearlyLineup } from '@packages/sit-val/types/Database';
import { calculateQualifiedPa } from '../league/qualifying';
import type { LineupDraft } from '../../pages/hooks/useLineupPageModel';

const LINEUP_SIZE = 9;

export interface TeamOverview {
  ref: YearlyTeamRef;
  players: NamedYearlyPlayer[];
  lineups: YearlyLineup[];
  /** 속한 리그의 규정 타석 */
  qualifiedPa?: number;
  defaultLineupId?: string;
  /** 대표 라인업이 없을 때만 있다. */
  draft?: LineupDraft;
}

function pickRegulars(players: NamedYearlyPlayer[]): NamedYearlyPlayer[] {
  return players
    .map((player) => ({ player, pa: new BatterStats(player.stats).pa }))
    .filter(({ pa }) => pa > 0)
    .sort((a, b) => b.pa - a.pa || a.player.id.localeCompare(b.player.id))
    .slice(0, LINEUP_SIZE)
    .map(({ player }) => player);
}

export async function loadTeam(id: string): Promise<TeamOverview | null> {
  const ref = await db.getYearlyTeamRef(id);
  if (!ref) return null;
  const [roster, lineups, runnerStats, league] = await Promise.all([
    db.getTeamWithPlayers(ref.teamId, ref.year), db.getLineupsByTeam(id), db.getTeamRunnerStats(id),
    db.getYearlyLeagueById(ref.league.id),
  ]);
  const players = roster.players as NamedYearlyPlayer[];
  const qualifiedPa = league ? calculateQualifiedPa(league) : undefined;
  const defaultLineupId = roster.team?.defaultLineupId ?? undefined;
  if (defaultLineupId) return { ref, players, lineups, qualifiedPa, defaultLineupId };

  const regulars = pickRegulars(players);
  const draft: LineupDraft = {
    name: `${ref.name} 라인업`, year: ref.year, yearlyTeamId: id, runnerStats,
    playerIds: regulars.map((player) => player.id), players: regulars,
  };
  return { ref, players, lineups, qualifiedPa, draft };
}
