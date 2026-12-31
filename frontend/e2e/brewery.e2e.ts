import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('two players meet in the brewery, and one puts a beer down', async ({
  page,
}) => {
  const errors = listen(page),
    heard: Record<string, unknown>[] = [],
    door = { x: 5772, y: 5066 }
  let tell: (message: object) => void = () => {}
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game.1', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      place: door,
      device: 'lager',
      pantry: { lager: 2, barley: 2, hops: 2, water: 2 },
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
    tell = (message) => socket.send(JSON.stringify(message))
    socket.onMessage((data) => {
      heard.push(JSON.parse(String(data)) as Record<string, unknown>)
    })
    tell({ type: 'welcome', id: 1 })
    tell({ type: 'marks', marks: [], gone: [] })
    tell({
      type: 'looks',
      looks: [
        { id: 1, name: 'Anna' },
        { id: 2, name: 'Ben' },
      ],
    })
    // Ben brews at the kettle.
    tell({
      type: 'players',
      players: [
        { id: 1, ...door, side: 0 },
        { id: 2, ...door, side: 3, pose: 5, inside: { x: 30, y: 34 } },
      ],
    })
  })
  await start(page)
  const tag = page.locator('.names span', { hasText: 'Ben' }),
    walk = async (key: string, until: () => boolean) => {
      await page.keyboard.down(key)
      await expect.poll(until, { intervals: [20] }).toBe(true)
      await page.keyboard.up(key)
    },
    inside = () =>
      heard.findLast(({ type }) => type === 'move')?.inside as
        { x: number; y: number } | undefined
  // Nobody sees on the map who is in the brewery.
  await expect(tag).toHaveCount(0)
  await walk('ArrowUp', () => !!inside())
  await expect(tag).toBeVisible()

  // To the counter, where the beer goes to everybody. It reaches 16 units far, and
  // both ways count together.
  await walk('ArrowUp', () => inside()!.y < 100)
  await walk('ArrowRight', () => inside()!.x > 116)
  await page.keyboard.press('e')
  await expect
    .poll(() => heard.find(({ type }) => type === 'mark'))
    .toMatchObject({ kind: 'beer', sort: 0 })
  await expect(page.getByText('Bier hingestellt')).toBeVisible()
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  expect(errors).toEqual([])
})
