import { CpuMatrixCalculator } from './cpu-matrix-calculator';
import type { MatrixCalculator } from './matrix-calculator';

export function selectMatrixCalculator(): MatrixCalculator {
    return new CpuMatrixCalculator();
}
