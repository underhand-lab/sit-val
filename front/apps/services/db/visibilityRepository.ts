import { supabase } from '../supabaseClient';
import { cacheStore } from './cache';

/** 앱에서 고르는 비공개의 등급. 공용 기록의 등급(100)과 겹치지 않게 한다. */
export const PRIVATE_LEVEL = 90;

export const levelOf = (isPrivate: boolean) => isPrivate ? PRIVATE_LEVEL : 0;

/** 저장된 목록이 바뀌므로 캐시를 모두 비운다. */
async function call<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  cacheStore.clearAll();
  return data;
}

export const visibilityRepository = {
  /** 팀에 넣은 내 선수와 내 라인업의 공개 범위도 함께 바꾼다. */
  setTeamPrivate: (id: string, isPrivate: boolean) =>
    call<void>('set_team_level', { target_id: id, new_level: levelOf(isPrivate) }),
  /** 바꾼 선수 수를 돌려준다. 공용 기록의 사본은 바뀌지 않는다. */
  setPlayersPrivate: (ids: string[], isPrivate: boolean) =>
    call<number>('set_player_level', { target_ids: ids, new_level: levelOf(isPrivate) }),
  /** 하나라도 지울 수 없으면 아무것도 지우지 않는다. */
  deleteMyPlayers: (ids: string[]) => call<void>('delete_my_players', { target_ids: ids }),
  /** 선수는 남긴다. */
  deleteMyTeams: (ids: string[]) => call<void>('delete_my_teams', { target_ids: ids }),
  /** 연동한 내 팀과 선수는 남기고 연동만 푼다. */
  deleteMyLeagues: (ids: string[]) => call<void>('delete_my_leagues', { target_ids: ids }),
  deleteMyLineups: (ids: string[]) => call<void>('delete_my_lineups', { target_ids: ids }),
};
