import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('one walks into the large cowshed in the west and out in the east', async ({
  page,
}) => {
  const errors = listen(page),
    shoot = async (name: string) => {
      if (process.env.SHOT)
        await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
    },
    button = (name: string) => page.getByRole('button', { name }),
    help = page.getByText('Im großen Kuhstall')
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // In the yard in the west, beside the open bay
      place: { x: 8080, y: 1834 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2026-07-10T14:00'}&wetter=sonne`,
  )
  await page.waitForTimeout(1500)
  await shoot('westen')
  await page.keyboard.down('ArrowRight')
  await expect(help).toBeVisible({ timeout: 20_000 })
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(1000)
  await shoot('innen-westen')
  // At the wall in the back is a cow in every other place.
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(600)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('ArrowRight')
  await expect(button('Füttern')).toBeVisible({ timeout: 20_000 })
  await page.keyboard.up('ArrowRight')
  await button('Füttern').click()
  await expect(button('Melken')).toBeVisible({ timeout: 20_000 })
  await shoot('innen-kuh')
  // Out on the other side, where the place is another one. The gate takes a long walk.
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(3000)
  await shoot('innen-mitte')
  await expect
    .poll(
      () =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem('muehlhausen.game')!).place.x,
        ),
      { timeout: 60_000 },
    )
    .toBeGreaterThan(8500)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(800)
  await shoot('osten')
  expect(errors).toEqual([])
})
