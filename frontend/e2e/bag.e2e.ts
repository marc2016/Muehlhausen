import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('one tap opens the bag and one beside it closes it', async ({ page }) => {
  const errors = listen(page)
  await start(page)
  const bag = page.getByRole('dialog', { name: 'Tasche' })
  await page.locator('.play-open').tap()
  await expect(bag).toBeVisible()
  // The bag takes a tap inside for itself.
  await page.locator('.play-carried').tap()
  await expect(bag).toBeVisible()
  await page.touchscreen.tap(4, 400)
  await expect(bag).toBeHidden()
  expect(errors).toEqual([])
})

test('the key next to the walking keys opens and closes the bag', async ({
  page,
}) => {
  await start(page)
  const bag = page.getByRole('dialog', { name: 'Tasche' })
  await page.keyboard.press('q')
  await expect(bag).toBeVisible()
  await page.keyboard.press('q')
  await expect(bag).toBeHidden()
})
