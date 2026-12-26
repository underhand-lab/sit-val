import { useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import type { RECalculationResult } from '@sit-val-core/analysis';
import { calculateBasicStats } from '../../common/api/baseball';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { StatusMessage } from '../../common/components/StatusMessage';
import { requestAnalysis } from '../../services/analysisWorkerClient';
import { db } from '../../services/db';
import PlayerBattingVisualizer from '../player/components/PlayerBattingVisualizer';
import { buildPlayerVizData } from '../player/playerVizData';
import { Breadcrumb } from './Breadcrumb';
import { pickTeamId, playerPath } from './trail';
import { useLoad } from './useLoad';
import { usePlayerPeek } from './usePlayerPeek';
import { useTrail } from './useTrail';
import './playerPeek.css';

async function loadLeagueAnalysis(key: string) {
  const [yearlyLeagueId, teamId] = JSON.parse(key) as (string | undefined)[];
  const reference = await db.getReferenceLeague(yearlyLeagueId, teamId);
  const league = reference?.league;
  if (!league?.runnerStats) return null;
  const stats = new BatterStats(league.stats);
  const result = await requestAnalysis<RECalculationResult>({
    type: 'calculate-re', batterAbility: calculateBatterAbility(stats), runnerAbility: league.runnerStats,
  });
  return { isTeamAverage: reference!.isTeamAverage, basic: calculateBasicStats(stats), vizData: buildPlayerVizData(result, league.stats) };
}

/** 목록을 떠나지 않고 선수 요약을 오른쪽에 연다. */
export function PlayerPeek() {
  const { playerId, teamId, close } = usePlayerPeek();
  return playerId ? <PeekPanel playerId={playerId} enteredFrom={teamId} onClose={close} /> : null;
}

function PeekPanel({ playerId, enteredFrom, onClose }: { playerId: string; enteredFrom: string | null; onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef(document.activeElement);
  const { data: player, error, isLoading } = useLoad(playerId, db.getYearlyPlayerById, { keep: true });
  const teamId = pickTeamId(player?.yearlyTeamIds ?? [], enteredFrom, player?.rosterTeamIds);
  const { data: league, error: leagueError, isLoading: isLeagueLoading } = useLoad(
    player && (player.yearlyLeagueId || teamId) ? JSON.stringify([player.yearlyLeagueId ?? '', teamId]) : undefined, loadLeagueAnalysis, { keep: true });
  const { trail } = useTrail(player?.yearlyLeagueId, teamId);

  const handleClose = useCallback(() => {
    onClose();
    if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
  }, [onClose]);

  useEffect(() => { panelRef.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) handleClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [handleClose]);

  return (
    <aside ref={panelRef} className="player-peek" aria-label="선수 요약" tabIndex={-1}>
      <div className="player-peek-header">
        <Breadcrumb trail={trail} title={player ? player.name : '선수'} />
        <Link to={playerPath(playerId, teamId)} className="player-peek-open">상세 보기</Link>
        <button type="button" className="player-peek-close" aria-label="선수 요약 닫기" onClick={handleClose}>✕</button>
      </div>
      <div className="player-peek-body">
        {error ? <StatusMessage title="선수를 불러오지 못했습니다." description={error} tone="error" />
          : isLoading || isLeagueLoading ? <StatusMessage title="선수를 불러오는 중..." isDelayed />
          : !player ? <StatusMessage title="선수를 찾을 수 없습니다." />
          : <PlayerBattingVisualizer data={league?.vizData ?? null} batterStats={new BatterStats(player.stats)} leagueBasic={league?.basic} isTeamAverage={league?.isTeamAverage} />}
        {leagueError && <StatusMessage title="리그 대비 지표를 계산하지 못했습니다." description={leagueError} tone="error" />}
      </div>
    </aside>
  );
}
