import { Link } from 'react-router-dom';
import { Div } from '@shared/bridges/UIBridge';
import type { YearlyLineup } from '@packages/sit-val/types/Database';
import { StatusMessage } from '../../common/components/StatusMessage';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { PlayerTable } from '../hierarchy/PlayerTable';
import { lineupPath } from '../hierarchy/trail';
import LineupVisualizer from '../lineup/components/LineupVisualizer';

export interface TeamPanelContext {
  id: string;
  players: NamedYearlyPlayer[];
  otherLineups: YearlyLineup[];
  lineupLabel: string;
  battingOrder: string[];
}

export function TeamLineupInfo({ team, data }: { team: TeamPanelContext; data: any }) {
  return (<>
    <Div style={{ textAlign: 'center', lineHeight: 1.8 }}>
      <Div>{team.lineupLabel}</Div>
      <ol aria-label="타순" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 12px', margin: 0, padding: 0, listStyle: 'none' }}>
        {team.battingOrder.map((name, index) => <li key={index} style={{ margin: 0 }}>{index + 1}. {name}</li>)}
      </ol>
    </Div>
    <LineupVisualizer data={data} />
  </>);
}

export function TeamPlayers({ team }: { team: TeamPanelContext }) {
  return team.players.length ? <PlayerTable players={team.players} teamId={team.id} /> : <StatusMessage title="등록된 선수가 없습니다." />;
}

export function TeamLineups({ team }: { team: TeamPanelContext }) {
  if (!team.otherLineups.length) return <StatusMessage title="다른 라인업이 없습니다." />;
  return (
    <Div style={{ display: 'grid', gap: '8px', textAlign: 'left' }}>
      {team.otherLineups.map((lineup) => (
        <Link key={lineup.id} to={lineupPath(lineup.id)} style={{ color: 'var(--panel-primary)' }}>{lineup.name}</Link>
      ))}
    </Div>
  );
}
