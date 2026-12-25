import type { Player, YearlyLeague, YearlyPlayer, YearlyTeam } from '@packages/sit-val/types/Database';
import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';
import { pickBatterStats, transformBatterStats } from './mappers';
import { allRows, rows, rowsByIds } from './pagedRows';
import { isOwnAffiliation, ROSTER_LINK_PATTERN } from './rosterLink';
import { toSaveError } from './saveError';
import type { NamedYearlyPlayer, PlayerDataProvider, PlayerSaveData } from './playerDataProvider';

const mapSeason = (row: Record<string, any>, name?: string, teamIds: string[] = [], teamNames: string[] = [], rosterTeamIds: string[] = teamIds): NamedYearlyPlayer => {
  const transformed = transformBatterStats(row)!;
  return {
    id: transformed.id,
    playerId: transformed.player_id,
    name: name || transformed.name || '알 수 없음',
    yearlyTeamIds: teamIds,
    rosterTeamIds,
    teamNames,
    year: transformed.year,
    yearlyLeagueId: transformed.league_season_id,
    stats: transformed.stats,
    runnerStats: row.runner_stats ?? null,
    creatorId: transformed.creator_id || '',
  } as NamedYearlyPlayer;
};

async function relate(seasons: Record<string, any>[]): Promise<NamedYearlyPlayer[]> {
  if (!seasons.length) return [];
  const ids = seasons.map((row) => row.player_id);
  const seasonIds = seasons.map((row) => row.id);
  const leagueIds = seasons.map((row) => row.league_season_id).filter(Boolean);
  const [players, leagues, links] = await Promise.all([
    rowsByIds(ids, (chunk) => supabase.from('players').select('id, name').in('id', chunk)),
    rowsByIds<Record<string, any>>(leagueIds, (chunk) => supabase.from('league_seasons').select('id, league_id, leagues(name)').in('id', chunk)),
    rowsByIds<Record<string, any>>(seasonIds, (chunk) => supabase.from('player_team_seasons')
      .select('id, player_season_id, team_season_id, team_seasons(creator_id, teams(name))').in('player_season_id', chunk)),
  ]);
  const names = new Map(players.map((item) => [item.id, item.name]));
  const leagueNames = new Map(leagues.map((item) => [item.id, item.leagues?.name ?? item.league_id]));
  const teams = new Map<string, Record<string, any>[]>();
  links.forEach((link) => teams.set(link.player_season_id, [...(teams.get(link.player_season_id) || []), link]));
  return seasons.map((row) => {
    const linked = teams.get(row.id) || [];
    const own = linked.filter((link) => isOwnAffiliation(link, row.creator_id));
    const ownTeams = own.map((link) => ({ id: link.team_season_id, name: link.team_seasons?.teams?.name })).filter(({ name }) => name);
    return {
      ...mapSeason(row, names.get(row.player_id), own.map((link) => link.team_season_id),
        ownTeams.map(({ name }) => name), linked.map((link) => link.team_season_id)),
      teams: ownTeams,
      leagueName: leagueNames.get(row.league_season_id),
    };
  });
}

const DUPLICATE_PLAYER_MESSAGE = '같은 선수와 연도의 기록이 이미 있어 저장할 수 없습니다. 연도를 바꾸거나 이름을 바꿔 새 선수로 저장해주세요.';

async function isSharedPlayer(playerId: string, userId: string) {
  const [players, seasons] = await Promise.all([
    rows<Record<string, unknown>>(supabase.from('players').select('*').eq('id', playerId)),
    rows(supabase.from('player_seasons').select('creator_id').eq('player_id', playerId)),
  ]);
  return players.some((player) => 'creator_id' in player && player.creator_id !== userId)
    || seasons.some((season) => season.creator_id !== userId);
}

const requireUser = async () => {
  const user = await authRepository.getCurrentUser();
  if (!user) throw new Error('로그인이 필요합니다.');
  return user;
};

