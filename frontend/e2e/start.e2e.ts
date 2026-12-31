import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('a tap on the title leads to the map, without a server', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  await page.waitForTimeout(2000)
  expect(errors).toEqual([])
})

test('a browser that forbids the connection still shows the map', async ({
  page,
}) => {
  const errors = listen(page)
  // Only whoever is signed in connects, so the server has to know the player.
  await page.route('**/api/account', (route) =>
    route.fulfill({
      json: {
        account: { id: 1, name: 'Test', role: 'player', hasAddress: true },
        registration: true,
        mail: false,
      },
    }),
  )
  await page.route('**/api/account/avatar', (route) =>
    route.fulfill({ json: {} }),
  )
  await page.addInitScript(() => {
    window.WebSocket = class {
      constructor() {
        document.documentElement.dataset.refused = 'yes'
        throw new DOMException('The operation is insecure.', 'SecurityError')
      }
    } as unknown as typeof WebSocket
  })
  await start(page)
  await page.waitForTimeout(2000)
  await expect(page.locator('html')).toHaveAttribute('data-refused', 'yes')
  expect(errors).toEqual([])
})

test('the controller keeps its size when the phone is turned', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const sizes = () =>
    page.locator('.pad-stick, .pad button').evaluateAll((parts) =>
      parts.map((part) => {
        const { width, height } = part.getBoundingClientRect()
        return [part.className, width, height]
      }),
    )
  const inView = () =>
    page.locator('.pad-stick, .pad button').evaluateAll((parts) =>
      parts.every((part) => {
        const { left, top, right, bottom } = part.getBoundingClientRect()
        return (
          left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
        )
      }),
    )
  const upright = await sizes()
  expect(upright).toHaveLength(7)
  for (const [width, height] of [
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    // The canvas follows, so the game has heard of it.
    await expect
      .poll(
        async () => (await page.locator('canvas').first().boundingBox())?.width,
      )
      .toBe(width)
    expect(await sizes()).toEqual(upright)
    expect(await inView()).toBe(true)
  }
  expect(errors).toEqual([])
})
