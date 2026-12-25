import { Link } from 'react-router-dom';
import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { teamPath } from './trail';
import { useLoad } from './useLoad';

export default function LeagueTeams({ yearlyLeagueId }: { yearlyLeagueId?: string }) {
  const { data: teams, error, isLoading } = useLoad(yearlyLeagueId, db.getTeamsByLeague);

  if (error) return <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />;
  if (isLoading) return <StatusMessage title="팀을 불러오는 중..." />;
  if (!teams?.length) return <StatusMessage title="이 리그에 등록된 팀이 없습니다." />;

  return (
    <TableScrollFade>
      <table style={{ margin: 0 }}>
        <thead><tr><th>팀</th><th>선수</th><th>라인업</th></tr></thead>
        <tbody>{teams.map((team) => (
          <tr key={team.id}>
            <td><Link to={teamPath(team.id)} style={{ color: 'var(--panel-primary)' }}>{team.name}</Link>{team.creatorId && ' (사용자 팀)'}</td>
            <td>{team.playerCount}</td>
            <td>{team.lineupCount}</td>
          </tr>
        ))}</tbody>
      </table>
    </TableScrollFade>
  );
}
