import { useMemo, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { InputText } from '@shared/bridges/UIBridge';
import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { BatterStats } from '@sit-val/types/BatterStats';
import { calculateBasicStats } from '../../common/api/baseball';
import { StatusMessage } from '../../common/components/StatusMessage';
import { matchesWords } from '../../common/utils/hangulMatch';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { Pagination } from './Pagination';
import { playerPath } from './trail';
import { useListParams } from './useListParams';
import { usePlayerPeek } from './usePlayerPeek';

const PAGE_SIZE = 20;

interface PlayerTableProps {
  players: NamedYearlyPlayer[];
  /** 팀 화면에서 열면 선수 경로에 이 팀을 표시한다. */
  teamId?: string;
  showTeam?: boolean;
}

export function PlayerTable({ players, teamId, showTeam = false }: PlayerTableProps) {
  const peek = usePlayerPeek();
  const { query, page: requestedPage, setQuery, setPage } = useListParams();
  const items = useMemo(() => players
    .map((player) => ({ player, basic: calculateBasicStats(new BatterStats(player.stats)) }))
    .sort((a, b) => b.basic.pa - a.basic.pa || a.player.name.localeCompare(b.player.name)), [players]);
  const found = useMemo(() => items.filter(({ player }) =>
    matchesWords([player.name, ...(showTeam ? player.teamNames ?? [] : [])].join(' '), query)), [items, query, showTeam]);
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const labels = ['선수', ...(showTeam ? ['팀'] : []), '타석', '홈런', '타율', '출루율', '장타율', 'OPS'];
  const searchLabel = showTeam ? '선수 이름 또는 팀 검색' : '선수 이름 검색';

  const openPeek = (event: MouseEvent, playerId: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    peek.open(playerId, teamId);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px' }}>
      <InputText value={query} onChange={(event) => setQuery(event.target.value)} placeholder={searchLabel} aria-label={searchLabel} />
      {found.length === 0 ? <StatusMessage title="찾는 선수가 없습니다." /> : <div>
        <TableScrollFade>
          <table style={{ margin: 0 }}>
            <thead><tr>{labels.map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ player, basic }) => (
              <tr key={player.id}>
                <td><Link to={playerPath(player.id, teamId)} onClick={(event) => openPeek(event, player.id)} style={{ color: 'var(--panel-primary)' }}>{player.name}</Link></td>
                {showTeam && <td>{player.teamNames?.join(', ') || '—'}</td>}
                <td>{basic.pa}</td>
                <td>{player.stats.hr}</td>
                {[basic.avg, basic.obp, basic.slg, basic.ops].map((value, index) => <td key={index}>{value.toFixed(3)}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </TableScrollFade>
        <Pagination page={page} pageCount={pageCount} onChange={setPage} />
      </div>}
    </div>
  );
}
