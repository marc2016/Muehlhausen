import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('on the playground of Uelzen one swings and gets off again', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // In front of the swings.
      place: { x: -447 * 8, y: 1119 * 8 },
    },
  )
  await start(page)
  await page.getByRole('button', { name: 'Schaukeln' }).tap()
  const off = page.getByRole('button', { name: 'Absteigen' })
  await expect(off).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lesen' })).toHaveCount(0)
  await off.tap()
  await expect(page.getByRole('button', { name: 'Schaukeln' })).toBeVisible()
  expect(errors).toEqual([])
})
