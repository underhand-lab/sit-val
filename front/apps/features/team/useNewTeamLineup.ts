import { useEffect, useRef } from 'react';
import type { useLineupPageModel } from '../../pages/hooks/useLineupPageModel';
import { DEFAULT_COMMON_RUNNER } from '../../services/commonRunnerStats';
import { db } from '../../services/db';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { useLoad } from '../hierarchy/useLoad';
import { calculateQualifiedPa } from '../league/qualifying';
import { followRoster } from './pickRegulars';

const loadLeague = async (yearlyLeagueId: string) => {
  const [league, commonRunner] = await Promise.all([db.getYearlyLeagueById(yearlyLeagueId), db.getLeagueCommonRunner(yearlyLeagueId)]);
  return league && { year: league.year, commonRunner, qualifiedPa: calculateQualifiedPa(league) };
};

/** 저장하지 않은 팀의 리그와 선수 목록을 라인업 분석에 반영한다. */
export function useNewTeamLineup(
  { isLoading, setAvailablePlayers, setLineupOrder, setBaseRunner, setSelectedYear }: ReturnType<typeof useLineupPageModel>,
  roster: NamedYearlyPlayer[],
  yearlyLeagueId: string,
  year: number,
) {
  const { data: league } = useLoad(yearlyLeagueId || undefined, loadLeague);
  const applied = useRef<NamedYearlyPlayer[]>([]);

  useEffect(() => {
    if (isLoading || (yearlyLeagueId && !league)) return;
    setBaseRunner(league?.commonRunner ?? DEFAULT_COMMON_RUNNER);
    setSelectedYear(league?.year ?? year);
  }, [isLoading, league, setBaseRunner, setSelectedYear, year, yearlyLeagueId]);

  useEffect(() => {
    if (isLoading || applied.current === roster) return;
    const previous = applied.current;
    applied.current = roster;
    setAvailablePlayers((players) => {
      const known = new Set(players.map((player) => player.id));
      return [...players, ...roster.filter((player) => !known.has(player.id))];
    });
    setLineupOrder((order) => followRoster(order, previous, roster));
  }, [isLoading, roster, setAvailablePlayers, setLineupOrder]);

  return { qualifiedPa: league?.qualifiedPa };
}
