import { BatterStats } from '@sit-val-core/types/BatterStats';
import { db } from '../../services/db';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { playerPath, type SwitchTarget } from '../hierarchy/trail';
import { buildSearchIndex, type SearchSources } from './searchItems';

const EMPTY: SearchSources = { leagues: [], teams: [], players: [], lineups: [] };

export const loadAllOfKind = async (kind: string): Promise<SearchSources> => {
  if (kind === '리그') return { ...EMPTY, leagues: await db.getAllYearlyLeagueRefs() };
  if (kind === '팀') return { ...EMPTY, teams: await db.getAllYearlyTeamRefs() };
  return { ...EMPTY, players: await db.getAllYearlyPlayersWithNames() };
};

export const loadLeaguePlayers = async (yearlyLeagueId: string): Promise<SearchSources> =>
  ({ ...EMPTY, players: await db.getPlayersByLeague(yearlyLeagueId) });

const plateAppearances = (player: NamedYearlyPlayer) => new BatterStats(player.stats).pa;

/** 같은 상위에 속한 항목을 보여줄 순서대로 고른다. */
function listSiblingIds({ leagues, teams, players }: SearchSources, { kind, leagueId, teamId }: SwitchTarget): string[] {
  if (kind === '리그') return [...leagues].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name)).map(({ id }) => id);
  if (kind === '팀') {
    return teams.filter(({ league }) => !leagueId || league?.id === leagueId)
      .sort((a, b) => Number(Boolean(a.creatorId)) - Number(Boolean(b.creatorId)) || b.year - a.year || a.name.localeCompare(b.name))
      .map(({ id }) => id);
  }
  return players
    .filter((player) => teamId ? (player.rosterTeamIds ?? player.yearlyTeamIds).includes(teamId) : !leagueId || player.yearlyLeagueId === leagueId)
    .map((player) => ({ id: player.id, pa: plateAppearances(player) }))
    .sort((a, b) => b.pa - a.pa).map(({ id }) => id);
}

export function buildSwitchIndex(sources: SearchSources, target: SwitchTarget) {
  const siblingIds = listSiblingIds(sources, target);
  const siblings = new Set(siblingIds);
  const index = buildSearchIndex(sources).map((entry) => target.teamId && siblings.has(entry.item.id)
    ? { ...entry, item: { ...entry.item, to: playerPath(entry.item.id, target.teamId) } } : entry);
  const byId = new Map(index.map(({ item }) => [item.id, item]));
  return { index, siblings, siblingItems: siblingIds.map((id) => byId.get(id)!) };
}
