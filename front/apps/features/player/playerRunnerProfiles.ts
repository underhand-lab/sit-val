import type { YearlyPlayer } from '@sit-val/types/Database';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';
import type { RunnerStats } from '@sit-val-core/types/RunnerStats';
import { findRunnerStatsError } from '../../services/commonRunnerStats';

export function resolvePlayerRunnerStats(player: Pick<YearlyPlayer, 'id' | 'runnerStats'>): IndividualRunnerStats {
  if (player.runnerStats != null) return player.runnerStats;

  // Older versions saved a profile only in the browser.
  try {
    const stored = localStorage.getItem(`sit-val:player-runner:${player.id}`);
    return stored ? JSON.parse(stored) ?? {} : {};
  } catch {
    return {};
  }
}

/** 고친 값을 공통 주루값으로 채워 검사한다. 올바르지 않으면 저장된 값을 분석에 쓴다. */
export function checkRunnerProfile(
  player: Pick<YearlyPlayer, 'id' | 'runnerStats'> | null | undefined, edited: IndividualRunnerStats | undefined, common: RunnerStats,
): { applied: IndividualRunnerStats; error: string } {
  const saved = player ? resolvePlayerRunnerStats(player) : {};
  const error = edited ? findRunnerStatsError({ ...common, ...saved }, { ...common, ...edited }) : '';
  return { applied: edited && !error ? edited : saved, error };
}
