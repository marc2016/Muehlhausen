import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('on a bench a book is read, which others see, and put away again', async ({
  page,
}) => {
  const errors = listen(page)
  let pose: number | undefined
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // In front of a bench.
      place: { x: 8862, y: 8932 },
    },
  )
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname,
      account = { id: 1, name: 'Anna', role: 'player', hasAddress: true }
    if (path === '/api/account')
      return route.fulfill({
        json: { registration: true, mail: false, account },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    return route.fulfill({ status: 404, json: {} })
  })
  await page.routeWebSocket('**/api/play', (socket) => {
    const tell = (message: object) => socket.send(JSON.stringify(message))
    socket.onMessage((text) => {
      const message = JSON.parse(`${text}`)
      if (message.type === 'move') ({ pose } = message)
    })
    tell({ type: 'welcome', id: 1 })
    tell({
      type: 'players',
      players: [
        { id: 1, x: 1, y: 1, side: 0 },
        // Somebody has nodded off over a book beside the player.
        { id: 2, x: 8876, y: 8923, side: 0, pose: 22 },
      ],
    })
  })
  await start(page)
  await page.getByRole('button', { name: 'Hinsetzen' }).tap()
  await page.getByRole('button', { name: 'Lesen' }).tap()
  await expect.poll(() => pose).toBe(20)
  await page.getByRole('button', { name: 'Weglegen' }).tap()
  await expect.poll(() => pose ?? 0).toBe(0)
  await page.getByRole('button', { name: 'Lesen' }).tap()
  await page.getByRole('button', { name: 'Aufstehen' }).tap()
  await expect(page.getByRole('button', { name: 'Hinsetzen' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Weglegen' })).toHaveCount(0)
  await expect.poll(() => pose ?? 0).toBe(0)
  expect(errors).toEqual([])
})
