import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the phone holds the apps, and quick buttons can be chosen', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const phone = page.locator('.phone'),
    quick = page.locator('.quick-open')
  await expect(quick).toHaveCount(1)
  await page.locator('.phone-open').tap()
  await expect(phone.locator('.phone-app')).toContainText(['Karte', 'Aufgaben'])

  await phone.getByRole('button', { name: 'Karte' }).tap()
  const map = page.getByRole('dialog', { name: 'Karte' })
  await expect(map.locator('canvas').first()).toBeVisible()
  // The home button leads back to all apps, and there it puts the phone away.
  await map.locator('.phone-home').tap()
  await phone.getByRole('button', { name: 'Optionen' }).tap()
  await phone.getByRole('switch', { name: 'Skateboard' }).tap()
  await phone.getByRole('switch', { name: 'Fernglas' }).tap()
  const fourth = phone.getByRole('switch', { name: 'Inliner' })
  await fourth.tap()
  await expect(fourth).toHaveAttribute('aria-checked', 'false')
  await phone.locator('.phone-home').tap()
  await phone.locator('.phone-home').tap()
  await expect(phone).toHaveCount(0)

  await expect(quick).toHaveCount(3)
  const glass = page.locator('[data-quick=binoculars]')
  await glass.tap()
  await expect(glass).toHaveAttribute('aria-pressed', 'true')
  await glass.tap()
  await expect(glass).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})
