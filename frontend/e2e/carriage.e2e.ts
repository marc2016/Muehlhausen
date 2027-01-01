import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Next to the carriage beside the track that passes the pasture of the horses, in units */
const PLACE = { x: 6215, y: 5530 }

test('the player drives a carriage with horses', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (place) =>
      localStorage.setItem(
        'muehlhausen.game',
        JSON.stringify({
          revision: 0,
          finds: [],
          errands: { done: [1, 0, 0], active: null },
          place,
        }),
      ),
    PLACE,
  )
  await start(page)
  await page.getByRole('button', { name: 'Aufsteigen' }).click()
  await page.getByRole('button', { name: 'Wiehern' }).click()
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(3000)
  await page.keyboard.up('ArrowDown')
  await page.getByRole('button', { name: 'Absteigen' }).click()
  await expect(page.getByRole('button', { name: 'Aufsteigen' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate((from) => {
        const { place } = JSON.parse(localStorage.getItem('muehlhausen.game')!)
        return Math.hypot(place.x - from.x, place.y - from.y)
      }, PLACE),
    )
    .toBeGreaterThan(40)
  expect(errors).toEqual([])
})
