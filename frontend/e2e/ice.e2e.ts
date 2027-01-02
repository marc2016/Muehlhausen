import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const LAKE = { x: 1650, y: 1620 }

/** Where the figure is, in whole metres from the left. */
const across = async (page: Page) =>
  Number(
    /x (-?\d+)/.exec((await page.locator('.coordinates').textContent())!)![1],
  )

test('somebody who stops on the frozen lake glides on a little', async ({
  page,
}) => {
  const errors = listen(page)
  // As in the preview without its database, where everybody sees the coordinates.
  await page.addInitScript(
    (place) => {
      Object.assign(window, { claude: { use: async () => null } })
      const game = {
        revision: 0,
        finds: [],
        errands: { done: [0, 0, 0], active: null },
        place,
        device: null,
      }
      localStorage.setItem('muehlhausen.game', JSON.stringify(game))
    },
    { x: LAKE.x * 8, y: LAKE.y * 8 },
  )
  await start(page, '/?datum=2027-01-10T14:00&wetter=sonne&schnee=keiner', 5)
  await page.touchscreen.tap(200, 500)
  await page.locator('.coordinates').tap()
  const before = await across(page)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => across(page)).toBeGreaterThan(before + 8)
  await page.keyboard.up('ArrowRight')
  const stop = await across(page)
  await expect.poll(() => across(page)).toBeGreaterThan(stop + 1)
  expect(errors).toEqual([])
})
