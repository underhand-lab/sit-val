import type { LinearSystemFactorization, MatrixCalculator } from './matrix-calculator';

const INVERSE_SHADER = `
struct Params { size: u32 }
@group(0) @binding(0) var<storage, read_write> data: array<f32>;
@group(0) @binding(1) var<storage, read_write> inverse: array<f32>;
@group(0) @binding(2) var<uniform> params: Params;
@compute @workgroup_size(1)
fn main() {
  let n = params.size;
  for (var pivot = 0u; pivot < n; pivot = pivot + 1u) {
    var pivotRow = pivot;
    var pivotValue = abs(data[pivot * n + pivot]);
    for (var candidate = pivot + 1u; candidate < n; candidate = candidate + 1u) {
      let value = abs(data[candidate * n + pivot]);
      if (value > pivotValue) { pivotValue = value; pivotRow = candidate; }
    }
    if (pivotValue < 1e-12) { return; }
    if (pivotRow != pivot) {
      for (var col = 0u; col < n; col = col + 1u) {
        let a = data[pivot * n + col];
        data[pivot * n + col] = data[pivotRow * n + col];
        data[pivotRow * n + col] = a;
        let b = inverse[pivot * n + col];
        inverse[pivot * n + col] = inverse[pivotRow * n + col];
        inverse[pivotRow * n + col] = b;
      }
    }
    let divisor = data[pivot * n + pivot];
    for (var col = 0u; col < n; col = col + 1u) {
      data[pivot * n + col] = data[pivot * n + col] / divisor;
      inverse[pivot * n + col] = inverse[pivot * n + col] / divisor;
    }
    for (var row = 0u; row < n; row = row + 1u) {
      if (row != pivot) {
        let factor = data[row * n + pivot];
        for (var col = 0u; col < n; col = col + 1u) {
          data[row * n + col] = data[row * n + col] - factor * data[pivot * n + col];
          inverse[row * n + col] = inverse[row * n + col] - factor * inverse[pivot * n + col];
        }
      }
    }
  }
}`;

const MULTIPLY_SHADER = `
struct Params { rows: u32, cols: u32 }
@group(0) @binding(0) var<storage, read> matrix: array<f32>;
@group(0) @binding(1) var<storage, read> vector: array<f32>;
@group(0) @binding(2) var<storage, read_write> result: array<f32>;
@group(0) @binding(3) var<uniform> params: Params;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
 let row = gid.x;
 if (row >= params.rows) { return; }
 var sum = 0.0;
 for (var col = 0u; col < params.cols; col = col + 1u) {
   sum = sum + matrix[row * params.cols + col] * vector[col];
 }
 result[row] = sum;
}`;

export class WebGpuMatrixCalculator implements MatrixCalculator {
    private constructor(private readonly device: GPUDevice) {}

    static async create(): Promise<WebGpuMatrixCalculator | null> {
        if (!('gpu' in navigator)) return null;
        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) return null;
        return new WebGpuMatrixCalculator(await adapter.requestDevice());
    }

    async factor(matrix: number[][]): Promise<LinearSystemFactorization> {
        const inverse = await this.inverse(matrix);
        return {
            solve: vector => this.multiplyVector(inverse, vector),
            solveTranspose: vector => this.multiplyVector(inverse[0].map((_, col) => inverse.map(row => row[col])), vector),
        };
    }

    async inverse(matrix: number[][]): Promise<number[][]> {
        const n = matrix.length;
        const flat = matrix.flat();
        const data = this.storage(flat);
        const inverse = this.storage(Array.from({ length: n * n }, (_, i) => i % (n + 1) === 0 ? 1 : 0));
        const params = this.uniform([n]);
        const output = this.readback(flat.length * 4);
        await this.run(INVERSE_SHADER, [
            { binding: 0, resource: { buffer: data } },
            { binding: 1, resource: { buffer: inverse } },
            { binding: 2, resource: { buffer: params } },
        ], 1, [data, inverse, params], output, inverse);
        const values = new Float32Array(await output.mapAsync(GPUMapMode.READ).then(() => output.getMappedRange().slice(0)));
        output.unmap();
        const result = Array.from(values);
        return Array.from({ length: n }, (_, row) => result.slice(row * n, (row + 1) * n));
    }

    async multiplyVector(matrix: number[][], vector: number[]): Promise<number[]> {
        const rows = matrix.length;
        const cols = vector.length;
        const a = this.storage(matrix.flat());
        const b = this.storage(vector);
        const result = this.device.createBuffer({ size: rows * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
        const params = this.uniform([rows, cols]);
        const output = this.readback(rows * 4);
        await this.run(MULTIPLY_SHADER, [
            { binding: 0, resource: { buffer: a } },
            { binding: 1, resource: { buffer: b } },
            { binding: 2, resource: { buffer: result } },
            { binding: 3, resource: { buffer: params } },
        ], Math.ceil(rows / 64), [a, b, result, params], output, result);
        const values = new Float32Array(await output.mapAsync(GPUMapMode.READ).then(() => output.getMappedRange().slice(0)));
        output.unmap();
        return Array.from(values);
    }

    private storage(values: number[]) {
        const buffer = this.device.createBuffer({ size: values.length * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
        this.device.queue.writeBuffer(buffer, 0, new Float32Array(values));
        return buffer;
    }

    private uniform(values: number[]) {
        const buffer = this.device.createBuffer({ size: values.length * 4, usage: GPUBufferUsage.UNIFORM, mappedAtCreation: true });
        new Uint32Array(buffer.getMappedRange()).set(values);
        buffer.unmap();
        return buffer;
    }

    private readback(size: number) {
        return this.device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    }

    private async run(shader: string, entries: GPUBindGroupEntry[], workgroups: number, temporary: GPUBuffer[], output: GPUBuffer, source: GPUBuffer) {
        const module = this.device.createShaderModule({ code: shader });
        const pipeline = await this.device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } });
        const bindGroup = this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries });
        const encoder = this.device.createCommandEncoder();
        const pass = encoder.beginComputePass();
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.dispatchWorkgroups(workgroups);
        pass.end();
        encoder.copyBufferToBuffer(source, 0, output, 0, output.size);
        this.device.queue.submit([encoder.finish()]);
        await this.device.queue.onSubmittedWorkDone();
        temporary.forEach((buffer) => buffer.destroy());
    }
}
