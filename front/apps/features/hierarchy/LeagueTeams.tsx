import { Link } from 'react-router-dom';
import { FixedTable } from '@sit-val/components/FixedTable';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import type { YearlyTeamSummary } from '../../services/db/hierarchyRepository';
import { SortableHead } from './SortableHead';
import { teamPath } from './trail';
import { useLoad } from './useLoad';
import { sortItems, useSortParam, type SortColumn } from './useSortParam';

const COLUMNS: SortColumn<YearlyTeamSummary>[] = [
  { key: 'name', label: '팀', value: (team) => team.name },
  { key: 'players', label: '선수', value: (team) => team.playerCount },
  { key: 'lineups', label: '라인업', value: (team) => team.lineupCount },
];

export default function LeagueTeams({ yearlyLeagueId }: { yearlyLeagueId?: string }) {
  const { data: teams, error, isLoading } = useLoad(yearlyLeagueId, db.getTeamsByLeague, { keep: true });
  const { sort, toggle } = useSortParam('teamSort', COLUMNS);

  if (error) return <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />;
  if (isLoading) return <StatusMessage title="팀을 불러오는 중..." isDelayed />;
  if (!teams?.length) return <StatusMessage title="이 리그에 등록된 팀이 없습니다." />;

  return (
    <div className="fixed-table-layout">
      <FixedTable resetKey={`${sort?.key}.${sort?.descending}`}>
        <SortableHead columns={COLUMNS} sort={sort} onToggle={(column) => toggle(column, teams[0])} />
        <tbody>{sortItems(teams, COLUMNS, sort).map((team) => (
          <tr key={team.id}>
            <td><Link to={teamPath(team.id)} style={{ color: 'var(--panel-primary)' }}>{team.name}</Link>{team.creatorId && ' (사용자 팀)'}</td>
            <td>{team.playerCount}</td>
            <td>{team.lineupCount}</td>
          </tr>
        ))}</tbody>
      </FixedTable>
    </div>
  );
}
