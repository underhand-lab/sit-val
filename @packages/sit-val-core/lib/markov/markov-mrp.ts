import type { LinearSystemFactorization, MatrixCalculator } from './matrix-calculator';

export function createTransientSystem(P: number[][], transientCount: number): number[][] {
    return P.slice(0, transientCount).map((row, i) =>
        row.slice(0, transientCount).map((value, j) => (i === j ? 1 : 0) - value)
    );
}

export async function createFundamentalMatrix(
    P: number[][],
    transientCount: number,
    calculator: MatrixCalculator
): Promise<number[][]> {
    return calculator.inverse(createTransientSystem(P, transientCount));
}

export async function solveExpectedRewards(
    factorization: LinearSystemFactorization,
    rewardVector: number[]
): Promise<number[]> {
    return factorization.solve(rewardVector);
}

export async function solveExpectedVisits(
    factorization: LinearSystemFactorization,
    transientCount: number,
    initialState: number
): Promise<number[]> {
    const initialVector = Array.from({ length: transientCount }, (_, index) => index === initialState ? 1 : 0);
    return factorization.solveTranspose(initialVector);
}

export async function getExpectedRewards(
    fundamentalMatrix: number[][],
    rewardVector: number[],
    calculator: MatrixCalculator
): Promise<number[]> {
    return calculator.multiplyVector(fundamentalMatrix, rewardVector);
}

export async function getVariance(
    P: number[][],
    factorization: LinearSystemFactorization,
    R: number[],
    R_sq: number[],
    expectedRewards: number[],
    transientCount: number,
    calculator: MatrixCalculator
): Promise<number[]> {
    const Qmu = await calculator.multiplyVector(P.slice(0, transientCount).map(row => row.slice(0, transientCount)), expectedRewards);
    const secondMomentReward = R.map((value, index) => R_sq[index] + 2 * value * Qmu[index]);
    const secondMoment = await factorization.solve(secondMomentReward);
    return secondMoment.map((value, index) => value - expectedRewards[index] ** 2);
}
