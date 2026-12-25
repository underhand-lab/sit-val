import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { cacheStore } from './cache';
import { hierarchyRepository, type YearlyTeamRef } from './hierarchyRepository';
import { rows } from './pagedRows';
import { levelOf, visibilityRepository } from './visibilityRepository';
import { createRosterLinkId } from './rosterLink';

export interface TeamSaveData {
  /** 비어 있으면 새 팀 */
  id?: string;
  name: string;
  /** 비어 있으면 연동한 리그가 없다. */
  yearlyLeagueId?: string;
  /** 리그를 연동하면 리그의 연도를 쓴다. */
  year: number;
  playerIds: string[];
  isPrivate?: boolean;
}

type SeasonRow = Record<string, any>;
type SeasonLink = { league_season_id: string | null; year: number };

const run = async (query: PromiseLike<{ error: { message: string } | null }>) => {
  const { error } = await query;
  if (error) throw new Error(error.message);
};

const rosterLinks = (yearlyTeamId: string, playerIds: string[]) => playerIds.map((playerId) => ({
  id: createRosterLinkId(yearlyTeamId, playerId), player_season_id: playerId, team_season_id: yearlyTeamId,
}));

async function insertTeam(data: TeamSaveData, link: SeasonLink, userId: string) {
  const teamId = `team-${crypto.randomUUID()}`;
  const id = `${teamId}-${link.year}`;
  await run(supabase.from('teams').insert([{ id: teamId, code: teamId, name: data.name }]));
  try {
    await run(supabase.from('team_seasons').insert([{
      id, team_id: teamId, ...link, creator_id: userId, security_level: levelOf(data.isPrivate ?? false),
    }]));
    if (data.playerIds.length) await run(supabase.from('player_team_seasons').insert(rosterLinks(id, data.playerIds)));
  } catch (error) {
    await supabase.from('team_seasons').delete().eq('id', id);
    await supabase.from('teams').delete().eq('id', teamId);
    throw error;
  }
  return id;
}

async function renameTeam(teamId: string, name: string) {
  const [team] = await rows<{ name: string }>(supabase.from('teams').select('name').eq('id', teamId).limit(1));
  if (team?.name === name) return;
  const updated = await rows(supabase.from('teams').update({ name }).eq('id', teamId).select('id'));
  if (!updated.length) throw new Error('이 팀의 이름을 바꿀 권한이 없습니다. 팀을 등록한 사람만 바꿀 수 있습니다.');
}

async function updateTeam(data: TeamSaveData, link: SeasonLink, season: SeasonRow) {
  await renameTeam(season.team_id, data.name);
  await run(supabase.from('team_seasons').update(link).eq('id', season.id));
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
  /** id가 없으면 새 팀을 만들고, 있으면 내 팀일 때만 수정한다. */
  async saveYearlyTeam(data: TeamSaveData): Promise<YearlyTeamRef> {
    const user = await authRepository.getCurrentUser();
    if (!user) throw new Error('팀을 저장하려면 로그인해주세요.');
    const league = data.yearlyLeagueId ? await hierarchyRepository.getYearlyLeagueRef(data.yearlyLeagueId) : null;
    if (data.yearlyLeagueId && !league) throw new Error('연동한 리그를 읽을 수 없습니다. 다른 리그를 고르거나 연동을 해제해주세요.');
    const link: SeasonLink = { league_season_id: league?.id ?? null, year: league?.year ?? data.year };
    const [season] = data.id ? await rows<SeasonRow>(supabase.from('team_seasons').select('*').eq('id', data.id).limit(1)) : [];
    if (data.id && !season) throw new Error('저장할 팀을 찾을 수 없습니다.');
    if (season && season.creator_id !== user.id) throw new Error('내가 만든 팀만 수정할 수 있습니다.');

    const id = season
      ? await updateTeam(data, link, season)
      : await insertTeam(data, link, user.id);
    // 비공개 팀에 새로 넣은 선수도 비공개로 맞춘다.
    const wasPrivate = season?.security_level > 0;
    if (data.isPrivate !== undefined && (data.isPrivate || wasPrivate)) await visibilityRepository.setTeamPrivate(id, data.isPrivate);
    [`yearlyTeamRef_${id}`, 'allYearlyTeamRefs', 'allYearlyPlayersWithNames'].forEach(cacheStore.clear);
    const saved = await hierarchyRepository.getYearlyTeamRef(id);
    return saved ?? { id, teamId: id, name: data.name, year: link.year, creatorId: user.id, yearlyLeagueId: league?.id, league: league ?? undefined };
  },
};
