import { BatterStats } from '@sit-val-core/types/BatterStats';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { isLineupPlayerId } from '../../services/lineupPlayerId';

export const LINEUP_SIZE = 9;

/** 타석이 많은 순서로 고른 임시 라인업 */
export function pickRegulars(players: NamedYearlyPlayer[]): NamedYearlyPlayer[] {
  return players
    .map((player) => ({ player, pa: new BatterStats(player.stats).pa }))
    .filter(({ pa }) => pa > 0)
    .sort((a, b) => b.pa - a.pa || a.player.id.localeCompare(b.player.id))
    .slice(0, LINEUP_SIZE)
    .map(({ player }) => player);
}

/** 사용자가 바꾸지 않은 임시 라인업인지 확인한다. */
export function isDefaultOrder(order: string[], players: NamedYearlyPlayer[]) {
  const regulars = pickRegulars(players);
  const picked = order.filter(isLineupPlayerId);
  return picked.length === regulars.length && picked.every((id, index) => id === regulars[index].id);
}

/** 선수 목록이 바뀌면 라인업에 반영한다. 사용자가 바꾼 타순은 그대로 두고 빈자리만 채운다. */
export function followRoster(order: string[], previous: NamedYearlyPlayer[], roster: NamedYearlyPlayer[]): string[] {
  if (isDefaultOrder(order, previous)) return pickRegulars(roster).map((player) => player.id);
  const kept = new Set(roster.map((player) => player.id));
  const known = new Set(previous.map((player) => player.id));
  const added = roster.map((player) => player.id).filter((id) => !known.has(id) && !order.includes(id));
  return Array.from({ length: LINEUP_SIZE }, (_, index) => {
    const id = order[index] ?? '';
    const isRemoved = known.has(id) && !kept.has(id);
    return isLineupPlayerId(id) && !isRemoved ? id : added.shift() ?? '';
  });
}
