import { useMemo, useState } from 'react';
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

interface Search { key: string; result?: LineupOptimizationResult; error?: string }

/** 찾기 버튼과 결과를 서로 다른 자리에 놓을 수 있게 나눠 돌려준다. */
export function useLineupOrderOptimizer({ players, runnerStats, runnerProfiles, onApply }: LineupOrderOptimizerOptions) {
  const [search, setSearch] = useState<Search | null>(null);
  const isComplete = players.length === 9 && players.every((player) => isLineupPlayerId(player.id));

  const request = useMemo<AnalysisInput>(() => ({
    type: 'optimize-lineup',
    lineupAbilities: players.map((player) => calculateBatterAbility(new BatterStats(player.stats))),
    runnerAbility: runnerStats,
    individualRunnerStats: players.map((player) => runnerProfiles[player.id] ?? resolvePlayerRunnerStats(player)),
  }), [players, runnerProfiles, runnerStats]);
  const key = useMemo(() => JSON.stringify([players.map((player) => player.id), request]), [players, request]);

  // 찾은 뒤 라인업이나 능력치가 바뀌면 이전 결과는 쓰지 않는다.
  const active = search?.key === key ? search : null;
  const isSearching = active !== null && !active.result && !active.error;
  const result = active?.result;
  const gain = result ? result.bestRE - result.currentRE : 0;

  const handleSearch = async () => {
    setSearch({ key });
    const finish = (outcome: Partial<Search>) =>
      setSearch((previous) => previous?.key === key ? { key, ...outcome } : previous);
    try {
      finish({ result: await requestAnalysis<LineupOptimizationResult>(request) });
    } catch (error) {
      finish({ error: error instanceof Error ? error.message : '최적 타순을 찾지 못했습니다.' });
    }
  };

  const button = (
    <Button onClick={handleSearch} disabled={!isComplete || isSearching}>
      {isSearching ? '찾는 중...' : '최적 타순 찾기'}
    </Button>
  );
  const message = !isComplete ? '최적 타순은 9명을 모두 지정하면 찾을 수 있습니다.'
    : active?.error ?? (result && gain < 0.0005 ? '더 나은 타순을 찾지 못했습니다.' : null);
  const outcome = message ? <Div role="status">{message}</Div> : result ? (
    <Div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
      <Div role="status">
        <Div>9이닝 기대 득점 {result.currentRE.toFixed(3)} → {result.bestRE.toFixed(3)} (+{gain.toFixed(3)})</Div>
        <Div>{result.order.map((from, index) => `${index + 1}. ${players[from].name}`).join(' ')}</Div>
      </Div>
      <Button onClick={() => onApply(result.order)}>이 타순 적용</Button>
    </Div>
  ) : null;

  return { button, outcome };
}
