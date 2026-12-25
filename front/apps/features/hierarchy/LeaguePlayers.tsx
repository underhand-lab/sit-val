import { useMemo, useState } from 'react';
import { InputText } from '@shared/bridges/UIBridge';
import { StatusMessage } from '../../common/components/StatusMessage';
import { db } from '../../services/db';
import { PlayerTable } from './PlayerTable';
import { usePage } from './usePage';
import { useLoad } from './useLoad';

export default function LeaguePlayers({ yearlyLeagueId }: { yearlyLeagueId?: string }) {
  const { data: players, error, isLoading } = useLoad(yearlyLeagueId, db.getPlayersByLeague);
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const text = query.trim();
    return (players ?? []).filter((player) => !text || [player.name, ...(player.teamNames ?? [])].some((value) => value.includes(text)));
  }, [players, query]);

  const { page, setPage } = usePage(filtered);
  const handleQuery = (value: string) => {
    setQuery(value);
    if (page > 1) setPage(1);
  };

  if (error) return <StatusMessage title="선수를 불러오지 못했습니다." description={error} tone="error" />;
  if (isLoading) return <StatusMessage title="선수를 불러오는 중..." />;
  if (!players?.length) return <StatusMessage title="이 리그에 등록된 선수가 없습니다." />;

  return (
    <div style={{ display: 'grid', gap: '16px', minWidth: 0 }}>
      <InputText value={query} onChange={(event) => handleQuery(event.target.value)} placeholder="선수 이름 또는 팀" aria-label="선수 이름 또는 팀으로 찾기" />
      {filtered.length ? <div style={{ minWidth: 0 }}><PlayerTable players={filtered} showTeam /></div> : <StatusMessage title="찾는 선수가 없습니다." />}
    </div>
  );
}
