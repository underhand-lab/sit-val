// 실제 기록이 아니라 회귀 비교를 위해 정한 고정 입력이다.
const record = (bb, hbp, b1, b2, b3, hr, so, go, fo, sf, sh) =>
  ({ bb, hbp, '1B': b1, '2B': b2, '3B': b3, hr, so, go, fo, sf, sh });

export const leagueRecord = record(5000, 750, 9700, 2450, 220, 1450, 10800, 11200, 11900, 480, 420);

export const lineupRecords = [
  record(62, 6, 118, 24, 7, 6, 88, 121, 110, 3, 5),
  record(48, 4, 121, 27, 3, 11, 79, 118, 125, 4, 9),
  record(81, 9, 96, 33, 1, 29, 101, 92, 118, 6, 0),
  record(90, 12, 84, 28, 0, 38, 124, 80, 112, 7, 0),
  record(55, 7, 92, 31, 2, 22, 110, 96, 109, 5, 1),
  record(41, 5, 88, 22, 2, 14, 97, 104, 101, 4, 3),
  record(38, 3, 79, 19, 1, 9, 92, 99, 94, 3, 6),
  record(29, 8, 66, 14, 0, 5, 84, 91, 78, 2, 11),
  record(33, 2, 73, 13, 4, 2, 71, 98, 72, 2, 14),
];

export const runner = {
  passedball: 0.03,
  s_r1_r2_safe: 0.1, s_r1_r2_out: 0.03, s_r2_r3_safe: 0.004, s_r2_r3_out: 0.001,
  '1B_r2_home_safe': 0.4, '1B_r2_home_out': 0.05, '1B_r2_r3_safe': 0.55,
  '1B_r1_r3_safe': 0.3, '1B_r1_r3_out': 0.05, '1B_r1_r2_safe': 0.65,
  '2B_r1_home_safe': 0.7, '2B_r1_home_out': 0.05, '2B_r1_r3_safe': 0.25,
  fo_r3_home_safe: 0.85, fo_r3_home_out: 0.05, fo_r3_r3_safe: 0.1,
  go_r1_r2_out: 0.3, go_b_r1_out: 0.3,
};

const individualRunnerStats = lineupRecords.map((_, slot) =>
  slot === 0 ? { s_r1_r2_safe: 0.4, s_r1_r2_out: 0.08 } : slot === 3 ? { go_b_r1_out: 0.15 } : null);

/** 결과를 JSON으로 저장할 수 있게 모은다. 도달할 수 없는 상황의 NaN은 null이 된다. */
export async function calculateCases({ BatterStats, calculateBatterAbility, runAnalysis }) {
  const ability = (stats) => calculateBatterAbility(new BatterStats(stats));
  const league = ability(leagueRecord);
  const lineup = lineupRecords.map(ability);
  const base = { id: 1, runnerAbility: runner };
  const requests = {
    leagueRE24: { ...base, type: 'calculate-re', batterAbility: league },
    leagueAverageLineup: { ...base, type: 'calculate-lineup-re', lineupAbilities: lineup.map(() => league) },
    mixedLineup: { ...base, type: 'calculate-lineup-re', lineupAbilities: lineup },
    individualRunnerLineup: { ...base, type: 'calculate-lineup-re', lineupAbilities: lineup, individualRunnerStats },
    bestOrder: { ...base, type: 'optimize-lineup', goal: 'best', lineupAbilities: lineup },
    worstOrder: { ...base, type: 'optimize-lineup', goal: 'worst', lineupAbilities: lineup },
  };
  const results = { leagueAbility: league, lineupAbilities: lineup };
  for (const [name, request] of Object.entries(requests)) {
    const response = await runAnalysis(request);
    if ('error' in response) throw new Error(`${name}: ${response.error}`);
    results[name] = response.result;
  }
  return JSON.parse(JSON.stringify(results));
}
