import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('a tractor stands in the open barn, and one can drive it out', async ({
  page,
}) => {
  const errors = listen(page),
    shoot = async (name: string) => {
      if (process.env.SHOT)
        await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
    },
    button = (name: string) => page.getByRole('button', { name })
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // In front of the second bay
      place: { x: 8136, y: 2225 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2026-07-10T14:00'}&wetter=sonne`,
  )
  await page.waitForTimeout(2500)
  await shoot('davor')
  await page.keyboard.down('ArrowUp')
  await expect(button('Einsteigen')).toBeVisible({ timeout: 20_000 })
  await page.keyboard.up('ArrowUp')
  await button('Einsteigen').click()
  await expect(button('Aussteigen')).toBeVisible()
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(900)
  await page.keyboard.up('ArrowDown')
  await page.waitForTimeout(2000)
  await shoot('draussen')
  expect(errors).toEqual([])
})
