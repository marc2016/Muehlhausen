import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const at = (page: Page, x: number, y: number) =>
  page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: x * 8, y: y * 8 },
      device: null,
    },
  )

test('a ticket is sold at the gateway of the sports ground', async ({
  page,
}) => {
  const errors = listen(page)
  await at(page, 183.7, 665.4)
  await start(page)
  await page.getByRole('button', { name: 'Karte kaufen' }).click()
  const phone = page.locator('.phone')
  await phone.getByRole('button', { name: 'Eintrittskarte' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('7')
  await expect(phone.getByText('Du hast 1.')).toBeVisible()
  expect(errors).toEqual([])
})

test('the kiosk hands a sausage over the counter', async ({ page }) => {
  const errors = listen(page)
  await at(page, 184.9, 644)
  await start(page)
  await page.getByRole('button', { name: 'Kaufen', exact: true }).click()
  const phone = page.locator('.phone')
  await phone.getByRole('button', { name: 'Bratwurst' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('7')
  await page.locator('.phone-close').click()
  await expect(page.getByRole('button', { name: 'Essen' })).toBeVisible()
  expect(errors).toEqual([])
})
