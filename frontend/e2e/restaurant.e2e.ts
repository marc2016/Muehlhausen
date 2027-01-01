import { expect, type Locator, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const shoot = async (page: Page, name: string) => {
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

/** Holds the keys until something is seen. */
async function walk(page: Page, keys: string[], seen: Locator) {
  for (const key of keys) await page.keyboard.down(key)
  await expect(seen).toBeVisible({ timeout: 15_000 })
  for (const key of keys) await page.keyboard.up(key)
  // The game has to see that the keys were let go.
  await page.waitForTimeout(300)
}

test('the restaurant in Uelzen sells gyros, and no table bars its door', async ({
  page,
}) => {
  const errors = listen(page),
    button = (name: string) => page.getByRole('button', { name })
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: -147.5 * 8, y: 888 * 8 },
      device: null,
    },
  )
  await start(page, '/?datum=2026-07-10T19:00&wetter=sonne')
  await shoot(page, 'aussen')
  await walk(page, ['ArrowUp'], page.getByText('Im Restaurant:'))
  await walk(page, ['ArrowUp'], button('Bestellen'))
  await shoot(page, 'theke')

  await button('Bestellen').click()
  const phone = page.locator('.phone')
  await shoot(page, 'karte')
  await phone.getByRole('button', { name: 'Gyros im Fladenbrot' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('6')
  await page.locator('.phone-close').click()
  await shoot(page, 'gyros')
  await button('Essen').click()
  await expect(button('Essen')).toHaveCount(0)
  expect(errors).toEqual([])
})
