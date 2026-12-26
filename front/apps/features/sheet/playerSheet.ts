import type { BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import type { SheetPlayer } from '../../services/db/playerSheetRepository';
import { LINEUP_SIZE } from '../team/pickRegulars';
import { toCsv } from './csvText';

const SLOT = '타순';
const YEAR = '연도';
const NAME = '이름';
const ID = '선수 id';
const REQUIRED = [NAME, '타수', '안타'];
/** 비우면 나머지 아웃을 나눠 채운다. */
const OUTS = ['땅볼', '뜬공'];
/** 파일에 없으면 저장된 값을 그대로 둔다. */
const RUNS = ['득점', '타점'];
const NUMBER_COLUMNS = ['타수', '안타', '2루타', '3루타', '홈런', '볼넷', '사구', '삼진', '희비', '희번', ...OUTS, ...RUNS];
/** 팀은 타순을, 팀 없는 선수는 연도를 함께 적는다. */
const COLUMNS = {
  team: [SLOT, NAME, ...NUMBER_COLUMNS, ID],
  player: [YEAR, NAME, ...NUMBER_COLUMNS, ID],
};
const MAX_COUNT = 9999;

const toKey = (header: string) => header.replace(/\s/g, '').toLowerCase();

export interface ParsedSheet {
  players: SheetPlayer[];
  errors: string[];
  /** 땅볼과 뜬공을 나눠 채운 선수 수 */
  estimatedCount: number;
  ignoredColumns: string[];
}

interface ParseOptions {
  kind: keyof typeof COLUMNS;
  /** 땅볼과 뜬공을 나눌 때 쓸 리그 기록 */
  leagueStats?: BatterStatsData;
  /** 고칠 라인업의 현재 타순 */
  lineupOrder?: string[];
}

const groundOutShare = (go: number, flyOuts: number) => go + flyOuts > 0 ? go / (go + flyOuts) : undefined;

export function parsePlayerSheet([header = [], ...body]: string[][], { kind, leagueStats, lineupOrder = [] }: ParseOptions): ParsedSheet {
  const allColumns = COLUMNS[kind];
  const columnByKey = new Map([...allColumns.map((column) => [toKey(column), column] as const), ['id', ID] as const]);
  const columns = header.map((name) => columnByKey.get(toKey(name)));
  const ignoredColumns = header.filter((name, index) => name && !columns[index]);
  const result: ParsedSheet = { players: [], errors: [], estimatedCount: 0, ignoredColumns };
  const { errors } = result;

  const missing = REQUIRED.filter((column) => !columns.includes(column));
  if (missing.length) errors.push(`첫 행에 필요한 열이 없습니다: ${missing.join(', ')}`);
  const repeated = allColumns.filter((column) => columns.filter((candidate) => candidate === column).length > 1);
  if (repeated.length) errors.push(`같은 열이 두 번 있습니다: ${repeated.join(', ')}`);
  if (errors.length) return result;

  const rows = body
    .map((cells, index) => ({ row: index + 2, cells: new Map(columns.map((column, at) => [column, cells[at] ?? ''])) }))
    .filter(({ cells }) => allColumns.some((column) => cells.get(column)));
  if (!rows.length) errors.push('선수가 한 명도 없습니다.');

  // 열을 지운 채 올리면 저장된 기록이 0으로 바뀌므로 막는다.
  const dropped = NUMBER_COLUMNS.filter((column) => ![...OUTS, ...RUNS].includes(column) && !columns.includes(column));
  if (dropped.length && rows.some(({ cells }) => cells.get(ID))) {
    errors.push(`선수 id가 있는 파일에는 다음 열도 필요합니다: ${dropped.join(', ')}`);
  }

  const rowBySlot = new Map<number, number>();
  const rowById = new Map<string, number>();
  const drafts = rows.map(({ row, cells }) => {
    const fail = (message: string) => { errors.push(`${row}행: ${message}`); };
    const count = (column: string) => {
      const value = cells.get(column);
      if (!value) return 0;
      if (/^\d+(\.0+)?$/.test(value) && Number(value) <= MAX_COUNT) return Number(value);
      fail(`${column} 값은 0~${MAX_COUNT} 사이의 정수여야 합니다. (${value})`);
      return 0;
    };
    const errorCount = errors.length;
    const n = Object.fromEntries(NUMBER_COLUMNS.map((column) => [column, count(column)]));
    const hasBadNumber = errors.length > errorCount;
    const name = cells.get(NAME)!;
    if (!name) fail('이름이 비어 있습니다.');
    REQUIRED.slice(1).filter((column) => !cells.get(column)).forEach((column) => fail(`${column} 값이 비어 있습니다.`));

    const slotText = cells.get(SLOT);
    const slot = slotText ? Number(slotText) : undefined;
    if (slot !== undefined) {
      if (!Number.isInteger(slot) || slot < 1 || slot > LINEUP_SIZE) fail(`타순은 1~${LINEUP_SIZE}이어야 합니다. (${slotText})`);
      else if (rowBySlot.has(slot)) fail(`타순 ${slot}이 ${rowBySlot.get(slot)}행과 겹칩니다.`);
      else rowBySlot.set(slot, row);
    }
    const id = cells.get(ID) || undefined;
    const yearText = cells.get(YEAR);
    const year = yearText ? Number(yearText) : undefined;
    if (kind === 'player' && !id && !year) fail('연도가 비어 있습니다.');
    else if (year !== undefined && !(Number.isInteger(year) && year >= 1800 && year <= 2200)) fail(`연도가 올바르지 않습니다. (${yearText})`);
    if (id && rowById.has(id)) fail(`선수 id가 ${rowById.get(id)}행과 겹칩니다.`);
    else if (id) rowById.set(id, row);

    const singles = n['안타'] - n['2루타'] - n['3루타'] - n['홈런'];
    const outs = n['타수'] - n['안타'] - n['삼진'];
    const hasGo = Boolean(cells.get('땅볼'));
    const hasFly = Boolean(cells.get('뜬공'));
    // 숫자가 잘못된 행에서 합계 오류까지 겹쳐 보이지 않게 한다.
    if (!hasBadNumber) {
      if (singles < 0) fail('2루타, 3루타, 홈런의 합이 안타보다 많습니다.');
      if (outs < 0) fail('안타와 삼진의 합이 타수보다 많습니다.');
      else if (hasGo && hasFly ? n['땅볼'] + n['뜬공'] !== outs : n['땅볼'] + n['뜬공'] > outs) {
        fail(`땅볼과 뜬공의 합은 타수에서 안타와 삼진을 뺀 ${outs}이어야 합니다. 둘 다 비우면 자동으로 나눕니다.`);
      }
    }
    return { row, cells, n, name, slot, year, id, singles, outs, hasGo, hasFly };
  });

  const kept = new Set(lineupOrder.flatMap((id, index) => id && !rowById.has(id) ? [index + 1] : []));
  const emptySlots = Array.from({ length: LINEUP_SIZE }, (_, index) => index + 1).filter((slot) => !rowBySlot.has(slot) && !kept.has(slot));
  if (rowBySlot.size && emptySlots.length) errors.push(`타순은 1번부터 ${LINEUP_SIZE}번까지 모두 채우거나 모두 비워야 합니다. 빠진 타순: ${emptySlots.join(', ')}`);
  if (errors.length) return result;

  const known = drafts.filter(({ hasGo, hasFly }) => hasGo || hasFly)
    .map(({ n, outs, hasGo }) => hasGo ? n['땅볼'] : outs - n['뜬공']);
  const knownOuts = drafts.filter(({ hasGo, hasFly }) => hasGo || hasFly).reduce((sum, { outs }) => sum + outs, 0);
  const knownGo = known.reduce((sum, value) => sum + value, 0);
  const share = (leagueStats && groundOutShare(leagueStats.go, Math.max(0, leagueStats.fo - leagueStats.sf)))
    ?? groundOutShare(knownGo, knownOuts - knownGo) ?? 0.5;

  result.players = drafts.map(({ row, cells, n, name, slot, year, id, singles, outs, hasGo, hasFly }) => {
    if (!hasGo && !hasFly && outs > 0) result.estimatedCount++;
    const go = hasGo ? n['땅볼'] : hasFly ? outs - n['뜬공'] : Math.round(outs * share);
    return {
      row_number: row, id, name, slot, year,
      '1B': singles, '2B': n['2루타'], '3B': n['3루타'], hr: n['홈런'], bb: n['볼넷'], hbp: n['사구'], so: n['삼진'],
      // 앱의 뜬공(fo)은 희생플라이를 포함한다.
      go, fo: outs - go + n['희비'], sf: n['희비'], sh: n['희번'],
      r: cells.get('득점') ? n['득점'] : undefined, rbi: cells.get('타점') ? n['타점'] : undefined,
    };
  });
  return result;
}

export function buildTeamCsv(players: NamedYearlyPlayer[], lineupOrder: string[] = []): string {
  const slotOf = (id: string) => lineupOrder.indexOf(id) + 1 || Infinity;
  const rows = [...players].sort((a, b) => slotOf(a.id) === slotOf(b.id) ? a.name.localeCompare(b.name) : slotOf(a.id) - slotOf(b.id))
    .map(({ id, name, stats }) => {
      const hits = stats['1B'] + stats['2B'] + stats['3B'] + stats.hr;
      const flyOuts = Math.max(0, stats.fo - stats.sf);
      return [Number.isFinite(slotOf(id)) ? slotOf(id) : '', name, hits + stats.so + stats.go + flyOuts, hits,
        stats['2B'], stats['3B'], stats.hr, stats.bb, stats.hbp, stats.so, stats.sf, stats.sh, stats.go, flyOuts, stats.r ?? 0, stats.rbi ?? 0, id];
    });
  return toCsv([COLUMNS.team, ...rows]);
}

export const TEAM_TEMPLATE = toCsv([COLUMNS.team]);
/** 타순을 미리 채워 둔다. 이름이 빈 행은 올릴 때 오류로 알린다. */
export const LINEUP_TEMPLATE = toCsv([COLUMNS.team, ...Array.from({ length: LINEUP_SIZE }, (_, index) => [index + 1])]);
export const PLAYER_TEMPLATE = toCsv([COLUMNS.player]);
