import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('one can go into the farm shop, buy ice cream and sell carrots', async ({
  page,
}) => {
  const errors = listen(page),
    shoot = async (name: string) => {
      if (process.env.SHOT)
        await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
    },
    button = (name: string | RegExp) => page.getByRole('button', { name }),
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
      pantry: { carrots: 2 },
      place: { x: 6908, y: 5116 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2026-07-10T14:00'}&wetter=sonne`,
  )
  await page.waitForTimeout(1500)
  await shoot('aussen')
  await hold('ArrowUp', 1.2)
  await page.waitForTimeout(1200)
  await shoot('innen')
  // Straight on is the counter. The shop listens to the keys anew, so whoever comes in
  // late on a slow machine has to press again.
  await expect(async () => {
    await hold('ArrowUp', 1.5)
    await expect(button('Verkaufen')).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 40_000 })
  await button('Verkaufen').click()
  await button(/Alles verkaufen/).click()
  await expect(page.getByText('Verkauft! 2 Taler')).toBeVisible()
  await shoot('verkaufen')
  await page.keyboard.press('Escape')
  await hold('ArrowLeft', 0.9)
  await page.keyboard.down('ArrowUp')
  await expect(button('Milch und Käse')).toBeVisible({ timeout: 20_000 })
  await page.keyboard.up('ArrowUp')
  await button('Milch und Käse').click()
  await button(/Eis vom Hof/).click()
  await expect(page.getByText('Eis vom Hof gekauft.')).toBeVisible()
  await shoot('eis')
  expect(errors).toEqual([])
})
