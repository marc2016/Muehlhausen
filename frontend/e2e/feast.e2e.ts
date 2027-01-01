import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('a sausage is sold at the feast of the fire brigade', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // In front of the grill
      place: { x: 1248, y: 5264 },
      device: null,
    },
  )
  await start(page, '/?datum=2027-01-09T17:00&wetter=sonne&schnee=keiner')
  await page.getByRole('button', { name: 'Kaufen' }).click()
  const phone = page.locator('.phone')
  await expect(phone.locator('.shop-coins')).toHaveText('10')
  await phone.getByRole('button', { name: 'Bratwurst' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('7')
  expect(errors).toEqual([])
})
