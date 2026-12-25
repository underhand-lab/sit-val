import { supabase } from '../supabaseClient';
import type { MyItemKind } from './myItemsRepository';

/** limit이 없으면 제한이 없는 계정이다. */
export type RecordUsage = Record<MyItemKind, { used: number; limit: number | null }>;

export const usageRepository = {
  async getMyUsage(): Promise<RecordUsage> {
    const { data, error } = await supabase.rpc('my_record_usage');
    if (error) throw new Error(error.message);
    return data;
  },

  /** 선수를 더 넣을 수 없으면 이유를 돌려준다. */
  async explainPlayerLimit(added: number): Promise<string | undefined> {
    const { used, limit } = (await this.getMyUsage()).player;
    if (!added || limit === null || used + added <= limit) return undefined;
    return `선수는 ${limit}명까지 등록할 수 있습니다. 지금 ${used}명이 있어 새 선수 ${added}명 중 ${used + added - limit}명을 줄여야 합니다.`;
  },
};
