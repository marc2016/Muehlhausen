import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const shoot = async (page: Page, name: string) => {
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

const game = (x: number, y: number) => ({
  revision: 0,
  finds: [],
  errands: { done: [0, 0, 0], active: null },
  place: { x: x * 8, y: y * 8 },
  device: null,
})

test('the farm in Uelzen has work that is paid', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    game(-66, 908),
  )
  await start(page, '/?datum=2026-07-10T14:00&wetter=sonne')
  await expect(page.getByText('Auf dem Hof zu tun:')).toBeVisible()
  await page.getByRole('button', { name: 'Eimer füllen' }).click()
  await expect(page.getByText('Trag den Eimer')).toBeVisible()
  await shoot(page, 'hof')
  expect(errors).toEqual([])
})

test('a poem beside the railway can be read', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    game(-540, 1328.5),
  )
  await start(page, '/?datum=2026-07-10T14:00&wetter=sonne')
  await shoot(page, 'tafel')
  await page.getByRole('button', { name: 'Gedicht lesen' }).click()
  await expect(page.getByRole('heading', { name: 'Pfütze' })).toBeVisible()
  await expect(page.getByText('Tafel 4 von 6')).toBeVisible()
  await shoot(page, 'gedicht')
  await page.locator('.phone-close').click()
  await expect(page.getByText('Tafel 4 von 6')).toHaveCount(0)
  expect(errors).toEqual([])
})
