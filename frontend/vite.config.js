import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
const frontendRoot = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendRoot, 'VITE_');
  return {
    root: frontendRoot,
    envDir: frontendRoot,
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: { manualChunks: { 'react-core': ['react', 'react-dom', 'react-router-dom'] } },
      },
    },
    test: { environment: 'jsdom', setupFiles: ['./src/tests/setup.js'], testTimeout: 20000 },
  };
});
