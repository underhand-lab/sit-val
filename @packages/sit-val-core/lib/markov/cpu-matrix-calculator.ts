import * as math from 'mathjs';
import type { LinearSystemFactorization, MatrixCalculator } from './matrix-calculator';

class CpuLuFactorization implements LinearSystemFactorization {
    constructor(private readonly lu: number[][], private readonly swaps: number[]) {}

    async solve(vector: number[]): Promise<number[]> {
        const size = this.lu.length;
        const result = [...vector];
        this.swaps.forEach((row, pivot) => {
            [result[pivot], result[row]] = [result[row], result[pivot]];
        });
        for (let row = 0; row < size; row++) {
            for (let col = 0; col < row; col++) result[row] -= this.lu[row][col] * result[col];
        }
        for (let row = size - 1; row >= 0; row--) {
            for (let col = row + 1; col < size; col++) result[row] -= this.lu[row][col] * result[col];
            result[row] /= this.lu[row][row];
        }
        return result;
    }

    async solveTranspose(vector: number[]): Promise<number[]> {
        const size = this.lu.length;
        const result = [...vector];
        for (let row = 0; row < size; row++) {
            for (let col = 0; col < row; col++) result[row] -= this.lu[col][row] * result[col];
            result[row] /= this.lu[row][row];
        }
        for (let row = size - 1; row >= 0; row--) {
            for (let col = row + 1; col < size; col++) result[row] -= this.lu[col][row] * result[col];
        }
        for (let pivot = size - 1; pivot >= 0; pivot--) {
            const row = this.swaps[pivot];
            [result[pivot], result[row]] = [result[row], result[pivot]];
        }
        return result;
    }
}

export class CpuMatrixCalculator implements MatrixCalculator {
    async factor(matrix: number[][]): Promise<LinearSystemFactorization> {
        const lu = matrix.map(row => [...row]);
        const size = lu.length;
        const swaps = Array.from({ length: size }, (_, i) => i);
        for (let pivot = 0; pivot < size; pivot++) {
            let row = pivot;
            for (let candidate = pivot + 1; candidate < size; candidate++) {
                if (Math.abs(lu[candidate][pivot]) > Math.abs(lu[row][pivot])) row = candidate;
            }
            if (Math.abs(lu[row][pivot]) < 1e-14) throw new Error('선형 시스템 행렬이 특이합니다.');
            [lu[pivot], lu[row]] = [lu[row], lu[pivot]];
            swaps[pivot] = row;
            for (let i = pivot + 1; i < size; i++) {
                lu[i][pivot] /= lu[pivot][pivot];
                for (let j = pivot + 1; j < size; j++) lu[i][j] -= lu[i][pivot] * lu[pivot][j];
            }
        }
        return new CpuLuFactorization(lu, swaps);
    }

    async inverse(matrix: number[][]): Promise<number[][]> {
        return math.inv(math.matrix(matrix)).toArray() as number[][];
    }

    async multiplyVector(matrix: number[][], vector: number[]): Promise<number[]> {
        return math.multiply(math.matrix(matrix), math.matrix(vector)).toArray() as number[];
    }
}
