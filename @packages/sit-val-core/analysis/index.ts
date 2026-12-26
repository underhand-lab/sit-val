export { calculateRE } from './calculate-re';
export type { RECalculationResult } from './calculate-re';
export { calculateLineupRE } from './calculate-lineup-re';
export type { LineupCalculationResult } from './calculate-lineup-re';
export type { LineupGoal, LineupOptimizationResult } from './optimize-lineup';

import * as TransitionEngine from '../lib/transition-engine';
import type { RunnerStats } from '../types/RunnerStats';
import { groundBallHomeKeys, resolveGroundBallHomeRates } from '../types/GroundBallHomeRates';
import type { IndividualRunnerStats } from '../types/IndividualRunnerStats';
import { calculateIndividualLineup } from './calculate-individual-lineup';
import { calculateRE } from './calculate-re';
import { calculateLineupRE } from './calculate-lineup-re';
import { optimizeLineup, type LineupGoal } from './optimize-lineup';
import { selectMatrixCalculator } from '../lib/markov/select-matrix-calculator';
import type { MatrixCalculator } from '../lib/markov/matrix-calculator';

export type AnalysisInput =
  | { type: 'calculate-re'; batterAbility: Record<string, number>; runnerAbility: RunnerStats }
  | LineupInput & { type: 'calculate-lineup-re' }
  | LineupInput & { type: 'optimize-lineup'; goal: LineupGoal };

interface LineupInput {
  lineupAbilities: Record<string, number>[];
  runnerAbility: RunnerStats;
  individualRunnerStats?: (IndividualRunnerStats | null)[];
}

export type AnalysisRequest = AnalysisInput & { id: number };

export type AnalysisResponse = { id: number; result: unknown } | { id: number; error: string };

const runnerKeys = [
  'passedball', 's_r1_r2_safe', 's_r1_r2_out', 's_r2_r3_safe', 's_r2_r3_out',
  '1B_r2_home_safe', '1B_r2_home_out', '1B_r2_r3_safe', '1B_r1_r3_safe',
  '1B_r1_r3_out', '1B_r1_r2_safe', '2B_r1_home_safe', '2B_r1_home_out',
  '2B_r1_r3_safe', 'fo_r3_home_safe', 'fo_r3_home_out', 'fo_r3_r3_safe',
  'go_r1_r2_out', 'go_b_r1_out',
] as const satisfies readonly (keyof RunnerStats)[];

function validateRunnerAbility(value: RunnerStats) {
  if (!value || runnerKeys.some((key) => !Number.isFinite(value[key]) || value[key] < 0 || value[key] > 1)) {
    throw new Error('주루 능력 값은 0과 1 사이의 숫자여야 합니다.');
  }
  const home = resolveGroundBallHomeRates(value);
  if (groundBallHomeKeys.some((key) => !Number.isFinite(home[key]) || home[key] < 0 || home[key] > 1)) {
    throw new Error('땅볼 홈 승부 확률은 0과 1 사이의 숫자여야 합니다.');
  }
  if (home.go_r3_r3_safe + home.go_r3_home_out > 1 || home.go_loaded_home_out + home.go_loaded_home_dp > 1) {
    throw new Error('땅볼 홈 승부 확률의 합은 상황별로 1 이하여야 합니다.');
  }
}

function validateBatterAbility(value: Record<string, number>) {
  const keys = ['bb', '1B', '2B', '3B', 'hr', 'so', 'fo', 'go'];
  if (!value || keys.some((key) => !Number.isFinite(value[key]) || value[key] < 0)) {
    throw new Error('타격 능력 값이 올바르지 않습니다.');
  }
  if (keys.reduce((sum, key) => sum + value[key], 0) <= 0) {
    throw new Error('타격 능력 값의 합은 0보다 커야 합니다.');
  }
}

async function calculateAnalysis(request: AnalysisRequest, calculator: MatrixCalculator): Promise<AnalysisResponse> {
  try {
    validateRunnerAbility(request.runnerAbility);
    const engine = new TransitionEngine.Standard();
    if (request.type === 'calculate-re') {
      validateBatterAbility(request.batterAbility);
      return { id: request.id, result: await calculateRE(request.batterAbility, request.runnerAbility, engine, calculator) };
    }
    if (request.lineupAbilities.length !== 9) throw new Error('라인업은 9명의 타자로 구성해야 합니다.');
    request.lineupAbilities.forEach(validateBatterAbility);
    const { lineupAbilities, runnerAbility, individualRunnerStats } = request;
    if (individualRunnerStats && individualRunnerStats.length !== lineupAbilities.length) {
      throw new Error('개인 주루 설정은 9개 타순 슬롯에 대응해야 합니다.');
    }
    const profiles = lineupAbilities.map((_, slot) => ({
      ...runnerAbility, ...individualRunnerStats?.[slot], passedball: runnerAbility.passedball,
      ...resolveGroundBallHomeRates(runnerAbility),
    }));
    const hasIndividualRunners = profiles.some(profile => runnerKeys.some(key => profile[key] !== runnerAbility[key]));
    if (hasIndividualRunners) profiles.forEach(validateRunnerAbility);
    if (request.type === 'optimize-lineup') {
      return { id: request.id, result: optimizeLineup(lineupAbilities, runnerAbility, request.goal, hasIndividualRunners ? profiles : undefined) };
    }
    if (hasIndividualRunners) {
      return { id: request.id, result: calculateIndividualLineup(lineupAbilities, profiles, runnerAbility.passedball) };
    }
    return { id: request.id, result: await calculateLineupRE(request.lineupAbilities, request.runnerAbility, calculator) };
  } catch (error) {
    return { id: request.id, error: error instanceof Error ? error.message : '분석 계산에 실패했습니다.' };
  }
}

export async function runAnalysis(request: AnalysisRequest): Promise<AnalysisResponse> {
  return calculateAnalysis(request, selectMatrixCalculator());
}
