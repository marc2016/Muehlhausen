import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/** Starts on the market place of Unna, in metres. */
async function at(page: Page, x: number, y: number) {
  await page.addInitScript(
    (place) =>
      localStorage.setItem(
        'muehlhausen.game',
        JSON.stringify({
          revision: 0,
          finds: [],
          errands: { done: [1, 0, 0], active: null },
          place,
          device: null,
        }),
      ),
    { x: x * 8, y: y * 8 },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2026-07-11T17:00'}&wetter=${process.env.SKY ?? 'sonne'}`,
  )
}

for (const [side, x, y] of [
  ['south', -2525, 1701.2],
  ['west', -2531.6, 1698],
] as const)
  test(`one can sit down at the fountain of Unna in the ${side}`, async ({
    page,
  }) => {
    const errors = listen(page)
    await at(page, x, y)
    await page.getByRole('button', { name: 'Hinsetzen' }).click()
    const up = page.getByRole('button', { name: 'Aufstehen' })
    await expect(up).toBeVisible()
    if (process.env.SHOT)
      await page.screenshot({ path: `${process.env.SHOT}-${side}.png` })
    await up.click()
    await expect(page.getByRole('button', { name: 'Hinsetzen' })).toBeVisible()
    expect(errors).toEqual([])
  })
