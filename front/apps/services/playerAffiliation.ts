import { BatterStats } from '@packages/sit-val/types/BatterStats';
import type { NamedYearlyPlayer } from './db/playerDataProvider';

const teamText = (player: NamedYearlyPlayer) => (player.teamNames ?? []).join(', ');
const identity = (player: NamedYearlyPlayer) => `${player.year}|${player.leagueName ?? ''}|${player.name}|${teamText(player)}`;

/** 선수별 소속팀 문구. 연도, 리그, 이름, 팀이 모두 같은 선수가 있으면 좁은 화면에서도 보이게 타석 수를 앞에 붙인다. */
export function getPlayerAffiliations(players: NamedYearlyPlayer[]): Map<string, string> {
  const counts = new Map<string, number>();
  players.forEach((player) => counts.set(identity(player), (counts.get(identity(player)) ?? 0) + 1));
  return new Map(players.map((player) => {
    const isAmbiguous = counts.get(identity(player))! > 1;
    const plateAppearances = isAmbiguous ? `${new BatterStats(player.stats).pa}타석` : '';
    return [player.id, [plateAppearances, teamText(player)].filter(Boolean).join(' · ')];
  }));
}
