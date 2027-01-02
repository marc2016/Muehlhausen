import { expect, test } from '@playwright/test'

import { listen, start } from './game'

for (const { seat, place, sit, up } of [
  {
    seat: 'a bench',
    place: { x: 8862, y: 8932 },
    sit: 'Hinsetzen',
    up: 'Aufstehen',
  },
  {
    seat: 'a swing',
    place: { x: -447 * 8, y: 1119 * 8 },
    sit: 'Schaukeln',
    up: 'Absteigen',
  },
])
  test(`a game that was left on ${seat} starts there again`, async ({
    page,
  }) => {
    const errors = listen(page)
    await page.addInitScript(
      (game) => {
        // Only at first: after that the page keeps its own game.
        if (!localStorage.getItem('muehlhausen.game'))
          localStorage.setItem('muehlhausen.game', JSON.stringify(game))
      },
      {
        revision: 0,
        finds: [],
        errands: { done: [1, 0, 0], active: null },
        place,
      },
    )
    await start(page)
    await page.getByRole('button', { name: sit }).tap()
    await expect(page.getByRole('button', { name: up })).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem('muehlhausen.game')!).place,
        ),
      )
      .not.toEqual(place)
    await start(page)
    await expect(page.getByRole('button', { name: up })).toBeVisible()
    expect(errors).toEqual([])
  })
