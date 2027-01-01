import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the phone calls a vehicle, and it can be called off', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  await page.locator('.phone-open').tap()
  await page.getByRole('button', { name: 'Rufen' }).tap()
  const calls = page.getByRole('dialog', { name: 'Rufen' }),
    now = calls.locator('.calls-now')
  await expect(
    calls.getByRole('list', { name: 'Dienste' }).locator('li'),
  ).toContainText(['Taxi rufen', 'Gully verstopft', 'Pizza bestellen'])
  await expect(
    calls.getByRole('list', { name: 'Fahrzeuge' }).locator('li'),
  ).toContainText([
    'Kombi',
    'Kleinwagen',
    'Traktor',
    'Abschlepper',
    'Hubschrauber',
    'Bus',
  ])
  await expect(now).toHaveCount(0)

  await calls.getByRole('button', { name: 'Kleinwagen rufen' }).tap()
  await expect(now).toContainText('Dein Kleinwagen ist unterwegs.')
  await calls.getByRole('button', { name: 'Traktor rufen' }).tap()
  await expect(now).toHaveCount(1)
  await expect(now).toContainText('Dein Traktor ist unterwegs.')
  await calls.getByRole('button', { name: 'Traktor abbestellen' }).tap()
  await expect(now).toHaveCount(0)
  expect(errors).toEqual([])
})
