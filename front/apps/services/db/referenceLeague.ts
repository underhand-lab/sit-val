import type { ExtendedBatterStats, YearlyLeague, YearlyPlayer } from '@packages/sit-val/types/Database';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import { hierarchyRepository } from './hierarchyRepository';
import { leagueRepository } from './leagueRepository';
import { lineupRepository } from './lineupRepository';
import { playerRepository } from './playerRepository';

export interface ReferenceLeague {
  league: YearlyLeague;
  /** 연동한 리그가 없어 팀원 기록을 합쳐 쓴 경우 참 */
  isTeamAverage: boolean;
}

const KEYS = ['1B', '2B', '3B', 'hr', 'bb', 'hbp', 'so', 'go', 'fo', 'sf', 'sh', 'r', 'rbi'] as const;

export const sumStats = (players: Pick<YearlyPlayer, 'stats'>[]) => Object.fromEntries(
  KEYS.map((key) => [key, players.reduce((sum, { stats }) => sum + (stats[key] || 0), 0)]),
) as unknown as ExtendedBatterStats;

/** 안타나 아웃이 하나도 없으면 리그 대비 지표를 계산할 수 없다. */
function isComparable(stats: ExtendedBatterStats) {
  const hits = stats['1B'] + stats['2B'] + stats['3B'] + stats.hr;
  return hits > 0 && new BatterStats(stats).pa > hits + stats.bb + stats.hbp;
}

async function loadTeamAverage(yearlyTeamId: string, teamId: string, year: number): Promise<ReferenceLeague | null> {
  const [{ players }, { runnerStats }] = await Promise.all([
    playerRepository.getTeamWithPlayers(teamId, year), lineupRepository.getTeamCommonRunner(yearlyTeamId),
  ]);
  const stats = sumStats(players);
  if (!isComparable(stats)) return null;
  return { isTeamAverage: true, league: { id: '', leagueId: '', year, stats, runnerStats, creatorId: '' } };
}

export const referenceLeagueRepository = {
  /** 선수를 비교할 리그. 선수의 리그, 팀의 리그, 팀 평균 순서로 찾는다. */
  async getReferenceLeague(yearlyLeagueId?: string, yearlyTeamId?: string): Promise<ReferenceLeague | null> {
    if (yearlyLeagueId) {
      const league = await leagueRepository.getYearlyLeagueById(yearlyLeagueId);
      return league && { league, isTeamAverage: false };
    }
    const team = yearlyTeamId ? await hierarchyRepository.getYearlyTeamRef(yearlyTeamId) : null;
    if (!team) return null;
    if (team.yearlyLeagueId) return this.getReferenceLeague(team.yearlyLeagueId);
    return loadTeamAverage(team.id, team.teamId, team.year);
  },
};
