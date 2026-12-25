import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Div, H3 } from '@shared/bridges/UIBridge';
import { AnalysisSearch } from '../common/components/AnalysisSearch';
import { PageHeader } from '../common/components/PageHeader';
import { StatusMessage } from '../common/components/StatusMessage';
import { PlayerPeek } from '../features/hierarchy/PlayerPeek';
import { PlayerTable } from '../features/hierarchy/PlayerTable';
import { leagueCrumb, lineupPath } from '../features/hierarchy/trail';
import { useLoad } from '../features/hierarchy/useLoad';
import { db } from '../services/db';
import type { NamedYearlyPlayer } from '../services/db/playerDataProvider';
import PlayerSearchPage from './player/PlayerSearchPage';

async function loadTeam(id: string) {
  const team = await db.getYearlyTeamRef(id);
  if (!team) return null;
  const [{ players }, lineups] = await Promise.all([db.getTeamWithPlayers(team.teamId, team.year), db.getLineupsByTeam(id)]);
  return { team, players: players as NamedYearlyPlayer[], lineups };
}

export default function TeamPage() {
  const [searchParams] = useSearchParams();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const id = searchParams.get('id') || undefined;
  const { data, error, isLoading } = useLoad(id, loadTeam);

  return (<>
    <AnalysisSearch open={isSearchOpen} onClose={() => setIsSearchOpen(false)} path="/player" SearchPage={PlayerSearchPage} />
    <PageHeader title={data?.team.name ?? '팀'} trail={data ? [leagueCrumb(data.team.league)] : undefined} subTitle={data ? data.team.id : ''}
      loading={false} error="" onSearch={() => setIsSearchOpen(true)} />
    <Div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 40px 40px', boxSizing: 'border-box', width: '100%' }}>
      {error ? <StatusMessage title="팀을 불러오지 못했습니다." description={error} tone="error" />
        : isLoading ? <StatusMessage title="팀을 불러오는 중..." />
        : !data ? <StatusMessage title="팀을 찾을 수 없습니다." />
        : <>
          <H3 style={{ margin: '0 0 12px', fontSize: '1em', textAlign: 'left' }}>선수</H3>
          {data.players.length ? <PlayerTable players={data.players} teamId={data.team.id} /> : <StatusMessage title="등록된 선수가 없습니다." />}
          <H3 style={{ margin: '32px 0 12px', fontSize: '1em', textAlign: 'left' }}>라인업</H3>
          {data.lineups.length ? <Div style={{ display: 'grid', gap: '8px', textAlign: 'left' }}>
            {data.lineups.map((lineup) => <Link key={lineup.id} to={lineupPath(lineup.id)} style={{ color: 'var(--panel-primary)' }}>{lineup.name}</Link>)}
          </Div> : <StatusMessage title="등록된 라인업이 없습니다." />}
        </>}
    </Div>
    <PlayerPeek />
  </>);
}
