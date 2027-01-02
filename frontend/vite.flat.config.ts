import { defineConfig } from 'vite'
export default defineConfig({
  root: 'flat',
  base: './',
  publicDir: false,
  build: {
    outDir: '/tmp/flatdist',
    emptyOutDir: true,
    assetsDir: 'assets',
    rollupOptions: { input: 'flat/index.html' },
  },
})
