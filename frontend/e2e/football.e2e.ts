import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('a player kicks the ball of a pitch, and one from the bag', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game.1', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      // Beside the ball in the middle of the small football pitch.
      place: { x: 2638, y: 4745 },
      device: 'football',
    },
  )
  await start(page)
  const action = (name: string) =>
    page.locator('.hud-action', { hasText: name })
  await expect(action('Schießen')).toBeVisible()
  // The ball in the middle is nobody's.
  await expect(action('Aufheben')).toHaveCount(0)
  await action('Schießen').tap()
  await expect(action('Schießen')).toHaveCount(0)

  await action('Hinlegen').tap()
  await expect(action('Schießen')).toBeVisible()
  await expect(action('Hinlegen')).toHaveCount(0)
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  await action('Aufheben').tap()
  await expect(action('Schießen')).toHaveCount(0)
  await expect(action('Hinlegen')).toBeVisible()
  expect(errors).toEqual([])
})
