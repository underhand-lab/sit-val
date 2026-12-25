import { useEffect, useState } from 'react';
import { db } from '../../services/db';
import { leagueCrumb, teamCrumb, type Crumb } from './trail';

const NO_TRAIL: Crumb[] = [];

/** 리그와 팀으로 상위 경로를 만든다. 팀이 다른 리그에 속하면 리그까지만, 리그가 없으면 팀만 표시한다. */
export function useTrail(yearlyLeagueId?: string, yearlyTeamId?: string): { trail: Crumb[]; isLoading: boolean } {
  const key = `${yearlyLeagueId ?? ''}|${yearlyTeamId ?? ''}`;
  const [state, setState] = useState({ key: '', trail: NO_TRAIL });

  useEffect(() => {
    if (!yearlyLeagueId && !yearlyTeamId) return;
    let active = true;
    const load = async () => {
      const team = yearlyTeamId ? await db.getYearlyTeamRef(yearlyTeamId) : null;
      const leagueId = yearlyLeagueId || team?.league?.id;
      const league = leagueId === team?.league?.id ? team?.league : leagueId ? await db.getYearlyLeagueRef(leagueId) : null;
      if (!active) return;
      const trail = !league ? (team ? [teamCrumb(team)] : NO_TRAIL) : team && team.league?.id === league.id ? [leagueCrumb(league), teamCrumb(team)] : [leagueCrumb(league)];
      setState({ key, trail });
    };
    load().catch((error) => {
      console.error('경로를 불러오지 못했습니다.', error);
      if (active) setState({ key, trail: NO_TRAIL });
    });
    return () => { active = false; };
  }, [key, yearlyLeagueId, yearlyTeamId]);

  const isLoading = Boolean(yearlyLeagueId || yearlyTeamId) && state.key !== key;
  return { trail: state.key === key ? state.trail : NO_TRAIL, isLoading };
}
