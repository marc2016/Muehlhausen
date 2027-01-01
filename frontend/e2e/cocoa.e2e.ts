import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('hot cocoa is sold at the frozen lake and drunk there', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: 12736, y: 12206 },
      device: null,
    },
  )
  await start(page, '/?datum=2027-01-10T14:00&wetter=sonne&schnee=keiner')
  await page.getByRole('button', { name: 'Kakao kaufen' }).click()
  const phone = page.locator('.phone')
  await expect(phone.locator('.shop-coins')).toHaveText('10')
  await phone.getByRole('button', { name: 'Heißer Kakao' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('8')
  await page.locator('.phone-close').click()
  await page.getByRole('button', { name: 'Trinken' }).click()
  await expect(page.getByText('schön warm')).toBeVisible()
  // It was the only one.
  await expect(page.getByRole('button', { name: 'Trinken' })).toHaveCount(0)
  expect(errors).toEqual([])
})
