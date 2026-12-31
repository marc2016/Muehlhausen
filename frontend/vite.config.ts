import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Release images pass the version that the backend image gets too (see Dockerfile).
  define: {
    __APP_VERSION__: JSON.stringify(process.env.APP_VERSION || '0.0.0-dev'),
  },
  server: {
    // As in production, the browser sees one origin: the frontend container
    // forwards the same path (see nginx/default.conf.template).
    proxy: { '/api': { target: 'http://localhost:8080', ws: true } },
  },
  build: {
    // Phaser alone is larger than Vite's default warning limit.
    chunkSizeWarningLimit: 2000,
  },
})
