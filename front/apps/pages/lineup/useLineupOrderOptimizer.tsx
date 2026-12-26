import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Div } from '@shared/bridges/UIBridge';
import { BatterStats } from '@sit-val-core/types/BatterStats';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import type { AnalysisInput, LineupGoal, LineupOptimizationResult } from '@sit-val-core/analysis';
import { calculateBatterAbility } from '@sit-val-core/lib/batter-ability';
import { checkRunnerProfile } from '../../features/player/playerRunnerProfiles';
import { requestAnalysis } from '../../services/analysisWorkerClient';
import { isLineupPlayerId } from '../../services/lineupPlayerId';
import type { LineupPlayerDisplay } from '../hooks/useLineupPageModel';

interface LineupOrderOptimizerOptions {
  players: LineupPlayerDisplay[];
  runnerStats: RunnerStats;
  runnerProfiles: Record<string, IndividualRunnerStats>;
  onApply: (order: number[]) => void;
}

interface Search { key: string; goal: LineupGoal; notFound?: boolean; error?: string }

/** order는 찾기 전 원래 타순을 기준으로 한다. */
interface Applied { goal: LineupGoal; lineup: string; order: number[] }

const MIN_VISIBLE_GAIN = 0.0005;
const GOALS: { goal: LineupGoal; name: string; notFound: string }[] = [
  { goal: 'worst', name: '최악', notFound: '더 나쁜 타순을 찾지 못했습니다.' },
  { goal: 'best', name: '최적', notFound: '더 나은 타순을 찾지 못했습니다.' },
];
const describeLineup = (players: LineupPlayerDisplay[]) => players.map((player) => player.id).join('|');

/** 결과를 보러 다른 탭에 다녀와도 취소할 수 있게 마지막 적용을 남긴다. */
let lastApplied: Applied | null = null;

/** 최적 또는 최악 타순을 찾아 바로 적용한다. 적용한 뒤에는 해당 찾기 버튼이 취소 버튼으로 바뀐다. 버튼과 안내 문구를 서로 다른 자리에 놓을 수 있게 나눠 돌려준다. */
export function useLineupOrderOptimizer({ players, runnerStats, runnerProfiles, onApply }: LineupOrderOptimizerOptions) {
  const [search, setSearch] = useState<Search | null>(null);
  const [applied, setApplied] = useState(lastApplied);
  const latestKey = useRef<string | null>(null);
  const isComplete = players.length === 9 && players.every((player) => isLineupPlayerId(player.id));

  const request = useMemo(() => ({
    lineupAbilities: players.map((player) => calculateBatterAbility(new BatterStats(player.stats))),
    runnerAbility: runnerStats,
    individualRunnerStats: players.map((player) => checkRunnerProfile(player, runnerProfiles[player.id], runnerStats).applied),
  }), [players, runnerProfiles, runnerStats]);
  const key = useMemo(() => JSON.stringify([players.map((player) => player.id), request]), [players, request]);

  useEffect(() => {
    latestKey.current = key;
    return () => { latestKey.current = null; };
  }, [key]);

  // 찾는 동안이나 적용한 뒤에 라인업을 직접 바꾸면 그 결과는 쓰지 않는다.
  const active = search?.key === key ? search : null;
  const isSearching = active !== null && !active.notFound && !active.error;
  const undoable = applied?.lineup === describeLineup(players) ? applied : null;

  const rememberApplied = (next: Applied | null) => {
    lastApplied = next;
    setApplied(next);
  };

  const handleSearch = async (goal: LineupGoal) => {
    setSearch({ key, goal });
    try {
      const input: AnalysisInput = { type: 'optimize-lineup', goal, ...request };
      const { order, currentRE, foundRE } = await requestAnalysis<LineupOptimizationResult>(input);
      if (latestKey.current !== key) return;
      if (Math.abs(foundRE - currentRE) < MIN_VISIBLE_GAIN) {
        setSearch({ key, goal, notFound: true });
        return;
      }
      const fromOriginal = undoable ? order.map((from) => undoable.order[from]) : order;
      const isOriginal = fromOriginal.every((from, position) => from === position);
      rememberApplied(isOriginal ? null
        : { goal, lineup: describeLineup(order.map((from) => players[from])), order: fromOriginal });
      setSearch(null);
      onApply(order);
    } catch (error) {
      if (latestKey.current === key) setSearch({ key, goal, error: error instanceof Error ? error.message : '타순을 찾지 못했습니다.' });
    }
  };

  const handleUndo = ({ order }: Applied) => {
    rememberApplied(null);
    onApply(order.map((_, position) => order.indexOf(position)));
  };

  const buttons = GOALS.map(({ goal, name }) => undoable?.goal === goal ? (
    <Button key={goal} onClick={() => handleUndo(undoable)}>{name} 취소</Button>
  ) : (
    <Button key={goal} onClick={() => handleSearch(goal)} disabled={!isComplete || isSearching}>
      {isSearching && active.goal === goal ? '찾는 중...' : name}
    </Button>
  ));
  const message = !isComplete ? '최적·최악 타순은 9명을 모두 지정하면 찾을 수 있습니다.'
    : active?.error ?? (active?.notFound ? GOALS.find(({ goal }) => goal === active.goal)?.notFound : null);
  const outcome = message ? <Div role="status">{message}</Div> : null;

  return { buttons, outcome };
}
