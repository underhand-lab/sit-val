import { supabase } from '../supabaseClient';
import { cacheStore } from './cache';
import { levelOf } from './visibilityRepository';

export interface SheetPlayer {
  /** 오류를 알릴 때 쓰는 파일의 행 번호 */
  row_number: number;
  /** 있으면 이 선수의 기록을 바꾸고, 없으면 새 선수로 추가한다. */
  id?: string;
  name: string;
  slot?: number;
  /** 팀 없이 저장할 때만 쓴다. */
  year?: number;
  '1B': number; '2B': number; '3B': number; hr: number; bb: number; hbp: number;
  so: number; go: number; fo: number; sf: number; sh: number;
  /** 없으면 저장된 값을 그대로 둔다. */
  r?: number;
  rbi?: number;
}

export interface TeamSheetSaveData {
  /** 비어 있으면 새 팀 */
  teamId?: string;
  name: string;
  year: number;
  yearlyLeagueId?: string;
  /** 비어 있으면 새 라인업 */
  lineupId?: string;
  /** 파일에 없지만 팀에 함께 넣을 선수 */
  rosterIds?: string[];
  players: SheetPlayer[];
  /** 새 팀일 때만 쓴다. 이미 있는 팀은 팀의 공개 범위를 따른다. */
  isPrivate?: boolean;
}

export interface TeamSheetSaved {
  teamId: string;
  /** 타순이 없으면 비어 있다. */
  lineupId?: string;
}

async function save(payload: Record<string, unknown>) {
  const { data, error } = await supabase.rpc('save_player_sheet', { payload });
  if (error) throw new Error(error.message);
  cacheStore.clearAll();
  return data;
}

/** 파일 하나를 한 번에 저장한다. 실패하면 아무것도 저장되지 않는다. */
export const playerSheetRepository = {
  async saveTeamSheet(data: TeamSheetSaveData): Promise<TeamSheetSaved> {
    const saved = await save({
      team_id: data.teamId, name: data.name, year: data.year, league_id: data.yearlyLeagueId || undefined,
      lineup_id: data.lineupId, lineup_name: `${data.name} 라인업`, roster_ids: data.rosterIds ?? [], players: data.players,
      security_level: levelOf(data.isPrivate ?? false),
    });
    return { teamId: saved.team_id, lineupId: saved.lineup_id ?? undefined };
  },

  /** 팀에 넣지 않고 선수 기록만 저장한다. */
  async savePlayerSheet(players: SheetPlayer[], isPrivate: boolean): Promise<void> {
    await save({ players, security_level: levelOf(isPrivate) });
  },
};
