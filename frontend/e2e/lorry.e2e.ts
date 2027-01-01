import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Beside the lorries in the industrial estate, in units */
const PLACES = {
  unit: { x: 2740, y: 14200 },
  dumper: { x: 3928, y: 12576 },
}
const game = (place: { x: number; y: number }) => ({
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place,
})

test('a semi-trailer is left and taken again', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    game(PLACES.unit),
  )
  await start(page)
  await page.getByRole('button', { name: 'Einsteigen' }).click()
  await page.getByRole('button', { name: 'Abhängen' }).click()
  await page.getByRole('button', { name: 'Anhängen' }).click()
  await expect(page.getByRole('button', { name: 'Abhängen' })).toBeVisible()
  await page.getByRole('button', { name: 'Aussteigen' }).click()
  await expect(page.getByRole('button', { name: 'Einsteigen' })).toBeVisible()
  expect(errors).toEqual([])
})

test('a tipper raises its body and lowers it again', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    game(PLACES.dumper),
  )
  await start(page)
  await page.getByRole('button', { name: 'Einsteigen' }).click()
  await page.getByRole('button', { name: 'Kippen' }).click()
  await page.getByRole('button', { name: 'Absenken' }).click()
  await expect(page.getByRole('button', { name: 'Kippen' })).toBeVisible()
  expect(errors).toEqual([])
})
