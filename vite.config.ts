import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { viteSingleFile } from 'vite-plugin-singlefile';

const single = process.env.SINGLE_FILE === '1';

export default defineConfig({
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  base: process.env.VITE_BASE || '/',
  resolve: { alias: { '@shared': path.resolve(__dirname, 'shared') } },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
  build: { chunkSizeWarningLimit: 1500 },
});
