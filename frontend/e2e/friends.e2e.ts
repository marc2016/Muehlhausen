import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('friends are added, found and taken off again', async ({ page }) => {
  const errors = listen(page),
    kept: { account: number; name: string }[] = [{ account: 3, name: 'Jonas' }]
  let tell: (message: object) => void = () => {}
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname,
      method = route.request().method(),
      account = { id: 1, name: 'Anna', role: 'player', hasAddress: true }
    if (path === '/api/account')
      return route.fulfill({
        json: { registration: true, mail: false, account },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    if (path === '/api/friends') return route.fulfill({ json: kept })
    if (path === '/api/friends/2') {
      if (method === 'PUT') kept.push({ account: 2, name: 'Ben' })
      else kept.pop()
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  const self = { id: 1, x: 1, y: 1, side: 0 }
  await page.routeWebSocket('**/api/play', (socket) => {
    tell = (message) => socket.send(JSON.stringify(message))
    tell({ type: 'welcome', id: 1 })
    tell({
      type: 'looks',
      looks: [
        { id: 1, account: 1, name: 'Anna' },
        { id: 2, account: 2, name: 'Ben' },
      ],
    })
    tell({
      type: 'players',
      players: [self, { id: 2, x: 9000, y: 9000, side: 0 }],
    })
  })
  await start(page)
  await page.locator('.phone-open').tap()
  await page.locator('[data-app=friends]').tap()
  const list = page.getByRole('dialog', { name: 'Kontakte' }),
    rows = list.locator('li')
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('nicht im Dorf')
  await list.getByRole('button', { name: 'Ben zu deinen Kontakten' }).tap()
  await expect(rows.first()).toContainText(/Ben\d+ m/)

  // Next to the friend at once: the list is closed and the distance is gone.
  await list.getByRole('button', { name: 'Zu Ben teleportieren' }).tap()
  await expect(list).toBeHidden()
  await page.locator('.phone-open').tap()
  await page.locator('[data-app=friends]').tap()
  await expect(rows.first()).toContainText(/Ben0 m/)
  tell({
    type: 'players',
    players: [self, { id: 2, x: 6000, y: 6000, side: 0 }],
  })
  await expect(rows.first()).not.toContainText(/Ben0 m/)

  // The way leads to the friend, and ends when they leave.
  await list.getByRole('button', { name: 'Zu Ben hinführen' }).tap()
  await expect(list).toBeHidden()
  await expect(page.locator('.play-way')).toContainText('Ben')
  tell({ type: 'players', players: [self] })
  // The signpost may show the way to an errand then.
  await expect(page.locator('.play-way')).not.toContainText('Ben', {
    timeout: 15_000,
  })

  await page.locator('.phone-open').tap()
  await page.locator('[data-app=friends]').tap()
  await list.getByRole('button', { name: 'Ben, mehr' }).tap()
  await list.getByRole('button', { name: 'Ben aus den Kontakten nehmen' }).tap()
  await expect(rows).toHaveCount(1)
  expect(errors).toEqual([])
})
