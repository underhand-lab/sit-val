import { BatterStats, type BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { ExtendedBatterStats } from '@packages/sit-val/types/Database';
import { db } from './db';
import type { NamedYearlyPlayer } from './db/playerDataProvider';

const DRAFT_PREFIX = 'draft-player-';

/** 로그인하지 않고 만들어 화면에만 있는 선수인지 확인한다. */
export const isDraftPlayerId = (id: string) => id.startsWith(DRAFT_PREFIX);

export function createDraftPlayer(name: string, year: number, stats: BatterStatsData & { r?: number; rbi?: number }): NamedYearlyPlayer {
  const key = crypto.randomUUID();
  return {
    id: `${DRAFT_PREFIX}${key}`, playerId: `player-${key}`, name, year, yearlyTeamIds: [], creatorId: '',
    stats: { ...stats, pa: new BatterStats(stats).pa, r: stats.r ?? 0, rbi: stats.rbi ?? 0 } as ExtendedBatterStats,
  };
}

/** 저장이 중간에 실패해 다시 저장할 때 같은 선수를 또 만들지 않게 한다. */
const savedIds = new Map<string, string>();

interface SaveOptions {
  year?: number;
  yearlyLeagueId?: string;
  isPrivate?: boolean;
}

/** 화면에만 있던 선수를 저장하고, 저장된 id를 돌려준다. */
export async function saveDraftPlayers(drafts: NamedYearlyPlayer[], { year, yearlyLeagueId, isPrivate }: SaveOptions = {}): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!drafts.length) return result;
  const limitError = await db.explainPlayerLimit(drafts.filter(({ id }) => !savedIds.has(id)).length);
  if (limitError) throw new Error(limitError);
  for (const draft of drafts) {
    const { id } = await db.saveYearlyPlayer({
      id: savedIds.get(draft.id) ?? '', playerId: draft.playerId, name: draft.name, year: year ?? draft.year,
      yearlyLeagueId: yearlyLeagueId ?? draft.yearlyLeagueId, yearlyTeamIds: draft.yearlyTeamIds,
      stats: draft.stats, runnerStats: draft.runnerStats,
    });
    savedIds.set(draft.id, id);
    result.set(draft.id, id);
    if (isPrivate) await db.setPlayersPrivate([id], true);
  }
  return result;
}
