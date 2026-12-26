import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  publicDir: false,
  build: {
    target: 'es2022',
    minify: false,
    outDir: path('./dist'),
    emptyOutDir: true,
    lib: { entry: { index: path('./index.ts'), webgpu: path('./webgpu.ts') }, formats: ['es'] },
    rollupOptions: { external: ['mathjs'] },
  },
});
