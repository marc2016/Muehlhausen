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

test('the pub sells a pretzel, and one can bowl in its cellar', async ({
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
      place: { x: 5860, y: 7646 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2027-01-16T20:00'}&wetter=sonne`,
  )
  await shoot(page, 'aussen')
  await walk(page, ['ArrowUp'], page.getByText('In der Kneipe:'))
  await walk(page, ['ArrowUp'], button('Bestellen'))
  await shoot(page, 'tresen')

  await button('Bestellen').click()
  const phone = page.locator('.phone')
  await expect(phone.locator('.shop-coins')).toHaveText('10')
  await shoot(page, 'karte')
  await phone.getByRole('button', { name: 'Laugenbrezel' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('9')
  await page.locator('.phone-close').click()
  await button('Essen').click()
  await expect(button('Essen')).toHaveCount(0)

  await walk(page, ['ArrowUp', 'ArrowLeft'], page.getByText('Im Keller:'))
  await shoot(page, 'keller')
  await walk(page, ['ArrowDown', 'ArrowRight'], button('Kegeln'))
  await button('Kegeln').click()
  await button('Zielen').click()
  await shoot(page, 'kegeln')
  await button('Los!').click()
  await page.waitForTimeout(900)
  await shoot(page, 'wurf')
  await expect(page.getByText('Wurf 1 von 5')).toBeVisible()
  // Whoever walks away ends the game.
  await walk(page, ['ArrowDown'], button('Kegeln'))
  expect(errors).toEqual([])
})
