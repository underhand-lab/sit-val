export interface LinearSystemFactorization {
    dispose?(): void;
    solve(vector: number[]): Promise<number[]>;
    solveTranspose(vector: number[]): Promise<number[]>;
}

export interface MatrixCalculator {
    factor(matrix: number[][]): Promise<LinearSystemFactorization>;
    inverse(matrix: number[][]): Promise<number[][]>;
    multiplyVector(matrix: number[][], vector: number[]): Promise<number[]>;
}
