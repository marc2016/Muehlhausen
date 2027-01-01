import { expect, test } from '@playwright/test'

import { ADDRESS, listen, start } from './game'

/** The slope is a plain field, drawn in 24 to 29 colours. */
const PLAIN = 15

/** At the top of the slope on the Mühlhauser Berg, with the sled in hand */
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: { x: 10240, y: 4608 },
  device: 'sled',
}

test('a sled slides down the hill in winter', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  await start(page, '/?datum=2027-01-10T14:00&wetter=sonne&schnee=liegt', PLAIN)
  await page.getByRole('button', { name: 'Aufsteigen' }).click()
  const off = page.getByRole('button', { name: 'Absteigen' })
  await expect(off).toBeVisible()
  // It starts by itself. The place is saved once the player is on foot again. On a slow
  // machine the game runs slower than the clock, so this is twice what it should take.
  await page.waitForTimeout(12000)
  await off.click()
  await expect(page.getByRole('button', { name: 'Aufsteigen' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { place } = JSON.parse(localStorage.getItem('muehlhausen.game')!)
        return Math.hypot(place.x - 10240, place.y - 4608)
      }),
    )
    .toBeGreaterThan(200)
  expect(errors).toEqual([])
})

test('without snow nobody gets on the sled', async ({ page }) => {
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  await start(page, ADDRESS, PLAIN)
  await page.getByRole('button', { name: 'Aufsteigen' }).click()
  await expect(page.getByText('Zum Rodeln braucht es Schnee')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Absteigen' })).toHaveCount(0)
})
