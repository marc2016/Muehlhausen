import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the sign and the app on the phone show the same weather', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page, '/?datum=2027-07-15T13:05&wetter=regen')
  const sign = page.locator('.hud-weather')
  await expect(sign).toBeVisible()
  await expect(sign.locator('b')).toHaveText(/^\d+°$/)
  const warmth = (await sign.locator('b').textContent())!
  await page.locator('.phone-open').tap()
  await page.locator('.phone').getByRole('button', { name: 'Wetter' }).tap()
  const app = page.getByRole('dialog', { name: 'Wetter' })
  await expect(app.locator('.forecast-now')).toContainText(`${warmth}Regen`)
  await expect(app.locator('.forecast-hours li')).toHaveCount(8)
  await expect(app.locator('.forecast-days li')).toHaveCount(4)
  expect(errors).toEqual([])
})
