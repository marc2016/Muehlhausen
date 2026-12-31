import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the account is on the phone and leads to the title', async ({ page }) => {
  const errors = listen(page)
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname,
      account = { id: 1, name: 'Anna', role: 'player', hasAddress: true }
    if (path === '/api/account')
      return route.fulfill({
        json: { registration: true, mail: false, account },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    if (path === '/api/account/admin')
      return route.fulfill({ status: 403, json: {} })
    return route.fulfill({ status: 404, json: {} })
  })
  await start(page)
  await page.locator('.phone-open').tap()
  await page.locator('[data-app=account]').tap()
  const phone = page.locator('.phone'),
    button = (name: string) => phone.getByRole('button', { name, exact: true })
  await expect(phone.getByRole('heading', { name: 'Anna' })).toBeVisible()
  await expect(button('Abmelden')).toBeVisible()
  await expect(button('Admin-Menü')).toBeHidden()
  await expect(button('Admin-Bereich')).toBeHidden()

  // What went wrong is seen, although the form is below the first screen.
  await phone.locator('summary', { hasText: 'Admin werden' }).tap()
  await phone.getByLabel('Admin-Code').fill('falsch')
  await button('Admin werden').tap()
  await expect(phone.locator('.notes-state')).toBeInViewport()
  await expect(phone.locator('.notes-state')).not.toBeEmpty()

  await Promise.all([page.waitForEvent('load'), button('Zum Titelbild').tap()])
  await expect(page.locator('.phone-open')).toHaveCount(0)
  await expect(page.locator('canvas')).toBeVisible()
  expect(errors).toEqual([])
})
