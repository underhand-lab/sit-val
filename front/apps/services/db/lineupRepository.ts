import { RunnerStats, YearlyLineup } from '@packages/sit-val/types/Database';
import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { cacheStore } from './cache';
import { pickRunnerStats } from './mappers';
import { DEFAULT_COMMON_RUNNER, DEFAULT_RUNNER_STATS, resolveCommonRunner, type CommonRunner } from '../commonRunnerStats';
import { isLineupPlayerId } from '../lineupPlayerId';

const getLineupSlots = async (lineupIds: string[]) => {
  if (lineupIds.length === 0) return new Map<string, string[]>();
  const { data, error } = await supabase
    .from('lineup_slots')
    .select('lineup_id, slot_number, player_season_id')
    .in('lineup_id', lineupIds)
    .order('slot_number', { ascending: true });
  if (error) throw error;

  const slotMap = new Map<string, string[]>();
  (data || []).forEach((slot) => {
    const existing = slotMap.get(slot.lineup_id) || [];
    existing[slot.slot_number - 1] = slot.player_season_id;
    slotMap.set(slot.lineup_id, existing);
  });
  return slotMap;
};

const getLeagueSeasonRunnerRows = async (leagueSeasonIds: string[]) => {
  if (leagueSeasonIds.length === 0) return new Map<string, Record<string, unknown> | null>();
  const { data, error } = await supabase
    .from('league_seasons')
    .select('*')
    .in('id', leagueSeasonIds);
  if (error) throw error;
  return new Map((data || []).map((row) => [row.id as string, pickRunnerStats(row)]));
};

const getTeamSeasonRunnerMap = async (teamSeasonIds: string[]) => {
  if (teamSeasonIds.length === 0) return new Map<string, CommonRunner>();
  const { data, error } = await supabase
    .from('team_seasons')
    .select('*')
    .in('id', teamSeasonIds);
  if (error) throw error;

  const leagueRows = await getLeagueSeasonRunnerRows(
    Array.from(new Set((data || []).map((row) => row.league_season_id).filter(Boolean)))
  );

  return new Map((data || []).map((row) => [
    row.id as string,
    resolveCommonRunner({ team: pickRunnerStats(row), league: leagueRows.get(row.league_season_id) }),
  ]));
};

const mapLineupRow = async (row: any): Promise<(YearlyLineup & CommonRunner) | null> => {
  if (!row) return null;
  const [slotMap, teamRunnerMap] = await Promise.all([
    getLineupSlots([row.id]),
    getTeamSeasonRunnerMap([row.team_season_id]),
  ]);

  return {
    id: row.id,
    name: row.name,
    year: row.year,
    playerIds: Array.from({ length: 9 }, (_, index) => slotMap.get(row.id)?.[index] || ''),
    ...(teamRunnerMap.get(row.team_season_id) ?? DEFAULT_COMMON_RUNNER),
    creatorId: row.creator_id || '',
    yearlyTeamId: row.team_season_id,
    securityLevel: row.security_level ?? 0,
  };
};

const mapLineupRows = async (rows: any[]): Promise<(YearlyLineup & CommonRunner)[]> => {
  const lineupIds = rows.map((row) => row.id);
  const teamSeasonIds = Array.from(new Set(rows.map((row) => row.team_season_id)));
  const [slotMap, teamRunnerMap] = await Promise.all([
    getLineupSlots(lineupIds),
    getTeamSeasonRunnerMap(teamSeasonIds),
  ]);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    year: row.year,
    playerIds: Array.from({ length: 9 }, (_, index) => slotMap.get(row.id)?.[index] || ''),
    ...(teamRunnerMap.get(row.team_season_id) ?? DEFAULT_COMMON_RUNNER),
    creatorId: row.creator_id || '',
    yearlyTeamId: row.team_season_id,
    securityLevel: row.security_level ?? 0,
  }));
};

const resolveTeamSeasonId = async (lineup: Omit<YearlyLineup, 'creatorId'>, existing?: YearlyLineup | null) => {
  if (existing?.yearlyTeamId) return existing.yearlyTeamId;
  if (lineup.yearlyTeamId) return lineup.yearlyTeamId;

  const firstPlayerId = lineup.playerIds.find(isLineupPlayerId);
  if (firstPlayerId) {
    const { data: joinRows, error } = await supabase
      .from('player_team_seasons')
      .select('team_season_id')
      .eq('player_season_id', firstPlayerId)
      .limit(2);
    if (error) throw error;
    // 소속팀이 여럿이면 어느 팀의 라인업인지 알 수 없다.
    if (joinRows?.length === 1) return joinRows[0].team_season_id;
  }

  throw new Error('라인업을 저장할 팀을 정할 수 없습니다. 라인업 정보 편집의 기본 정보에서 팀을 선택해주세요.');
};

