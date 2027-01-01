import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Behind the wheelbarrow in a garden close to the start, with firewood in it */
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: { x: 6752, y: 6320 },
  freight: { barrow: { wood: 3 } },
}

test('a wheelbarrow is pushed, tipped out and loaded again', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  const wood = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('muehlhausen.game')!).freight?.barrow
          ?.wood ?? 0,
    )
  await start(page)
  await page.getByRole('button', { name: 'Schieben' }).click()
  await page.getByRole('button', { name: 'Auskippen' }).click()
  await expect.poll(wood).toBe(0)
  await page.getByRole('button', { name: 'Aufladen' }).click()
  await expect.poll(wood).toBe(3)
  await page.getByRole('button', { name: 'Loslassen' }).click()
  await expect(page.getByRole('button', { name: 'Schieben' })).toBeVisible()
  expect(errors).toEqual([])
})
