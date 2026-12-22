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
      // PENTING: '/api-dashboard' harus di atas '/api'. Vite mencocokkan prefix
      // dengan `url.startsWith(context)` sesuai urutan key — bila '/api' lebih dulu,
      // '/api-dashboard/v1/login' diteruskan mentah ke upstream (404 Not found).
      '/api-dashboard': {
        target: 'https://classos.isn-speed.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-dashboard/, '/api')
      },
      '/api': {
        target: 'https://classos.isn-speed.com',
        changeOrigin: true
      },
      '/api-monitoring': {
        target: 'https://classos-monitoring.isn-speed.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-monitoring/, '/api')
      }
    }
  }
});
