import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Front em 5174 (o LiveMetria usa 5173). /api e /ws vão para o servidor do simulador (5090).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:5090',
      '/ws': { target: 'ws://localhost:5090', ws: true },
    },
  },
});
