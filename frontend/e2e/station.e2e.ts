import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the kiosk in the tunnel of Unna sells coffee', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: -2310.5 * 8, y: 1218.6 * 8 },
      device: null,
    },
  )
  await start(page)
  await page.getByRole('button', { name: 'Kaufen' }).click()
  await expect(page.getByText('Kiosk im Bahnhof')).toBeVisible()
  await page.getByRole('button', { name: /Kaffee/ }).click()
  await expect(page.getByText(/Kaffee gekauft/)).toBeVisible()
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/kiosk.png` })
  expect(errors).toEqual([])
})
