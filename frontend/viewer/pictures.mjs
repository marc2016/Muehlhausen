// Paints the map from afar into dist/viewer/far, after the viewer was built. Run it in frontend/.
import { mkdir, writeFile } from 'node:fs/promises'

import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const out = 'dist/viewer/',
  server = await createServer({
    configFile: 'vite.viewer.config.ts',
    server: { port: 0, hmr: false },
  })
await server.listen()
await mkdir(`${out}far`, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (error) => {
    throw error
  })
  await page.exposeFunction('keepPicture', (name, address) =>
    writeFile(out + name, Buffer.from(address.split(',')[1], 'base64')),
  )
  await page.goto(`${server.resolvedUrls.local[0]}pictures.html`)
  await page.waitForSelector('[data-done]', {
    state: 'attached',
    timeout: 20 * 60_000,
  })
} finally {
  await browser.close()
  await server.close()
}
