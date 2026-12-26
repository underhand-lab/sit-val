import { BatterStatsData } from '@sit-val-core/types/BatterStats';
import { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';

export interface ExtendedBatterStats extends BatterStatsData {
  r: number;
  rbi: number;
}

export interface League {
  id: string;
  code?: string;
  name: string;
}

export interface YearlyLeague {
  id: string;
  leagueId: string;
  year: number;
  stats: ExtendedBatterStats;
  runnerStats?: RunnerStats;
  /** 팀당 경기 수 */
  games?: number | null;
  /** 규정 타석을 정하는 경기당 타석 */
  qualifiedPaPerGame?: number | null;
  creatorId: string;
}

export interface Team {
  id: string;
  code?: string;
  name: string;
}

export interface YearlyTeam {
  id: string;
  teamId: string;
  yearlyLeagueId: string;
  year: number;
  runnerStats?: RunnerStats | null;
  defaultLineupId?: string | null;
  creatorId: string;
}

export interface Player {
  id: string;
  name: string;
  position?: string;
  bats?: string;
  throws?: string;
}

export interface YearlyPlayer {
  id: string;
  playerId: string;
  name?: string;
  yearlyTeamIds: string[];
  /** 이 선수를 넣은 모든 팀. 소속이 아닌 팀도 포함한다. */
  rosterTeamIds?: string[];
  year: number;
  yearlyLeagueId?: string;
  stats: ExtendedBatterStats;
  runnerStats?: IndividualRunnerStats | null;
  creatorId: string;
  /** 이 등급 이상인 사용자와 작성자만 읽는다. 0은 공개 */
  securityLevel?: number;
}

export interface YearlyLineup {
  id: string;
  name: string;
  year: number;
  playerIds: string[];
  runnerStats: RunnerStats;
  creatorId: string;
  yearlyTeamId?: string;
  /** 이 등급 이상인 사용자와 작성자만 읽는다. 0은 공개 */
  securityLevel?: number;
}

export interface DBStore {
  leagues: League[];
  yearlyLeagues: YearlyLeague[];
  teams: Team[];
  yearlyTeams: YearlyTeam[];
  players: Player[];
  yearlyPlayers: YearlyPlayer[];
  yearlyLineups: YearlyLineup[];
  lineupRunnerStats: RunnerStats;
}

export type { RunnerStats };
