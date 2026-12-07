import { Player, YearlyLeague, YearlyPlayer, YearlyTeam } from '@packages/sit-val/types/Database';
import { cacheStore } from './cache';
import { callPlayerApi } from '../playerApi';

type NamedYearlyPlayer = YearlyPlayer & { name: string };

export const playerRepository = {
  async getYearlyPlayerById(id: string) {
    const result = await callPlayerApi<NamedYearlyPlayer | null>('getYearlyPlayerById', { id });
    if (result) cacheStore.set(`yearlyPlayer_${id}`, result);
    return result;
  },

  async saveYearlyPlayer(data: Omit<YearlyPlayer, 'creatorId' | 'yearlyLeagueId'> & { name?: string; playerId: string; yearlyLeagueId?: string | null }) {
    const result = await callPlayerApi<{ mode: 'modify' | 'fork'; id: string }>('saveYearlyPlayer', { data });
    cacheStore.clear(`yearlyPlayer_${result.id}`);
    cacheStore.clear('allYearlyPlayersWithNames');
    return result;
  },

  async deleteYearlyPlayer(id: string) {
    await callPlayerApi('deleteYearlyPlayer', { id });
    cacheStore.clear(`yearlyPlayer_${id}`);
    cacheStore.clear('allYearlyPlayersWithNames');
  },

  search(query: string) {
    return callPlayerApi<{ players: Player[]; teams: unknown[]; yearlyLeagues: YearlyLeague[] }>('search', { query });
  },

  getYearlyPlayerData(playerId: string, year: number) {
    return callPlayerApi<{ player: Player; playerStats: YearlyPlayer; leagueStats: YearlyLeague | null } | null>('getYearlyPlayerData', { playerId, year });
  },

  getPlayersWithYearlyStats(year: number) {
    return callPlayerApi<NamedYearlyPlayer[]>('getPlayersWithYearlyStats', { year });
  },

  async getAllYearlyPlayersWithNames() {
    const result = await callPlayerApi<NamedYearlyPlayer[], 'getAllYearlyPlayersWithNames'>('getAllYearlyPlayersWithNames', {});
    cacheStore.set('allYearlyPlayersWithNames', result);
    return result;
  },

  getRecentYearlyPlayersWithNames(limit = 5) {
    return callPlayerApi<NamedYearlyPlayer[]>('getRecentYearlyPlayersWithNames', { limit });
  },

  getMyYearlyPlayersWithNames(limit = 5) {
    return callPlayerApi<NamedYearlyPlayer[]>('getMyYearlyPlayersWithNames', { limit });
  },

  getTeamWithPlayers(teamId: string, year: number) {
    return callPlayerApi<{ team: YearlyTeam | null; players: YearlyPlayer[] }>('getTeamWithPlayers', { teamId, year });
  },

  getPlayers() {
    return callPlayerApi<Player[], 'getPlayers'>('getPlayers', {});
  },

  addPlayer(player: Player) {
    return callPlayerApi<void>('addPlayer', { player });
  },

  getYearlyPlayers(year: number) {
    return callPlayerApi<YearlyPlayer[]>('getYearlyPlayers', { year });
  },
};
