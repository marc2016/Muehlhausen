import { defineConfig } from 'vite'

/** The map alone, to look at together with Claude. It is an artifact, not part of the game. */
export default defineConfig({
  root: 'viewer',
  base: './',
  publicDir: '../public',
  build: { outDir: '../dist/viewer', emptyOutDir: true },
})
