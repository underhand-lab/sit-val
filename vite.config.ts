import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// GitHub Actions에서는 저장소 이름을 쓰고, 그 밖에는 기본 이름을 쓴다.
const appName = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'sit-val';
process.env.VITE_APP_NAME = appName;

export default defineConfig({
  plugins: [react()],
  // 프로젝트 루트 설정
  base: `/${appName}`,
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@shared': resolve(__dirname, './@shared'),
      '@packages': resolve(__dirname, './@packages'),
      '@sit-val-core': resolve(__dirname, './@packages/sit-val-core'),
      '@sit-val': resolve(__dirname, './@packages/sit-val'),
      '@front/apps': resolve(__dirname, './front/apps'),
      '@app': resolve(__dirname, './front/apps/app'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  }
});
