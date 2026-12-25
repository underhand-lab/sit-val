import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Div } from '@shared/bridges/UIBridge';
import { BatterStats } from '@sit-val/types/BatterStats';
import type { RunnerStats } from '@sit-val/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val/types/IndividualRunnerStats';
import type { AnalysisInput, LineupOptimizationResult } from '../../../../backend/analysis';
import { calculateBatterAbility } from '../../common/api/stats';
import { resolvePlayerRunnerStats } from '../../features/player/playerRunnerProfiles';
import { requestAnalysis } from '../../services/analysisWorkerClient';
import { isLineupPlayerId } from '../../services/lineupPlayerId';
import type { LineupPlayerDisplay } from '../hooks/useLineupPageModel';

interface LineupOrderOptimizerOptions {
  players: LineupPlayerDisplay[];
  runnerStats: RunnerStats;
  runnerProfiles: Record<string, IndividualRunnerStats>;
  onApply: (order: number[]) => void;
}

interface Search { key: string; isBest?: boolean; error?: string }

interface Applied { lineup: string; order: number[]; currentRE: number; bestRE: number }

const MIN_VISIBLE_GAIN = 0.0005;
const describeLineup = (players: LineupPlayerDisplay[]) => players.map((player) => player.id).join('|');

/** 결과를 보러 다른 탭에 다녀와도 취소할 수 있게 마지막 적용을 남긴다. */
let lastApplied: Applied | null = null;

/** 찾은 타순을 바로 적용한다. 찾기 버튼과 적용 결과를 서로 다른 자리에 놓을 수 있게 나눠 돌려준다. */
export function useLineupOrderOptimizer({ players, runnerStats, runnerProfiles, onApply }: LineupOrderOptimizerOptions) {
  const [search, setSearch] = useState<Search | null>(null);
  const [applied, setApplied] = useState(lastApplied);
  const latestKey = useRef<string | null>(null);
  const isComplete = players.length === 9 && players.every((player) => isLineupPlayerId(player.id));

  const request = useMemo<AnalysisInput>(() => ({
    type: 'optimize-lineup',
    lineupAbilities: players.map((player) => calculateBatterAbility(new BatterStats(player.stats))),
    runnerAbility: runnerStats,
    individualRunnerStats: players.map((player) => runnerProfiles[player.id] ?? resolvePlayerRunnerStats(player)),
  }), [players, runnerProfiles, runnerStats]);
  const key = useMemo(() => JSON.stringify([players.map((player) => player.id), request]), [players, request]);

  useEffect(() => {
    latestKey.current = key;
    return () => { latestKey.current = null; };
  }, [key]);

  // 찾는 동안이나 적용한 뒤에 라인업을 직접 바꾸면 그 결과는 쓰지 않는다.
  const active = search?.key === key ? search : null;
  const isSearching = active !== null && !active.isBest && !active.error;
  const undoable = applied?.lineup === describeLineup(players) ? applied : null;

  const rememberApplied = (next: Applied | null) => {
    lastApplied = next;
    setApplied(next);
  };

  const handleSearch = async () => {
    rememberApplied(null);
    setSearch({ key });
    try {
      const { order, currentRE, bestRE } = await requestAnalysis<LineupOptimizationResult>(request);
      if (latestKey.current !== key) return;
      if (bestRE - currentRE < MIN_VISIBLE_GAIN) {
        setSearch({ key, isBest: true });
        return;
      }
      rememberApplied({ lineup: describeLineup(order.map((from) => players[from])), order, currentRE, bestRE });
      setSearch(null);
      onApply(order);
    } catch (error) {
      if (latestKey.current === key) setSearch({ key, error: error instanceof Error ? error.message : '최적 타순을 찾지 못했습니다.' });
    }
  };

  const handleUndo = ({ order }: Applied) => {
    rememberApplied(null);
    onApply(order.map((_, position) => order.indexOf(position)));
  };

  const button = (
    <Button onClick={handleSearch} disabled={!isComplete || isSearching}>
      {isSearching ? '찾는 중...' : '최적 타순 찾기'}
    </Button>
  );
  const message = !isComplete ? '최적 타순은 9명을 모두 지정하면 찾을 수 있습니다.'
    : active?.error ?? (active?.isBest ? '더 나은 타순을 찾지 못했습니다.' : null);
  const outcome = message ? <Div role="status">{message}</Div> : undoable ? (
    <Div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
      <span role="status">
        최적 타순 적용됨 · 9이닝 기대 득점 {undoable.currentRE.toFixed(3)} → {undoable.bestRE.toFixed(3)} (+{(undoable.bestRE - undoable.currentRE).toFixed(3)})
      </span>
      <Button onClick={() => handleUndo(undoable)}>취소</Button>
    </Div>
  ) : null;

  return { button, outcome };
}
