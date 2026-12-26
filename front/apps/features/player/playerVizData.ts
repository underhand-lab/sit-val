import * as Calc from '@sit-val-core/lib/sabermetrics/calc';
import { BatterStats, type BatterStatsData } from '@sit-val-core/types/BatterStats';
import type { RECalculationResult } from '@sit-val-core/analysis';

export type PlayerVizData = [RECalculationResult, Calc.WOBAWeights, number, number, number] | null;

export function buildPlayerVizData(result: RECalculationResult, leagueStats: BatterStatsData): NonNullable<PlayerVizData> {
  const league = new BatterStats(leagueStats);
  const weights = Calc.calculateWeightedRunValue(league, result.runValue);
  const leagueWoba = Calc.calculateCustomWOBA(weights, league);
  return [result, weights, leagueWoba, 0.33 / leagueWoba, Calc.calculateLeagueRunPerPA(result.R[0], league)];
}
