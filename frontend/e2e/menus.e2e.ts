import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the figure, the tents and the account are on the phone', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(() =>
    localStorage.setItem(
      'muehlhausen.game',
      JSON.stringify({
        revision: 0,
        finds: [],
        errands: { done: [0, 0, 0], active: null },
        shop: { gear: ['tent'], spent: 0 },
      }),
    ),
  )
  await start(page)
  const phone = page.locator('.phone'),
    app = async (id: string) => {
      await page.locator('.phone-open').tap()
      await page.locator(`[data-app=${id}]`).tap()
    }
  await app('figure')
  await expect(phone).toHaveAttribute('aria-label', 'Figur')
  await phone.getByRole('button', { name: 'Rauschebart' }).tap()
  await phone.getByRole('button', { name: 'Grau', exact: true }).first().tap()
  await phone.getByRole('button', { name: 'Fertig' }).tap()
  await expect(phone).toHaveCount(0)

  await app('camp')
  await expect(phone).toHaveAttribute('aria-label', 'Zelten')
  await phone.getByRole('button', { name: 'Alle Apps' }).first().tap()
  await expect(phone).toHaveAttribute('aria-label', 'Handy')
  await phone.locator('[data-app=account]').tap()
  await expect(phone).toContainText('Du spielst ohne Konto.')
  expect(errors).toEqual([])
})
