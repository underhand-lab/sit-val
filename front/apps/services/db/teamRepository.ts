import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { cacheStore } from './cache';
import { hierarchyRepository, type YearlyLeagueRef, type YearlyTeamRef } from './hierarchyRepository';
import { pickRunnerStats } from './mappers';
import { rows } from './pagedRows';
import { createRosterLinkId } from './rosterLink';

export interface TeamSaveData {
  /** 비어 있으면 새 팀 */
  id?: string;
  name: string;
  yearlyLeagueId: string;
  playerIds: string[];
}

type SeasonRow = Record<string, any>;

const run = async (query: PromiseLike<{ error: { message: string } | null }>) => {
  const { error } = await query;
  if (error) throw new Error(error.message);
};

const rosterLinks = (yearlyTeamId: string, playerIds: string[]) => playerIds.map((playerId) => ({
  id: createRosterLinkId(yearlyTeamId, playerId), player_season_id: playerId, team_season_id: yearlyTeamId,
}));

async function insertTeam(data: TeamSaveData, league: YearlyLeagueRef, userId: string, source?: SeasonRow) {
  const teamId = `team-${crypto.randomUUID()}`;
  const id = `${teamId}-${league.year}`;
  await run(supabase.from('teams').insert([{ id: teamId, code: teamId, name: data.name }]));
  try {
    await run(supabase.from('team_seasons').insert([{
      ...(source ? pickRunnerStats(source) : {}),
      id, team_id: teamId, league_season_id: league.id, year: league.year, creator_id: userId,
      default_lineup_id: source?.default_lineup_id ?? null,
    }]));
    if (data.playerIds.length) await run(supabase.from('player_team_seasons').insert(rosterLinks(id, data.playerIds)));
  } catch (error) {
    await supabase.from('team_seasons').delete().eq('id', id);
    await supabase.from('teams').delete().eq('id', teamId);
    throw error;
  }
  return id;
}

async function updateTeam(data: TeamSaveData, league: YearlyLeagueRef, season: SeasonRow) {
  await run(supabase.from('teams').update({ name: data.name }).eq('id', season.team_id));
  await run(supabase.from('team_seasons').update({ league_season_id: league.id, year: league.year }).eq('id', season.id));
  const links = await rows<{ player_season_id: string }>(supabase.from('player_team_seasons').select('player_season_id').eq('team_season_id', season.id));
  const linked = new Set(links.map((link) => link.player_season_id));
  const kept = new Set(data.playerIds);
  const added = data.playerIds.filter((playerId) => !linked.has(playerId));
  const removed = [...linked].filter((playerId) => !kept.has(playerId));
  if (added.length) await run(supabase.from('player_team_seasons').insert(rosterLinks(season.id, added)));
  if (removed.length) await run(supabase.from('player_team_seasons').delete().eq('team_season_id', season.id).in('player_season_id', removed));
  return season.id as string;
}

export const teamRepository = {
  /** 내 팀은 수정하고, 내 것이 아니면 원본을 두고 내 사본을 만든다. */
  async saveYearlyTeam(data: TeamSaveData): Promise<YearlyTeamRef> {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('팀을 저장하려면 로그인해주세요.');
    const league = await hierarchyRepository.getYearlyLeagueRef(data.yearlyLeagueId);
    if (!league) throw new Error('팀이 속할 리그를 선택해주세요.');
    const [season] = data.id ? await rows<SeasonRow>(supabase.from('team_seasons').select('*').eq('id', data.id).limit(1)) : [];
    if (data.id && !season) throw new Error('저장할 팀을 찾을 수 없습니다.');

    const id = season?.creator_id === user.id
      ? await updateTeam(data, league, season)
      : await insertTeam(data, league, user.id, season);
    [`yearlyTeamRef_${id}`, 'allYearlyTeamRefs', 'allYearlyPlayersWithNames'].forEach(cacheStore.clear);
    const saved = await hierarchyRepository.getYearlyTeamRef(id);
    return saved ?? { id, teamId: id, name: data.name, year: league.year, creatorId: user.id, league };
  },
};
