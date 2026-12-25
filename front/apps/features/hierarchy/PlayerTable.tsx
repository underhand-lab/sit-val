import { useMemo, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { BatterStats } from '@sit-val/types/BatterStats';
import { calculateBasicStats } from '../../common/api/baseball';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { Pagination } from './Pagination';
import { playerPath } from './trail';
import { usePage } from './usePage';
import { usePlayerPeek } from './usePlayerPeek';

interface PlayerTableProps {
  players: NamedYearlyPlayer[];
  /** 팀 화면에서 열면 선수 경로에 이 팀을 표시한다. */
  teamId?: string;
  showTeam?: boolean;
}

export function PlayerTable({ players, teamId, showTeam = false }: PlayerTableProps) {
  const peek = usePlayerPeek();
  const items = useMemo(() => players
    .map((player) => ({ player, basic: calculateBasicStats(new BatterStats(player.stats)) }))
    .sort((a, b) => b.basic.pa - a.basic.pa || a.player.name.localeCompare(b.player.name)), [players]);
  const { page, pageCount, setPage, pageItems } = usePage(items);
  const labels = ['선수', ...(showTeam ? ['팀'] : []), '타석', '홈런', '타율', '출루율', '장타율', 'OPS'];

  const openPeek = (event: MouseEvent, playerId: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    peek.open(playerId, teamId);
  };

  return (<>
    <TableScrollFade>
      <table style={{ margin: 0 }}>
        <thead><tr>{labels.map((label) => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{pageItems.map(({ player, basic }) => (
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
  </>);
}
