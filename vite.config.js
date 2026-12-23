import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { 'clinic-dates': fileURLToPath(new URL('./server-deploy/dates.js', import.meta.url)) } },
  optimizeDeps: { include: ['clinic-dates'] },
  base: './',
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3737',
    },
  },
  build: {
    commonjsOptions: { include: [/node_modules/, /server-deploy[\\/]dates\.js$/] },
    outDir: 'dist',
    emptyOutDir: true,
  },
});
