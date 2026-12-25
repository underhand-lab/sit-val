import { League, YearlyLeague } from '@packages/sit-val/types/Database';
import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { cacheStore } from './cache';
import { insertLeague, renameLeague, updateLeagueName } from './leagueNames';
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

const clearSeasonCaches = (id: string, leagueId: string) =>
  [`yearlyLeague_${id}`, `yearlyLeagueRef_${id}`, `yearlyLeagues_${leagueId}`, 'allYearlyLeagues', 'allYearlyLeagueRefs'].forEach(cacheStore.clear);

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

  /** id가 없으면 새 기록을 만들고, 있으면 내 기록일 때만 수정한다. newLeagueName이 있으면 그 이름의 리그를 먼저 등록하고, renamedLeagueName이 있으면 연결된 리그의 이름을 바꾼다. */
  async saveYearlyLeague({ newLeagueName, renamedLeagueName, ...data }: Omit<YearlyLeague, 'creatorId'> & { newLeagueName?: string; renamedLeagueName?: string }) {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('로그인이 필요합니다.');

    if (data.id) {
      const existing = await this.getYearlyLeagueById(data.id);
      if (!existing) throw new Error('저장할 리그를 찾을 수 없습니다.');
      if (existing.creatorId !== user.id) throw new Error('내가 만든 리그만 수정할 수 있습니다.');
    }
    if (!newLeagueName && !data.leagueId) throw new Error('리그를 선택하거나 새 이름을 입력해주세요.');
    const leagueId = newLeagueName ? await insertLeague(newLeagueName) : data.leagueId;
    const previousName = !newLeagueName && renamedLeagueName ? await renameLeague(leagueId, renamedLeagueName, user.id) : undefined;
    const payload = {
      league_id: leagueId,
      year: data.year,
      creator_id: user.id,
      ...pickBatterStats(data.stats),
      ...pickRunnerStats(data.runnerStats ?? null),
      ...(data.games === undefined ? {} : { games: data.games }),
      ...(data.qualifiedPaPerGame === undefined ? {} : { qualified_pa_per_game: data.qualifiedPaPerGame }),
    };

    const id = data.id || `${leagueId}-${data.year}-${Date.now()}`;
    const { error } = data.id
      ? await supabase.from('league_seasons').update(payload).eq('id', id)
      : await supabase.from('league_seasons').insert([{ ...payload, id }]);
    if (error) {
      if (newLeagueName) await supabase.from('leagues').delete().eq('id', leagueId);
      if (previousName) await updateLeagueName(leagueId, previousName);
      throw toSaveError(error, DUPLICATE_LEAGUE_MESSAGE);
    }
    // 리그 이름은 팀과 선수 목록 캐시에도 들어 있다.
    if (previousName) cacheStore.clearAll();
    clearSeasonCaches(id, leagueId);
    return { mode: data.id ? 'modify' : 'create', id, leagueId } as const;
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
