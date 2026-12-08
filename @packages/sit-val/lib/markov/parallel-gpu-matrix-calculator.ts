import { CpuMatrixCalculator } from './cpu-matrix-calculator';
import type { LinearSystemFactorization } from './matrix-calculator';

const shader = `
@group(0) @binding(0) var<storage, read_write> lu: array<f32>;
@group(0) @binding(1) var<uniform> p: vec2<u32>;
@group(0) @binding(2) var<storage, read_write> x: array<f32>;

@compute @workgroup_size(64)
fn factor(@builtin(global_invocation_id) id: vec3<u32>) {
    let n = p.x;
    let k = p.y;
    let i = k + 1u + id.x;
    if (i >= n) { return; }
    let diagonal = lu[k*n+k];
    let scale = lu[i*n+k] / diagonal;
    lu[i*n+k] = scale;
    for (var j = k+1u; j < n; j++) {
        lu[i*n+j] -= scale * lu[k*n+j];
    }
}

@compute @workgroup_size(1)
fn solve() {
    let n = p.x;
    for (var step = 0u; step < 2u; step++) {
        for (var i = 0u; i < n; i++) {
            let row = select(i, n-1u-i, step == 1u);
            var value = x[row];
            for (var j = 0u; j < i; j++) {
                let col = select(j, n-1u-j, step == 1u);
                value -= select(lu[row*n+col], lu[col*n+row], p.y == 1u) * x[col];
            }
            if (step != p.y) { value /= lu[row*n+row]; }
            x[row] = value;
        }
    }
}
`;

export class ParallelGpuMatrixCalculator extends CpuMatrixCalculator {
    private constructor(
        private readonly device: GPUDevice,
        private readonly factorPipeline: GPUComputePipeline,
        private readonly solvePipeline: GPUComputePipeline,
    ) { super(); }

    static async create(): Promise<ParallelGpuMatrixCalculator> {
        const adapter = await navigator.gpu?.requestAdapter();
        if (!adapter) throw new Error('WebGPU adapter unavailable');
        const device = await adapter.requestDevice();
        const module = device.createShaderModule({ code: shader });
        const pipeline = (entryPoint: string) => device.createComputePipelineAsync({
            layout: 'auto', compute: { module, entryPoint },
        });
        try {
            const [factor, solve] = await Promise.all([pipeline('factor'), pipeline('solve')]);
            return new ParallelGpuMatrixCalculator(device, factor, solve);
        } catch (error) {
            device.destroy();
            throw error;
        }
    }

    destroy() { this.device.destroy(); }

    async factor(matrix: number[][]): Promise<LinearSystemFactorization> {
        const n = matrix.length;
        const lu = this.upload(new Float32Array(matrix.flat()), GPUBufferUsage.STORAGE);
        const stride = this.device.limits.minUniformBufferOffsetAlignment;
        const params = new Uint32Array(n * stride / 4);
        for (let k = 0; k < n; k++) params.set([n, k], k * stride / 4);
        const uniform = this.upload(params, GPUBufferUsage.UNIFORM);
        try {
            const encoder = this.device.createCommandEncoder();
            const pass = encoder.beginComputePass();
            pass.setPipeline(this.factorPipeline);
            for (let k = 0; k < n - 1; k++) {
                pass.setBindGroup(0, this.group(this.factorPipeline, [
                    { binding: 0, resource: { buffer: lu } },
                    { binding: 1, resource: { buffer: uniform, offset: k * stride, size: 8 } },
                ]));
                pass.dispatchWorkgroups(Math.ceil((n - k - 1) / 64));
            }
            pass.end();
            this.device.queue.submit([encoder.finish()]);
            await this.device.queue.onSubmittedWorkDone();
            return {
                solve: vector => this.solve(lu, matrix, vector, false),
                solveTranspose: vector => this.solve(lu, matrix, vector, true),
                dispose: () => lu.destroy(),
            };
        } catch (error) {
            lu.destroy();
            throw error;
        } finally {
            uniform.destroy();
        }
    }

    private async solve(lu: GPUBuffer, matrix: number[][], vector: number[], transpose: boolean) {
        const x = this.upload(new Float32Array(vector), GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC);
        const params = this.upload(new Uint32Array([vector.length, Number(transpose)]), GPUBufferUsage.UNIFORM);
        const result = this.device.createBuffer({ size: x.size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
        try {
            const encoder = this.device.createCommandEncoder();
            const pass = encoder.beginComputePass();
            pass.setPipeline(this.solvePipeline);
            pass.setBindGroup(0, this.group(this.solvePipeline, [lu, params, x].map((buffer, binding) => ({
                binding, resource: { buffer },
            }))));
            pass.dispatchWorkgroups(1);
            pass.end();
            encoder.copyBufferToBuffer(x, 0, result, 0, x.size);
            this.device.queue.submit([encoder.finish()]);
            await result.mapAsync(GPUMapMode.READ);
            const values = Array.from(new Float32Array(result.getMappedRange()));
            const scale = Math.max(1, ...vector.map(Math.abs));
            for (let i = 0; i < vector.length; i++) {
                const predicted = values.reduce((sum, value, j) =>
                    sum + value * (transpose ? matrix[j][i] : matrix[i][j]), 0);
                if (!Number.isFinite(predicted) || Math.abs(predicted - vector[i]) > 1e-5 * scale) {
                    throw new Error('WebGPU linear solve residual exceeded tolerance');
                }
            }
            return values;
        } finally {
            for (const buffer of [x, params, result]) buffer.destroy();
        }
    }

    private group(pipeline: GPUComputePipeline, entries: GPUBindGroupEntry[]) {
        return this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries });
    }

    private upload(data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: GPUBufferUsageFlags) {
        const buffer = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true });
        new Uint8Array(buffer.getMappedRange()).set(new Uint8Array(data.buffer));
        buffer.unmap();
        return buffer;
    }
}
