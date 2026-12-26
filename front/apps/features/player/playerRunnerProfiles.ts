import type { YearlyPlayer } from '@sit-val/types/Database';
import type { IndividualRunnerStats } from '@sit-val-core/types/IndividualRunnerStats';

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
