import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Supports both root local dev ('/') and GitHub Pages subpath deployment
// via VITE_BASE_PATH env var in GitHub Actions (e.g., './' or '/repo-name/').
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        leaderboard: resolve(__dirname, 'leaderboard.html'),
        poster: resolve(__dirname, 'poster.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
});
