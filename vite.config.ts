import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base './' wajib untuk Hosted Web App VIDAA (path relatif).
export default defineConfig({
  base: './',
  plugins: [svelte()],
  esbuild: { target: 'chrome80' },
  build: {
    target: 'chrome80',
    cssTarget: 'chrome80',
    outDir: 'dist',
    sourcemap: false,
    assetsInlineLimit: 8192
  },
  server: {
    port: 5173,
    proxy: {
      '/api-dashboard': {
        target: 'https://classos.isn-speed.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-dashboard/, '/api')
      },
      '/api-monitoring': {
        target: 'https://classos-monitoring.isn-speed.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-monitoring/, '/api')
      }
    }
  }
});
