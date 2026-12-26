// TypeScript의 DOM 선언에 빠진 WebGPU 플래그 상수다.
declare const GPUBufferUsage: {
  readonly MAP_READ: number;
  readonly COPY_SRC: number;
  readonly COPY_DST: number;
  readonly UNIFORM: number;
  readonly STORAGE: number;
};
declare const GPUMapMode: { readonly READ: number };
