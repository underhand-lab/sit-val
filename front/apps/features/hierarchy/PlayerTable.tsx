import { Fragment, useMemo, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { InputText, Select } from '@shared/bridges/UIBridge';
import { FixedTable } from '@sit-val/components/FixedTable';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import { calculateBasicStats } from '../../common/api/baseball';
import { StatusMessage } from '../../common/components/StatusMessage';
import { matchesWords } from '../../common/utils/hangulMatch';
import { isDraftPlayerId } from '../../services/draftPlayers';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { Pagination } from './Pagination';
import { SortableHead } from './SortableHead';
import { playerPath, teamPath } from './trail';
import { useListParams } from './useListParams';
import { usePlayerPeek } from './usePlayerPeek';
import { sortItems, useSortParam, type SortColumn } from './useSortParam';

const PAGE_SIZE = 20;
const listMinPaOptions = (qualifiedPa: number) => [
  { value: 0, label: '타석 전체' },
  { value: 30, label: '규정 타석 30% 이상' },
  { value: 50, label: '규정 타석 50% 이상' },
  { value: 70, label: '규정 타석 70% 이상' },
  { value: 100, label: `규정 타석(${qualifiedPa}) 이상` },
];

interface PlayerRow {
  player: NamedYearlyPlayer;
  basic: ReturnType<typeof calculateBasicStats>;
}

const NAME_COLUMN: SortColumn<PlayerRow> = { key: 'name', label: '선수', value: ({ player }) => player.name };
const TEAM_COLUMN: SortColumn<PlayerRow> = { key: 'team', label: '팀', value: ({ player }) => player.teamNames?.join(', ') ?? '' };
const STAT_COLUMNS: SortColumn<PlayerRow>[] = [
  { key: 'pa', label: '타석', value: ({ basic }) => basic.pa },
  { key: 'hr', label: '홈런', value: ({ player }) => player.stats.hr || 0 },
  { key: 'avg', label: '타율', value: ({ basic }) => basic.avg },
  { key: 'obp', label: '출루율', value: ({ basic }) => basic.obp },
  { key: 'slg', label: '장타율', value: ({ basic }) => basic.slg },
  { key: 'ops', label: 'OPS', value: ({ basic }) => basic.ops },
];
const PLAYER_COLUMNS = [NAME_COLUMN, ...STAT_COLUMNS];
const PLAYER_TEAM_COLUMNS = [NAME_COLUMN, TEAM_COLUMN, ...STAT_COLUMNS];

interface PlayerTableProps {
  players: NamedYearlyPlayer[];
  /** 팀 화면에서 열면 선수 경로에 이 팀을 표시한다. */
  teamId?: string;
  showTeam?: boolean;
  /** 리그의 규정 타석. 없으면 타석 조건을 숨긴다. */
  qualifiedPa?: number;
}

export function PlayerTable({ players, teamId, showTeam = false, qualifiedPa }: PlayerTableProps) {
  const peek = usePlayerPeek();
  const { query, page: requestedPage, minPaPercent: requestedPercent, setQuery, setPage, setMinPaPercent } = useListParams();
  const minPaOptions = qualifiedPa ? listMinPaOptions(qualifiedPa) : [];
  const minPaPercent = minPaOptions.some(({ value }) => value === requestedPercent) ? requestedPercent : 0;
  const columns = showTeam ? PLAYER_TEAM_COLUMNS : PLAYER_COLUMNS;
  const { sort, toggle } = useSortParam('sort', columns, { key: 'pa', descending: true });
  const items = useMemo(() => players
    .map((player) => ({ player, basic: calculateBasicStats(new BatterStats(player.stats)) }))
    .sort((a, b) => b.basic.pa - a.basic.pa || a.player.name.localeCompare(b.player.name)), [players]);
  const found = useMemo(() => items.filter(({ player, basic }) =>
    basic.pa * 100 >= (qualifiedPa ?? 0) * minPaPercent && matchesWords([player.name, ...(showTeam ? player.teamNames ?? [] : [])].join(' '), query)), [items, minPaPercent, qualifiedPa, query, showTeam]);
  const sorted = useMemo(() => sortItems(found, columns, sort), [found, columns, sort?.key, sort?.descending]);
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const searchLabel = showTeam ? '선수 이름 또는 팀 검색' : '선수 이름 검색';

  const openPeek = (event: MouseEvent, playerId: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    peek.open(playerId, teamId);
  };

  return (
    <div className="fixed-table-layout">
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <InputText value={query} onChange={(event) => setQuery(event.target.value)} placeholder={searchLabel} aria-label={searchLabel} style={{ flex: '1 1 0', width: 'auto', minWidth: 0 }} />
        {qualifiedPa !== undefined && <Select value={minPaPercent} onChange={(event) => setMinPaPercent(Number(event.target.value))} options={minPaOptions} aria-label="타석 조건" style={{ flex: '0 1 auto', width: 'auto', minWidth: 0, maxWidth: '50%', textOverflow: 'ellipsis' }} />}
      </div>
      {found.length === 0 ? <StatusMessage title="찾는 선수가 없습니다." /> : <>
        <FixedTable resetKey={`${query}|${minPaPercent}|${page}|${sort?.key}.${sort?.descending}`}>
          <SortableHead columns={columns} sort={sort} onToggle={(column) => toggle(column, items[0])} />
          <tbody>{sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ player, basic }) => (
            <tr key={player.id}>
              <td>{isDraftPlayerId(player.id) ? player.name : <Link to={playerPath(player.id, teamId)} onClick={(event) => openPeek(event, player.id)} style={{ color: 'var(--panel-primary)' }}>{player.name}</Link>}</td>
              {showTeam && <td>{player.teams?.length ? player.teams.map((team, index) => (
                <Fragment key={team.id}>{index > 0 && ', '}<Link to={teamPath(team.id)} style={{ color: 'var(--panel-primary)' }}>{team.name}</Link></Fragment>
              )) : '—'}</td>}
              <td>{basic.pa}</td>
              <td>{player.stats.hr}</td>
              {[basic.avg, basic.obp, basic.slg, basic.ops].map((value, index) => <td key={index}>{value.toFixed(3)}</td>)}
            </tr>
          ))}</tbody>
        </FixedTable>
        <Pagination page={page} pageCount={pageCount} onChange={setPage} />
      </>}
    </div>
  );
}
