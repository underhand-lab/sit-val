import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';

export type MyItemKind = 'league' | 'team' | 'player' | 'lineup';

export interface MyItem {
  id: string;
  name: string;
  year: number;
  /** 리그 자신이거나 리그가 없으면 비어 있다. */
  leagueName: string;
  isPrivate: boolean;
}

export const MY_ITEMS_PAGE_SIZE = 20;

const LEAGUE = 'league_seasons(leagues(name))';
const SOURCES: Record<MyItemKind, { table: string; columns: string; map: (row: any) => Pick<MyItem, 'name' | 'leagueName'> }> = {
  league: {
    table: 'league_seasons', columns: 'id, year, leagues(name)',
    map: (row) => ({ name: row.leagues?.name ?? '', leagueName: '' }),
  },
  team: {
    table: 'team_seasons', columns: `id, year, teams(name), ${LEAGUE}`,
    map: (row) => ({ name: row.teams?.name ?? '', leagueName: row.league_seasons?.leagues?.name ?? '' }),
  },
  player: {
    table: 'player_seasons', columns: `id, year, players(name), ${LEAGUE}`,
    map: (row) => ({ name: row.players?.name ?? '', leagueName: row.league_seasons?.leagues?.name ?? '' }),
  },
  lineup: {
    table: 'lineups', columns: `id, year, name, team_seasons!lineups_team_season_id_fkey(${LEAGUE})`,
    map: (row) => ({ name: row.name, leagueName: row.team_seasons?.league_seasons?.leagues?.name ?? '' }),
  },
};

export const myItemsRepository = {
  /** 내가 만든 항목을 최근 연도부터 한 쪽씩 불러온다. page는 1부터 시작한다. */
  async getMyItems(kind: MyItemKind, page: number): Promise<{ items: MyItem[]; total: number }> {
    const user = await authRepository.getCurrentUser();
    if (!user) return { items: [], total: 0 };
    const { table, columns, map } = SOURCES[kind];
    const from = (page - 1) * MY_ITEMS_PAGE_SIZE;
    const { data, count, error } = await supabase.from(table).select(`${columns}, security_level`, { count: 'exact' })
      .eq('creator_id', user.id)
      .order('year', { ascending: false }).order('id', { ascending: false })
      .range(from, from + MY_ITEMS_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    return { items: (data ?? []).map((row: any) => ({ id: row.id, year: row.year, isPrivate: row.security_level > 0, ...map(row) })), total: count ?? 0 };
  },
};
