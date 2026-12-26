import type { RunnerStats } from '@sit-val-core/types/RunnerStats';

/** 팀과 리그에 주루값이 없을 때 쓴다. */
export const DEFAULT_RUNNER_STATS: RunnerStats = {
  passedball: 0.03,
  s_r1_r2_safe: 0.1, s_r1_r2_out: 0.03, s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001,
  '1B_r2_home_safe': 0.4, '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55,
  '1B_r1_r3_safe': 0.3, '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65,
  '2B_r1_home_safe': 0.7, '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25,
  fo_r3_home_safe: 0.85, fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.1,
  go_r1_r2_out: 0.3, go_b_r1_out: 0.3,
};

export type RunnerStatsSource = '팀' | '리그' | '기본값';

export interface CommonRunner {
  runnerStats: RunnerStats;
  /** 값을 하나라도 가져온 곳 */
  runnerSources: RunnerStatsSource[];
}

export const DEFAULT_COMMON_RUNNER: CommonRunner = { runnerStats: DEFAULT_RUNNER_STATS, runnerSources: ['기본값'] };

type RunnerRow = Record<string, unknown> | null | undefined;

/** 항목마다 팀, 리그, 기본값 순서로 먼저 있는 값을 쓴다. */
export function resolveCommonRunner({ team, league }: { team?: RunnerRow; league?: RunnerRow }): CommonRunner {
  const sources: [RunnerStatsSource, RunnerRow][] = [['팀', team], ['리그', league], ['기본값', { ...DEFAULT_RUNNER_STATS }]];
  const used = new Set<RunnerStatsSource>();
  const runnerStats = Object.fromEntries(Object.keys(DEFAULT_RUNNER_STATS).map((key) => {
    const [source, row] = sources.find(([, candidate]) => candidate?.[key] != null)!;
    used.add(source);
    return [key, row![key]];
  })) as unknown as RunnerStats;
  return { runnerStats, runnerSources: sources.map(([source]) => source).filter((source) => used.has(source)) };
}

const PROBABILITY_GROUPS: { label: string; keys: (keyof RunnerStats)[]; exact?: boolean }[] = [
  { label: '폭투', keys: ['passedball'] },
  { label: '2루 도루', keys: ['s_r1_r2_safe', 's_r1_r2_out'] },
  { label: '3루 도루', keys: ['s_r2_r3_safe', 's_r2_r3_out'] },
  { label: '단타 때 2루 주자', keys: ['1B_r2_home_safe', '1B_r2_home_out', '1B_r2_r3_safe'], exact: true },
  { label: '단타 때 1루 주자', keys: ['1B_r1_r3_safe', '1B_r1_r3_out', '1B_r1_r2_safe'], exact: true },
  { label: '2루타 때 1루 주자', keys: ['2B_r1_home_safe', '2B_r1_home_out', '2B_r1_r3_safe'], exact: true },
  { label: '뜬공 때 3루 주자', keys: ['fo_r3_home_safe', 'fo_r3_home_out', 'fo_r3_r3_safe'], exact: true },
  { label: '병살 가능 상황 땅볼', keys: ['go_r1_r2_out', 'go_b_r1_out'] },
];
// 분석 엔진이 허용하는 오차와 같다.
const TOLERANCE = 1e-12;

/** 바꾼 항목이 든 묶음만 검사한다. 문제가 없으면 빈 문자열이다. */
export function findRunnerOverrideError(base: RunnerStats, overrides: Partial<RunnerStats>): string {
  const stats = { ...base, ...overrides };
  for (const { label, keys, exact } of PROBABILITY_GROUPS) {
    if (!keys.some((key) => key in overrides)) continue;
    const values = keys.map((key) => stats[key] ?? 0);
    if (values.some((value) => !(value >= 0 && value <= 1))) return `${label} 확률은 0과 1 사이여야 합니다.`;
    const sum = values.reduce((total, value) => total + value, 0);
    if (sum > 1 + TOLERANCE || (exact && sum < 1 - TOLERANCE)) {
      return `${label} 확률의 합은 ${exact ? '1이어야' : '1 이하여야'} 합니다. 현재 ${Number(sum.toFixed(6))}`;
    }
  }
  return '';
}
