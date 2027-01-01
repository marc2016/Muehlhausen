import { expect, test } from '@playwright/test'

import { listen, start } from './game'

const WINTER = '/?datum=2027-01-15T14:00&wetter=sonne&schnee=liegt'

test('a snowball is formed with the torch still in hand, and thrown', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      // On the small football pitch.
      place: { x: 2638, y: 4775 },
    },
  )
  await start(page, WINTER)
  const button = page.locator('.pad-l2')
  await expect(button).toHaveText(/Schnee/)
  await button.tap()
  await expect(button).toHaveText(/Werfen/)
  await page.waitForTimeout(600)
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-1.png` })
  await button.tap()
  await expect(button).toHaveText(/Formen/)
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-2.png` })
  expect(errors).toEqual([])
})

test('in summer there is nothing to form', async ({ page }) => {
  await start(page)
  await expect(page.locator('.pad-l2')).not.toHaveText(/Schnee/)
})
