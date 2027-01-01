import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the gate of the fire station opens, and one can drive the fire engine out', async ({
  page,
}) => {
  const errors = listen(page),
    shoot = async (name: string) => {
      if (process.env.SHOT)
        await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
    },
    button = (name: string) => page.getByRole('button', { name }),
    hold = async (key: string, seconds: number) => {
      await page.keyboard.down(key)
      await page.waitForTimeout(seconds * 1000)
      await page.keyboard.up(key)
    }
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: 1189, y: 5240 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2026-07-10T14:00'}&wetter=sonne`,
  )
  await page.waitForTimeout(1500)
  await shoot('zu')
  // Behind the closed gate the fire engine is out of reach until it is open.
  await page.keyboard.down('ArrowUp')
  await expect(button('Einsteigen')).toBeVisible({ timeout: 20_000 })
  await page.keyboard.up('ArrowUp')
  await page.waitForTimeout(2000)
  await shoot('offen')
  await button('Einsteigen').click()
  await expect(button('Aussteigen')).toBeVisible()
  await hold('ArrowDown', 0.5)
  await shoot('ausfahrt')
  await hold('ArrowDown', 0.7)
  await page.waitForTimeout(2500)
  await shoot('hof')
  expect(errors).toEqual([])
})
