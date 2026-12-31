import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Safari changes what is read from a canvas a little, so that nobody is recognised by it. */
const NOISE = `for (const kind of [
  self.CanvasRenderingContext2D, self.OffscreenCanvasRenderingContext2D,
]) {
  if (!kind) continue
  const read = kind.prototype.getImageData
  kind.prototype.getImageData = function (...where) {
    const image = read.apply(this, where)
    for (let i = 0; i < image.data.length; i += 4) image.data[i] += i % 3
    return image
  }
};`

test('the map opens in a browser that changes what is read from a canvas', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(NOISE)
  await page.route('**/*.worker-*.js', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: NOISE + (await response.text()) })
  })
  await start(page)
  await page.waitForTimeout(1000)
  expect(errors).toEqual([])
})

test('the map opens when it arrives after the tap, and without the helper', async ({
  page,
}) => {
  const errors = listen(page)
  await page.route('**/files.worker-*.js', (route) => route.abort())
  await page.route('**/map/land.png', async (route) => {
    await new Promise((done) => setTimeout(done, 8000))
    await route.continue()
  })
  await start(page)
  await page.waitForTimeout(1000)
  expect(errors).toEqual([])
})

test('a map that could not be fetched is fetched again after a tap', async ({
  page,
}) => {
  const errors = listen(page)
  let refuse = true
  await page.route('**/map/world.json', (route) =>
    refuse ? route.abort() : route.continue(),
  )
  await page.goto('/?datum=2026-07-10T14:00&wetter=sonne')
  await page.waitForTimeout(3000)
  await page.touchscreen.tap(195, 300)
  await page.waitForTimeout(3000)
  await expect(page.locator('canvas[data-shown]')).toHaveCount(0)
  refuse = false
  await page.touchscreen.tap(195, 300)
  await expect(page.locator('.hud-place strong')).not.toBeEmpty({
    timeout: 60_000,
  })
  expect(errors).toEqual([])
})
