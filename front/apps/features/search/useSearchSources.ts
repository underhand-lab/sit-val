import { useEffect, useState } from 'react';
import { db } from '../../services/db';
import type { SearchSources } from './searchItems';

const readCached = (): SearchSources => ({
  leagues: db.getSyncCache('allYearlyLeagueRefs') ?? [],
  teams: db.getSyncCache('allYearlyTeamRefs') ?? [],
  players: db.getSyncCache('allYearlyPlayersWithNames') ?? [],
  lineups: db.getSyncCache('allYearlyLineups') ?? [],
});

/** 네 목록을 따로 불러와 먼저 온 것부터 보여준다. 일부가 실패해도 나머지는 찾을 수 있다. */
export function useSearchSources() {
  const [sources, setSources] = useState(readCached);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const load = async <K extends keyof SearchSources>(key: K, label: string, fetch: () => Promise<SearchSources[K]>) => {
      try {
        const data = await fetch();
        if (active) setSources((previous) => ({ ...previous, [key]: data }));
      } catch (error) {
        console.error(`${label} 목록을 불러오지 못했습니다.`, error);
        if (active) setFailed((previous) => [...previous, label]);
      }
    };
    setFailed([]);
    Promise.all([
      load('leagues', '리그', db.getAllYearlyLeagueRefs),
      load('teams', '팀', db.getAllYearlyTeamRefs),
      load('players', '선수', db.getAllYearlyPlayersWithNames),
      load('lineups', '라인업', db.getAllYearlyLineups),
    ]).then(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  return { sources, isLoading, failed };
}
