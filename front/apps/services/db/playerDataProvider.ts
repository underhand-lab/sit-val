import type { Player, YearlyLeague, YearlyPlayer, YearlyTeam } from '@packages/sit-val/types/Database';

export type NamedYearlyPlayer = YearlyPlayer & {
  name: string;
  leagueName?: string;
  teamNames?: string[];
  teams?: { id: string; name: string }[];
};
export type PlayerSaveData = Omit<YearlyPlayer, 'creatorId' | 'yearlyLeagueId'> & {
  name?: string;
  playerId: string;
  yearlyLeagueId?: string | null;
};
export type PlayerSearchResult = { players: Player[]; teams: unknown[]; yearlyLeagues: YearlyLeague[] };
export type YearlyPlayerData = { player: Player; playerStats: YearlyPlayer; leagueStats: YearlyLeague | null };

export interface PlayerDataProvider {
  getYearlyPlayerById(id: string): Promise<NamedYearlyPlayer | null>;
  saveYearlyPlayer(data: PlayerSaveData): Promise<{ mode: 'modify' | 'fork'; id: string }>;
  deleteYearlyPlayer(id: string): Promise<void>;
  search(query: string): Promise<PlayerSearchResult>;
  getYearlyPlayerData(playerId: string, year: number): Promise<YearlyPlayerData | null>;
  getPlayersWithYearlyStats(year: number): Promise<NamedYearlyPlayer[]>;
  getPlayersByLeague(yearlyLeagueId: string): Promise<NamedYearlyPlayer[]>;
  getAllYearlyPlayersWithNames(): Promise<NamedYearlyPlayer[]>;
  getRecentYearlyPlayersWithNames(limit?: number): Promise<NamedYearlyPlayer[]>;
  getMyYearlyPlayersWithNames(limit?: number): Promise<NamedYearlyPlayer[]>;
  getTeamWithPlayers(teamId: string, year: number): Promise<{ team: YearlyTeam | null; players: YearlyPlayer[] }>;
  getPlayers(): Promise<Player[]>;
  addPlayer(player: Player): Promise<void>;
  getYearlyPlayers(year: number): Promise<YearlyPlayer[]>;
}

let provider: PlayerDataProvider | undefined;

export function configurePlayerDataProvider(nextProvider: PlayerDataProvider) {
  provider = nextProvider;
}

export function getPlayerDataProvider() {
  if (!provider) throw new Error('선수 데이터 공급자가 설정되지 않았습니다.');
  return provider;
}
