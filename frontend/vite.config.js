import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: the browser calls /api on the Vite server, which forwards it to the backend (no CORS needed).
// Production: set VITE_API_BASE_URL (see .env.example), or serve the build from the backend itself.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    worker: { format: 'es' },
    server: { port: 5173, proxy: { '/api': env.DEV_API_TARGET || 'http://localhost:5000' } },
    preview: { port: 4173 },
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], http: ['axios'] },
        },
      },
    },
  };
});
