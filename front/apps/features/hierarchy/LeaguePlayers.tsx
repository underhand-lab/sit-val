import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { PlayerTable } from './PlayerTable';
import { useLoad } from './useLoad';

export default function LeaguePlayers({ yearlyLeagueId, qualifiedPa }: { yearlyLeagueId?: string; qualifiedPa?: number }) {
  const { data: players, error, isLoading } = useLoad(yearlyLeagueId, db.getPlayersByLeague, { keep: true });

  if (error) return <StatusMessage title="선수를 불러오지 못했습니다." description={error} tone="error" />;
  if (isLoading) return <StatusMessage title="선수를 불러오는 중..." isDelayed />;
  if (!players?.length) return <StatusMessage title="이 리그에 등록된 선수가 없습니다." />;
  return <PlayerTable players={players} qualifiedPa={qualifiedPa} showTeam />;
}
