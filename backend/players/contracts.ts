export type PlayerApiArgs = {
  getYearlyPlayerById: { id: string };
  saveYearlyPlayer: { data: Record<string, unknown> };
  deleteYearlyPlayer: { id: string };
  search: { query: string };
  getYearlyPlayerData: { playerId: string; year: number };
  getPlayersWithYearlyStats: { year: number };
  getPlayersByLeague: { yearlyLeagueId: string };
  getAllYearlyPlayersWithNames: Record<string, never>;
  getRecentYearlyPlayersWithNames: { limit?: number };
  getMyYearlyPlayersWithNames: { limit?: number };
  getTeamWithPlayers: { teamId: string; year: number };
  getPlayers: Record<string, never>;
  addPlayer: { player: object };
  getYearlyPlayers: { year: number };
};

export type PlayerApiOperation = keyof PlayerApiArgs;
export type PlayerApiRequest = {
  [Operation in PlayerApiOperation]: { operation: Operation; args: PlayerApiArgs[Operation] };
}[PlayerApiOperation];

export type PlayerApiSuccess<T> = { data: T };
export type PlayerApiError = { error: string };
