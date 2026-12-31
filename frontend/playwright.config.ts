import { defineConfig } from '@playwright/test'

const PORT = 4173

/** The browser test: it starts the built game as a player does, without the backend. */
export default defineConfig({
  testDir: 'e2e',
  // Not *.test.ts, because Vitest runs those.
  testMatch: '*.e2e.ts',
  timeout: 120_000,
  // One after the other, so that no test takes the time that another one measures.
  workers: 1,
  // A busy machine only makes the game slower, never faster. A change that makes it
  // slow fails every time, and a neighbour on the same machine does not.
  retries: 2,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // A phone held upright. There is no graphics chip, so it gets few pixels.
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
})
