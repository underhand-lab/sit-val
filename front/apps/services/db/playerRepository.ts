import { cacheStore } from './cache';
import { getPlayerDataProvider } from './playerDataProvider';
import type { Player, YearlyPlayer } from '@packages/sit-val/types/Database';
import type { PlayerSaveData } from './playerDataProvider';

export const playerRepository = {
  async getYearlyPlayerById(id: string) {
    const result = await getPlayerDataProvider().getYearlyPlayerById(id);
    if (result) cacheStore.set(`yearlyPlayer_${id}`, result);
    return result;
  },

  async saveYearlyPlayer(data: PlayerSaveData) {
    const result = await getPlayerDataProvider().saveYearlyPlayer(data);
    cacheStore.clear(`yearlyPlayer_${result.id}`);
    cacheStore.clear('allYearlyPlayersWithNames');
    return result;
  },

  async deleteYearlyPlayer(id: string) {
    await getPlayerDataProvider().deleteYearlyPlayer(id);
    cacheStore.clear(`yearlyPlayer_${id}`);
    cacheStore.clear('allYearlyPlayersWithNames');
  },

  search(query: string) {
    return getPlayerDataProvider().search(query);
  },

  getYearlyPlayerData(playerId: string, year: number) {
    return getPlayerDataProvider().getYearlyPlayerData(playerId, year);
  },

  getPlayersWithYearlyStats(year: number) {
    return getPlayerDataProvider().getPlayersWithYearlyStats(year);
  },

  async getAllYearlyPlayersWithNames() {
    const result = await getPlayerDataProvider().getAllYearlyPlayersWithNames();
    cacheStore.set('allYearlyPlayersWithNames', result);
    return result;
  },

  getPlayersByLeague(yearlyLeagueId: string) {
    return getPlayerDataProvider().getPlayersByLeague(yearlyLeagueId);
  },

  getRecentYearlyPlayersWithNames(limit = 5) {
    return getPlayerDataProvider().getRecentYearlyPlayersWithNames(limit);
  },

  getMyYearlyPlayersWithNames(limit = 5) {
    return getPlayerDataProvider().getMyYearlyPlayersWithNames(limit);
  },

  getTeamWithPlayers(teamId: string, year: number) {
    return getPlayerDataProvider().getTeamWithPlayers(teamId, year);
  },

  getPlayers() {
    return getPlayerDataProvider().getPlayers();
  },

  addPlayer(player: Player) {
    return getPlayerDataProvider().addPlayer(player);
  },

  getYearlyPlayers(year: number) {
    return getPlayerDataProvider().getYearlyPlayers(year) as Promise<YearlyPlayer[]>;
  },
};
