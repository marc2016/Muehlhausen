import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('one can walk over the tunnel in front of the town hall', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      place: { x: -2452 * 8, y: 1306 * 8 },
      device: null,
    },
  )
  await start(page)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(2500)
  await page.keyboard.up('ArrowUp')
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-square.png` })
  expect(errors).toEqual([])
})
