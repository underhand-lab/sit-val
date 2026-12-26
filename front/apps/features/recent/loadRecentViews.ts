import { db } from '../../services/db';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import type { RecentView } from '../../services/recentViews';
import { leaguePath, lineupPath, playerPath, teamPath, userTeamLabel } from '../hierarchy/trail';
import type { SearchItem } from '../search/searchItems';

const LOADERS: Record<RecentView['path'], (id: string) => Promise<SearchItem | null>> = {
  '/league': async (id) => {
    const league = await db.getYearlyLeagueRef(id);
    return league && { id, kind: '리그', name: league.name, year: league.year, parent: '', to: leaguePath(id) };
  },
  '/team': async (id) => {
    const team = await db.getYearlyTeamRef(id);
    return team && { id, kind: '팀', name: team.name, year: team.year, league: team.league?.name, parent: userTeamLabel(team), to: teamPath(id) };
  },
  '/player': async (id) => {
    const player = await db.getYearlyPlayerById(id);
    return player && {
      id, kind: '선수', name: player.name, year: player.year, league: player.leagueName,
      parent: getPlayerAffiliations([player]).get(id) ?? '', to: playerPath(id),
    };
  },
  '/lineup': async (id) => {
    const lineup = await db.getYearlyLineupById(id);
    const team = lineup?.yearlyTeamId ? await db.getYearlyTeamRef(lineup.yearlyTeamId) : null;
    return lineup && { id, kind: '라인업', name: lineup.name, year: lineup.year, league: team?.league?.name, parent: team?.name ?? '', to: lineupPath(id) };
  },
};

/** 지워졌거나 볼 수 없게 된 자료는 뺀다. key는 RecentView 목록의 JSON이다. */
export async function loadRecentViews(key: string): Promise<SearchItem[]> {
  const views = JSON.parse(key) as RecentView[];
  const items = await Promise.all(views.map(({ path, id }) => LOADERS[path](id).catch(() => null)));
  return items.filter((item): item is SearchItem => item !== null);
}
