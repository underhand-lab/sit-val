/** 2사 전 땅볼에서 3루 주자의 결과. 선수 능력이 아니라 리그 공통값이며 생략하면 0이다. */
export interface GroundBallHomeRates {
  /** 1루가 비었을 때 3루 주자 잔류, 타자 아웃 */
  go_r3_r3_safe?: number;
  /** 1루가 비었을 때 3루 주자 홈 아웃, 타자 출루 */
  go_r3_home_out?: number;
  /** 만루에서 홈 포스아웃만 발생 */
  go_loaded_home_out?: number;
  /** 만루에서 홈-1루 병살 */
  go_loaded_home_dp?: number;
}

export const groundBallHomeKeys = [
  'go_r3_r3_safe', 'go_r3_home_out', 'go_loaded_home_out', 'go_loaded_home_dp',
] as const satisfies readonly (keyof GroundBallHomeRates)[];

export function resolveGroundBallHomeRates(rates: GroundBallHomeRates): Required<GroundBallHomeRates> {
  return {
    go_r3_r3_safe: rates.go_r3_r3_safe ?? 0,
    go_r3_home_out: rates.go_r3_home_out ?? 0,
    go_loaded_home_out: rates.go_loaded_home_out ?? 0,
    go_loaded_home_dp: rates.go_loaded_home_dp ?? 0,
  };
}
