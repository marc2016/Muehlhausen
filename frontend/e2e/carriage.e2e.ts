import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Next to the carriage beside the track that passes the pasture of the horses, in units */
const PLACE = { x: 6254, y: 5512 }

test('the player drives a carriage with horses, or a coachman does', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (place) =>
      localStorage.setItem(
        'muehlhausen.game',
        JSON.stringify({
          revision: 0,
          finds: [],
          errands: { done: [1, 0, 0], active: null },
          place,
        }),
      ),
    PLACE,
  )
  await start(page)
  const drive = page.getByRole('button', { name: /(^| )Fahren$/ }),
    off = page.getByRole('button', { name: 'Absteigen' }),
    choice = page.getByRole('dialog', { name: 'Kutsche' })
  await page.getByRole('button', { name: 'Mitfahren' }).click()
  await choice.getByRole('button', { name: 'Einfach herumfahren' }).click()
  await expect(page.getByRole('button', { name: 'Wohin?' })).toBeVisible()
  await off.click()
  await drive.click()
  await page.getByRole('button', { name: 'Wiehern' }).click()
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(3000)
  await page.keyboard.up('ArrowDown')
  await off.click()
  await expect(drive).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate((from) => {
        const { place } = JSON.parse(localStorage.getItem('muehlhausen.game')!)
        return Math.hypot(place.x - from.x, place.y - from.y)
      }, PLACE),
    )
    .toBeGreaterThan(40)
  expect(errors).toEqual([])
})
