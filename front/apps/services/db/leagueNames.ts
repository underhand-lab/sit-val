import { supabase } from '../supabaseClient';
import { authRepository } from './authRepository';

const readLeagues = async () => {
  const { data, error } = await supabase.from('leagues').select('*');
  if (error) throw new Error(error.message);
  return (data || []) as { id: string; name: string; creator_id?: string | null }[];
};

export async function insertLeague(name: string): Promise<string> {
  const id = `league-${crypto.randomUUID()}`;
  const { error } = await supabase.from('leagues').insert([{ id, code: id, name }]);
  if (error) throw new Error(error.message);
  return id;
}

export async function updateLeagueName(id: string, name: string) {
  const { data, error } = await supabase.from('leagues').update({ name }).eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error('이 리그의 이름을 바꿀 권한이 없습니다.');
}

async function isOwner(league: { id: string; creator_id?: string | null }, userId: string) {
  if (league.creator_id !== undefined) return league.creator_id === userId;
  // creator_id 컬럼이 없는 DB에서는 모든 연도 기록이 내 것일 때만 내 리그로 본다.
  const { data, error } = await supabase.from('league_seasons').select('creator_id').eq('league_id', league.id);
  if (error) throw new Error(error.message);
  return Boolean(data?.length) && data!.every((season) => season.creator_id === userId);
}

/** 리그 이름을 바꾸고 이전 이름을 돌려준다. */
export async function renameLeague(id: string, name: string, userId: string): Promise<string> {
  const leagues = await readLeagues();
  const league = leagues.find((item) => item.id === id);
  if (!league) throw new Error('이름을 바꿀 리그를 찾을 수 없습니다.');
  if (!(await isOwner(league, userId))) throw new Error('내가 등록한 리그의 이름만 바꿀 수 있습니다.');
  if (leagues.some((item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) throw new Error('같은 이름의 리그가 이미 있습니다.');
  await updateLeagueName(id, name);
  return league.name;
}

export const leagueNameRepository = {
  async canRenameLeague(id: string) {
    const user = await authRepository.getCurrentUser();
    if (!user) return false;
    const league = (await readLeagues()).find((item) => item.id === id);
    return Boolean(league) && isOwner(league!, user.id);
  },
};
