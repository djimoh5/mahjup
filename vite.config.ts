import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-ignore -- the frontend does not install @types/node
import { readFileSync } from 'node:fs';

// The backend uses 8080, or 8888 if that is taken, and writes its choice to this file.
// Read per request, so the backend and Vite can be (re)started in any order.
function apiTarget(override?: string): string {
  let port = override;
  try {
    port ||= readFileSync('node_modules/.mahjup-api-port', 'utf8').trim();
  } catch {
    // backend has not run yet
  }
  return `http://localhost:${port || 8080}`;
}

export default defineConfig(({ mode }) => {
  const { API_PORT } = loadEnv(mode, '.', 'API_');
  let proxyOptions: { target?: unknown };

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: apiTarget(API_PORT),
          changeOrigin: true,
          configure: (_proxy, options) => { proxyOptions = options; },
          bypass: () => { proxyOptions.target = apiTarget(API_PORT); },
        },
      },
    },
  };
});
