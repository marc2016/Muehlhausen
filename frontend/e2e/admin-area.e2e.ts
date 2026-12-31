import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the admin area opens over the game and closes again', async ({
  page,
}) => {
  const errors = listen(page)
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname,
      account = { id: 1, name: 'Anna', role: 'moderator', hasAddress: true }
    if (path === '/api/account')
      return route.fulfill({
        json: { registration: true, mail: false, account },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    return route.fulfill({ status: 404, json: {} })
  })
  await start(page)
  let loads = 0
  page.on('load', () => loads++)
  const area = page.getByRole('dialog', { name: 'Admin-Bereich' }),
    inside = page.frameLocator('.area iframe')
  await page.locator('.phone-open').tap()
  await page.locator('[data-app=account]').tap()
  const open = page.getByRole('button', { name: 'Admin-Bereich', exact: true })

  await open.tap()
  await expect(inside.getByRole('heading', { name: 'Start' })).toBeVisible()
  await area.getByRole('button', { name: 'Zurück zum Spiel' }).tap()
  await expect(area).toHaveCount(0)

  // The link to the game does not load a second game in the frame.
  await open.tap()
  await inside.getByRole('button', { name: 'Menü' }).tap()
  await inside.getByRole('link', { name: 'Zum Spiel' }).tap()
  await expect(area).toHaveCount(0)
  await expect(page.locator('.phone')).toBeVisible()

  await open.tap()
  await inside.getByRole('button', { name: 'Menü' }).press('Escape')
  await expect(area).toHaveCount(0)
  expect(loads).toBe(0)
  expect(errors).toEqual([])
})
