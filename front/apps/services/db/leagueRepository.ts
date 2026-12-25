import { League, YearlyLeague } from '@packages/sit-val/types/Database';
import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { cacheStore } from './cache';
import { pickBatterStats, pickRunnerStats, transformBatterStats } from './mappers';
import { toSaveError } from './saveError';

const mapLeagueSeasonRow = (row: any): YearlyLeague | null => {
  const transformed = transformBatterStats(row) as any;
  if (!transformed) return null;
  return {
    id: transformed.id,
    leagueId: transformed.league_id,
    year: transformed.year,
    stats: transformed.stats,
    runnerStats: pickRunnerStats(row) as any,
    games: row.games,
    qualifiedPaPerGame: row.qualified_pa_per_game,
    creatorId: transformed.creator_id || '',
  };
};

const DUPLICATE_LEAGUE_MESSAGE = '같은 리그와 연도의 기록이 이미 있어 저장할 수 없습니다. 연도를 바꿔주세요.';

async function resolveLeagueId(input: string): Promise<string> {
  const { data, error } = await supabase.from('leagues').select('id, code, name');
  if (error) throw error;
  const name = input.trim().toLowerCase();
  const league = (data || []).find((row) => [row.id, row.code, row.name].some((value) => value?.toLowerCase() === name));
  if (!league) throw new Error(`등록되지 않은 리그입니다. 사용할 수 있는 리그: ${(data || []).map((row) => row.name).join(', ')}`);
  return league.id;
}

export const leagueRepository = {
  getSyncCache: cacheStore.get,

  async getLeagues() {
    const { data, error } = await supabase.from('leagues').select('*');
    if (error) throw error;
    return (data || []).map((league) => ({
      id: league.id,
      code: league.code,
      name: league.name,
    })) as League[];
  },

  async getYearlyLeagues(leagueId: string) {
    const { data, error } = await supabase
      .from('league_seasons')
      .select('*')
      .eq('league_id', leagueId);
    if (error) throw error;
    const result = (data || []).map(mapLeagueSeasonRow).filter(Boolean) as YearlyLeague[];
    cacheStore.set(`yearlyLeagues_${leagueId}`, result);
    return result;
  },

  async getAllYearlyLeagues() {
    const { data, error } = await supabase.from('league_seasons').select('*');
    if (error) throw error;
    const result = (data || []).map(mapLeagueSeasonRow).filter(Boolean) as YearlyLeague[];
    cacheStore.set('allYearlyLeagues', result);
    return result;
  },

  async getRecentYearlyLeagues(limit = 5) {
    const { data, error } = await supabase
      .from('league_seasons')
      .select('*')
      .order('year', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map(mapLeagueSeasonRow).filter(Boolean) as YearlyLeague[];
  },

  async getMyYearlyLeagues(limit = 5) {
    const user = await authRepository.getCurrentUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('league_seasons')
      .select('*')
      .eq('creator_id', user.id)
      .order('year', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map(mapLeagueSeasonRow).filter(Boolean) as YearlyLeague[];
  },

  async getYearlyLeagueById(id: string) {
    const { data, error } = await supabase.from('league_seasons').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    const transformed = mapLeagueSeasonRow(data);
    if (transformed) cacheStore.set(`yearlyLeague_${id}`, transformed);
    return transformed;
  },

  /** id가 없으면 새 기록을 만들고, 있으면 내 기록일 때만 수정한다. */
  async saveYearlyLeague(data: Omit<YearlyLeague, 'creatorId'>) {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('로그인이 필요합니다.');

    if (data.id) {
      const existing = await this.getYearlyLeagueById(data.id);
      if (!existing) throw new Error('저장할 리그를 찾을 수 없습니다.');
      if (existing.creatorId !== user.id) throw new Error('내가 만든 리그만 수정할 수 있습니다.');
    }
    const leagueId = await resolveLeagueId(data.leagueId);
    const payload = {
      league_id: leagueId,
      year: data.year,
      creator_id: user.id,
      ...pickBatterStats(data.stats),
      ...pickRunnerStats(data.runnerStats ?? null),
      ...(data.games === undefined ? {} : { games: data.games }),
      ...(data.qualifiedPaPerGame === undefined ? {} : { qualified_pa_per_game: data.qualifiedPaPerGame }),
    };

    if (data.id) {
      const { error } = await supabase
        .from('league_seasons')
        .update(payload)
        .eq('id', data.id);
      if (error) throw toSaveError(error, DUPLICATE_LEAGUE_MESSAGE);
      cacheStore.clear(`yearlyLeague_${data.id}`);
      cacheStore.clear(`yearlyLeagues_${leagueId}`);
      cacheStore.clear('allYearlyLeagues');
      return { mode: 'modify', id: data.id } as const;
    }

    const newId = `${leagueId}-${data.year}-${Date.now()}`;
    const { error } = await supabase
      .from('league_seasons')
      .insert([{ ...payload, id: newId }]);
    if (error) throw toSaveError(error, DUPLICATE_LEAGUE_MESSAGE);
    cacheStore.clear(`yearlyLeagues_${leagueId}`);
    cacheStore.clear('allYearlyLeagues');
    return { mode: 'create', id: newId } as const;
  },

  async deleteYearlyLeague(id: string) {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('로그인이 필요합니다.');

    const item = await this.getYearlyLeagueById(id);
    const { error } = await supabase
      .from('league_seasons')
      .delete()
      .eq('id', id)
      .eq('creator_id', user.id);
    if (error) throw error;
    cacheStore.clear(`yearlyLeague_${id}`);
    if (item) cacheStore.clear(`yearlyLeagues_${item.leagueId}`);
    cacheStore.clear('allYearlyLeagues');
  },
};
