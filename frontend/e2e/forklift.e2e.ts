import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Beside the pallet jack in the yard of the logistics centre, with pallets in front of it */
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: { x: 2904, y: 14432 },
}

test('a pallet is lifted, moved and set down', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  const kinds = () =>
    page.evaluate(() =>
      (
        JSON.parse(localStorage.getItem('muehlhausen.marks') ?? '[]') as {
          kind: string
        }[]
      ).map(({ kind }) => kind),
    )
  await start(page)
  await page.getByRole('button', { name: 'Schieben' }).click()
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(1500)
  await page.keyboard.up('ArrowUp')
  await page.getByRole('button', { name: 'Anheben' }).click()
  await expect.poll(kinds).toEqual(['lifted'])
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(1200)
  await page.keyboard.up('ArrowDown')
  await page.getByRole('button', { name: 'Abstellen' }).click()
  await expect.poll(kinds).toEqual(['lifted', 'cargo'])
  await page.getByRole('button', { name: 'Loslassen' }).click()
  await expect(page.getByRole('button', { name: 'Schieben' })).toBeVisible()
  expect(errors).toEqual([])
})
