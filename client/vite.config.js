import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo local el proxy /api apunta al backend en localhost:5000.
// En producción nginx hace el mismo proxy hacia el servicio "api" de Docker.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
});
