import type { YearlyLineup } from '@packages/sit-val/types/Database';
import { toLetters as letters } from '../../common/utils/hangulMatch';
import type { YearlyLeagueRef, YearlyTeamRef } from '../../services/db/hierarchyRepository';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { readAnalysisEdits } from '../../services/recentAnalysisEdits';
import { leaguePath, lineupPath, playerPath, teamParentLabel, teamPath } from '../hierarchy/trail';

const KINDS = ['리그', '팀', '선수', '라인업'] as const;
const RESULT_LIMIT = 30;
const RECENT_LIMIT = 10;

export interface SearchItem {
  id: string;
  kind: typeof KINDS[number];
  name: string;
  year: number;
  /** 소속. 리그는 비어 있다. */
  parent: string;
  to: string;
}

export interface SearchSources {
  leagues: YearlyLeagueRef[];
  teams: YearlyTeamRef[];
  players: NamedYearlyPlayer[];
  lineups: YearlyLineup[];
}

interface IndexedItem {
  item: SearchItem;
  name: string;
  nameLetters: string;
  parent: string;
  parentLetters: string;
}

export function buildSearchIndex({ leagues, teams, players, lineups }: SearchSources): IndexedItem[] {
  const affiliations = getPlayerAffiliations(players);
  const teamNames = new Map(teams.map((team) => [team.id, team.name]));
  const items: SearchItem[] = [
    ...leagues.map(({ id, name, year }) => ({ id, kind: '리그' as const, name, year, parent: '', to: leaguePath(id) })),
    ...teams.map((team) => ({ id: team.id, kind: '팀' as const, name: team.name, year: team.year, parent: teamParentLabel(team), to: teamPath(team.id) })),
    ...players.map(({ id, name, year }) => ({ id, kind: '선수' as const, name, year, parent: affiliations.get(id) ?? '', to: playerPath(id) })),
    ...lineups.map(({ id, name, year, yearlyTeamId }) => ({ id, kind: '라인업' as const, name, year, parent: teamNames.get(yearlyTeamId ?? '') ?? '', to: lineupPath(id) })),
  ];
  return items.map((item) => {
    const name = item.name.toLowerCase();
    const parent = item.parent.toLowerCase();
    return { item, name, nameLetters: letters(name), parent, parentLetters: letters(parent) };
  });
}

/** 낮을수록 먼저 보여준다. 맞지 않으면 Infinity. */
function scoreWord(entry: IndexedItem, word: string, wordLetters: string): number {
  if (entry.name.startsWith(word)) return 0;
  if (entry.name.includes(word)) return 1;
  if (entry.nameLetters.startsWith(wordLetters)) return 2;
  if (entry.nameLetters.includes(wordLetters)) return 3;
  if (String(entry.item.year).includes(word) || entry.item.kind === word) return 4;
  if (entry.parent.includes(word) || entry.parentLetters.includes(wordLetters)) return 5;
  return entry.item.id.toLowerCase().includes(word) ? 6 : Infinity;
}

const byKindAndYear = (a: SearchItem, b: SearchItem) =>
  KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.year - a.year || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

export function searchItems(index: IndexedItem[], query: string): SearchItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((word) => [word, letters(word)]);
  return index
    .map((entry) => ({ item: entry.item, score: words.reduce((sum, [word, wordLetters]) => sum + scoreWord(entry, word, wordLetters), 0) }))
    .filter(({ score }) => score < Infinity)
    .sort((a, b) => a.score - b.score || byKindAndYear(a.item, b.item))
    .slice(0, RESULT_LIMIT)
    .map(({ item }) => item);
}

export function suggestItems(index: IndexedItem[]) {
  const items = index.map(({ item }) => item);
  const byPath = new Map(items.map((item) => [item.to, item]));
  const recent = [
    ...readAnalysisEdits('/league').map((id, order) => ({ order, item: byPath.get(leaguePath(id)) })),
    ...readAnalysisEdits('/team').map((id, order) => ({ order, item: byPath.get(teamPath(id)) })),
    ...readAnalysisEdits('/player').map((id, order) => ({ order, item: byPath.get(playerPath(id)) })),
    ...readAnalysisEdits('/lineup').map((id, order) => ({ order, item: byPath.get(lineupPath(id)) })),
  ].filter((entry): entry is { order: number; item: SearchItem } => Boolean(entry.item))
    .sort((a, b) => a.order - b.order).slice(0, RECENT_LIMIT).map(({ item }) => item);
  return { recent, leagues: items.filter(({ kind }) => kind === '리그').sort(byKindAndYear) };
}
