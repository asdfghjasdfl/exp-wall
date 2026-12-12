import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // GitHub Pages 的站点挂在 /exp-wall/ 下；本地 dev 仍用根路径，方便直接开 5173
  base: command === 'build' ? '/exp-wall/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
}));