export const supabasePlayerDataProvider: PlayerDataProvider = {
  async getYearlyPlayerById(id) {
    const seasons = await rows(supabase.from('player_seasons').select('*').eq('id', id).limit(1));
    return (await relate(seasons))[0] || null;
  },

  async saveYearlyPlayer(data: PlayerSaveData) {
    const user = await requireUser();
    if (!data.yearlyLeagueId) throw new Error('연동 리그를 선택한 뒤 저장해주세요.');
    const existing = data.id ? await this.getYearlyPlayerById(data.id) : null;
    const currentPlayerId = existing?.playerId ?? data.playerId;
    const renamed = Boolean(existing && data.name && data.name !== existing.name);
    const splitPlayer = renamed && await isSharedPlayer(currentPlayerId, user.id);
    const playerId = splitPlayer ? `player-${crypto.randomUUID()}` : currentPlayerId;
    const savePlayerName = async () => {
      if (!data.name) return;
      const { error } = await supabase.from('players').upsert({ id: playerId, name: data.name });
      if (error) throw error;
    };
    if (!existing || splitPlayer) await savePlayerName();
    const { yearlyTeamIds = [], runnerStats } = data;
    const payload = {
      ...pickBatterStats(data.stats), player_id: playerId, year: data.year,
      league_season_id: data.yearlyLeagueId, creator_id: user.id,
      ...(runnerStats === undefined ? {} : { runner_stats: runnerStats }),
    };
    const ownsExisting = existing?.creatorId === user.id;
    const targetId = ownsExisting ? data.id : `${playerId}-${data.year}-${Date.now()}`;
    const write = ownsExisting
      ? supabase.from('player_seasons').update(payload).eq('id', targetId).eq('creator_id', user.id)
      : supabase.from('player_seasons').insert([{ ...payload, id: targetId }]);
    const { error } = await write;
    if (error) throw toSaveError(error, DUPLICATE_PLAYER_MESSAGE);
    if (renamed && !splitPlayer) await savePlayerName();
    const { error: deleteError } = await supabase.from('player_team_seasons').delete()
      .eq('player_season_id', targetId).not('id', 'like', ROSTER_LINK_PATTERN);
    if (deleteError) throw deleteError;
    if (yearlyTeamIds.length) {
      const links = yearlyTeamIds.map((teamSeasonId, index) => ({
        id: `${targetId}-${index}`, player_season_id: targetId, team_season_id: teamSeasonId,
      }));
      const { error: insertError } = await supabase.from('player_team_seasons')
        .upsert(links, { onConflict: 'player_season_id,team_season_id' });
      if (insertError) throw insertError;
    }
    return { mode: ownsExisting ? 'modify' : 'fork', id: targetId };
  },

  async deleteYearlyPlayer(id) {
    const user = await requireUser();
    const { error } = await supabase.from('player_seasons').delete().eq('id', id).eq('creator_id', user.id);
    if (error) throw error;
  },

  async search(query) {
    const pattern = `%${query}%`;
    const numericYear = Number.parseInt(query, 10) || 0;
    const [players, teams, leagues] = await Promise.all([
      rows(supabase.from('players').select('*').ilike('name', pattern)),
      rows(supabase.from('teams').select('*').ilike('name', pattern)),
      rows(supabase.from('league_seasons').select('*').or(`league_id.ilike.${pattern},year.eq.${numericYear}`)),
    ]);
    return { players, teams, yearlyLeagues: leagues.map((row) => ({
      id: row.id, leagueId: row.league_id, year: row.year,
      stats: transformBatterStats(row)?.stats, creatorId: row.creator_id || '',
    } as YearlyLeague)) };
  },

  async getYearlyPlayerData(playerId, year) {
    const players = await rows(supabase.from('players').select('*').eq('id', playerId).limit(1));
    if (!players[0]) return null;
    const seasons = await rows(supabase.from('player_seasons').select('*').eq('player_id', playerId).eq('year', year).limit(1));
    if (!seasons[0]) return null;
    const leagues = await rows(supabase.from('league_seasons').select('*').eq('year', year).eq('league_id', 'league-kbo').limit(1));
    return {
      player: players[0] as Player,
      playerStats: mapSeason(seasons[0], players[0].name),
      leagueStats: leagues[0] ? {
        id: leagues[0].id, leagueId: leagues[0].league_id, year: leagues[0].year,
        stats: transformBatterStats(leagues[0])?.stats, creatorId: leagues[0].creator_id || '',
      } as YearlyLeague : null,
    };
  },

  async getPlayersWithYearlyStats(year) {
    return relate(await rows(supabase.from('player_seasons').select('*').eq('year', year)));
  },

  async getPlayersByLeague(yearlyLeagueId) {
    return relate(await allRows((from, to) => supabase.from('player_seasons').select('*')
      .eq('league_season_id', yearlyLeagueId).order('id').range(from, to)));
  },

  async getAllYearlyPlayersWithNames() {
    return relate(await allRows((from, to) => supabase.from('player_seasons').select('*')
      .order('year', { ascending: false }).order('id').range(from, to)));
  },

  async getRecentYearlyPlayersWithNames(limit = 5) {
    return relate(await rows(supabase.from('player_seasons').select('*').order('year', { ascending: false }).order('id', { ascending: false }).limit(limit)));
  },

  async getMyYearlyPlayersWithNames(limit = 5) {
    const user = await requireUser();
    return relate(await rows(supabase.from('player_seasons').select('*').eq('creator_id', user.id)
      .order('year', { ascending: false }).order('id', { ascending: false }).limit(limit)));
  },

  async getTeamWithPlayers(teamId, year) {
    const teamSeasons = await rows(supabase.from('team_seasons').select('*').eq('team_id', teamId).eq('year', year).limit(1));
    const team = teamSeasons[0];
    if (!team) return { team: null, players: [] };
    const links = await rows(supabase.from('player_team_seasons').select('player_season_id').eq('team_season_id', team.id));
    const seasons = links.length ? await rows(supabase.from('player_seasons').select('*').in('id', links.map((link) => link.player_season_id))) : [];
    const players = await relate(seasons);
    return {
      team: { id: team.id, teamId: team.team_id, yearlyLeagueId: team.league_season_id, year: team.year,
        creatorId: team.creator_id || '', defaultLineupId: team.default_lineup_id || null } as YearlyTeam,
      players: players.map((player) => ({ ...player, yearlyTeamIds: [team.id] })),
    };
  },

  async getPlayers() {
    const players = await rows(supabase.from('players').select('*'));
    return players.map(({ id, name, position, bats, throws }) => ({ id, name, position, bats, throws } as Player));
  },

  async addPlayer(player) {
    await requireUser();
    const { error } = await supabase.from('players').insert([player]);
    if (error) throw error;
  },

  getYearlyPlayers(year) {
    return this.getPlayersWithYearlyStats(year);
  },
};
