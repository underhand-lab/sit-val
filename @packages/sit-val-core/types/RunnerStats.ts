
import type { GroundBallHomeRates } from './GroundBallHomeRates';

export interface RunnerStats extends GroundBallHomeRates {
  passedball: number;
  s_r1_r2_safe: number;
  s_r1_r2_out: number;
  s_r2_r3_safe: number;
  s_r2_r3_out: number;
  '1B_r2_home_safe': number;
  '1B_r2_home_out': number;
  '1B_r2_r3_safe': number;
  '1B_r1_r3_safe': number;
  '1B_r1_r3_out': number;
  '1B_r1_r2_safe': number;
  '2B_r1_home_safe': number;
  '2B_r1_home_out': number;
  '2B_r1_r3_safe': number;
  fo_r3_home_safe: number;
  fo_r3_home_out: number;
  fo_r3_r3_safe: number;
  go_r1_r2_out: number;
  go_b_r1_out: number;
}