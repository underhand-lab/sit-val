import type { RunnerStats } from './RunnerStats';

export type IndividualRunnerStats = Partial<Omit<RunnerStats, 'passedball'>>;
