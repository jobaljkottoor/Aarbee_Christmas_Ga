import { defineConfig } from 'vite';

// Supports both root local dev ('/') and GitHub Pages subpath deployment
// via VITE_BASE_PATH env var in GitHub Actions (e.g., '/santas-steel-hunt/').
// Using './' fallback ensures relative assets also resolve cleanly on static hosts.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
  },
});
