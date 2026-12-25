import { supabase } from '../supabaseClient';
import { cacheStore } from './cache';
import { allRows, rows } from './pagedRows';

export interface YearlyLeagueRef {
  id: string;
  leagueId: string;
  name: string;
  year: number;
}

export interface YearlyTeamRef {
  id: string;
  teamId: string;
  name: string;
  year: number;
  /** 공용 팀은 비어 있다. */
  creatorId: string;
  league: YearlyLeagueRef;
}

export interface YearlyTeamSummary {
  id: string;
  name: string;
  creatorId: string;
  playerCount: number;
  lineupCount: number;
}

const LEAGUE_COLUMNS = 'id, league_id, year, leagues(name)';

const mapLeague = (row: Record<string, any>): YearlyLeagueRef => ({
  id: row.id, leagueId: row.league_id, name: row.leagues?.name ?? row.league_id, year: row.year,
});

const TEAM_COLUMNS = `id, team_id, year, creator_id, teams(name), league_seasons(${LEAGUE_COLUMNS})`;

const mapTeam = (row: Record<string, any>): YearlyTeamRef => ({
  id: row.id, teamId: row.team_id, name: row.teams?.name ?? row.team_id, year: row.year,
  creatorId: row.creator_id ?? '', league: mapLeague(row.league_seasons),
});

const cached = async <T>(key: string, load: () => Promise<T | null>): Promise<T | null> => {
  const hit = cacheStore.get<T>(key);
  if (hit) return hit;
  const value = await load();
  if (value) cacheStore.set(key, value);
  return value;
};

export const hierarchyRepository = {
  getYearlyLeagueRef(id: string) {
    return cached(`yearlyLeagueRef_${id}`, async () => {
      const found = await rows<Record<string, any>>(supabase.from('league_seasons').select(LEAGUE_COLUMNS).eq('id', id).limit(1));
      return found[0] ? mapLeague(found[0]) : null;
    });
  },

  getYearlyTeamRef(id: string) {
    return cached<YearlyTeamRef>(`yearlyTeamRef_${id}`, async () => {
      const [row] = await rows<Record<string, any>>(supabase.from('team_seasons')
        .select(TEAM_COLUMNS).eq('id', id).limit(1));
      return row?.league_seasons ? mapTeam(row) : null;
    });
  },

  async getAllYearlyLeagueRefs(): Promise<YearlyLeagueRef[]> {
    const found = await allRows<Record<string, any>>((from, to) =>
      supabase.from('league_seasons').select(LEAGUE_COLUMNS).order('id').range(from, to));
    const result = found.map(mapLeague);
    cacheStore.set('allYearlyLeagueRefs', result);
    return result;
  },

  async getAllYearlyTeamRefs(): Promise<YearlyTeamRef[]> {
    const found = await allRows<Record<string, any>>((from, to) =>
      supabase.from('team_seasons').select(TEAM_COLUMNS).order('id').range(from, to));
    const result = found.filter((row) => row.league_seasons).map(mapTeam);
    cacheStore.set('allYearlyTeamRefs', result);
    return result;
  },

  async getTeamsByLeague(yearlyLeagueId: string): Promise<YearlyTeamSummary[]> {
    const found = await rows<Record<string, any>>(supabase.from('team_seasons')
      .select('id, team_id, creator_id, teams(name), player_team_seasons(count), lineups!lineups_team_season_id_fkey(count)')
      .eq('league_season_id', yearlyLeagueId));
    return found.map((row) => ({
      id: row.id,
      name: row.teams?.name ?? row.team_id,
      creatorId: row.creator_id ?? '',
      playerCount: row.player_team_seasons?.[0]?.count ?? 0,
      lineupCount: row.lineups?.[0]?.count ?? 0,
    })).sort((a, b) => Number(Boolean(a.creatorId)) - Number(Boolean(b.creatorId)) || a.name.localeCompare(b.name));
  },
};