export const lineupRepository = {
  async saveLineupRunnerStats() {
    return;
  },

  async getLineupRunnerStats(): Promise<RunnerStats | null> {
    return { ...DEFAULT_RUNNER_STATS };
  },

  async getTeamCommonRunner(yearlyTeamId: string): Promise<CommonRunner> {
    return (await getTeamSeasonRunnerMap([yearlyTeamId])).get(yearlyTeamId) ?? DEFAULT_COMMON_RUNNER;
  },

  async getLeagueCommonRunner(yearlyLeagueId: string): Promise<CommonRunner> {
    return resolveCommonRunner({ league: (await getLeagueSeasonRunnerRows([yearlyLeagueId])).get(yearlyLeagueId) });
  },

  async getYearlyLineupById(id: string) {
    const { data, error } = await supabase.from('lineups').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    const transformed = await mapLineupRow(data);
    if (transformed) cacheStore.set(`yearlyLineup_${id}`, transformed);
    return transformed;
  },

  async getAllYearlyLineups() {
    const { data, error } = await supabase.from('lineups').select('*');
    if (error) throw error;
    const result = await mapLineupRows(data || []);
    cacheStore.set('allYearlyLineups', result);
    return result;
  },

  async getLineupsByTeam(yearlyTeamId: string) {
    const { data, error } = await supabase.from('lineups').select('*').eq('team_season_id', yearlyTeamId).order('name');
    if (error) throw error;
    return mapLineupRows(data || []);
  },

  async getRecentYearlyLineups(limit = 5) {
    const { data, error } = await supabase
      .from('lineups')
      .select('*')
      .order('year', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return mapLineupRows(data || []);
  },

  async saveYearlyLineup(data: Omit<YearlyLineup, 'creatorId'>) {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('로그인이 필요합니다.');

    const existing = data.id ? await this.getYearlyLineupById(data.id) : null;
    const teamSeasonId = await resolveTeamSeasonId(data, existing);
    const canModify = existing && existing.creatorId === user.id;
    const targetId = canModify ? data.id : `lineup-${Date.now()}`;

    const payload = {
      id: targetId,
      team_season_id: teamSeasonId,
      name: data.name,
      year: data.year,
      creator_id: user.id,
      is_default: false,
    };

    if (canModify) {
      const { error } = await supabase.from('lineups').update(payload).eq('id', targetId);
      if (error) throw error;
    } else {
      const { data: team } = await supabase.from('team_seasons').select('security_level').eq('id', teamSeasonId).maybeSingle();
      const securityLevel = existing?.securityLevel ?? (data.yearlyTeamId ? team?.security_level : 0) ?? 0;
      const { error } = await supabase.from('lineups').insert([{ ...payload, security_level: securityLevel }]);
      if (error) throw new Error(error.message);
    }

    await supabase.from('lineup_slots').delete().eq('lineup_id', targetId);
    const slotRows = data.playerIds
      .slice(0, 9)
      .map((playerSeasonId, index) => ({ playerSeasonId, slotNumber: index + 1 }))
      .filter((slot) => isLineupPlayerId(slot.playerSeasonId))
      .map((slot) => ({
        id: `${targetId}-slot-${slot.slotNumber}`,
        lineup_id: targetId,
        slot_number: slot.slotNumber,
        player_season_id: slot.playerSeasonId,
      }));

    if (slotRows.length > 0) {
      const { error } = await supabase.from('lineup_slots').insert(slotRows);
      if (error) throw error;
    }

    cacheStore.clear(`yearlyLineup_${targetId}`);
    cacheStore.clear('allYearlyLineups');
    return { mode: canModify ? 'modify' : 'fork', id: targetId } as const;
  },

  async deleteYearlyLineup(id: string) {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('로그인이 필요합니다.');

    const { error } = await supabase.from('lineups').delete().eq('id', id).eq('creator_id', user.id);
    if (error) throw error;
    cacheStore.clear(`yearlyLineup_${id}`);
    cacheStore.clear('allYearlyLineups');
  },
};
