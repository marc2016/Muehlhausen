import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the phone shows where trains and buses stop, and leads there', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const open = async () => {
    await page.locator('.phone-open').tap()
    await page.locator('.phone').getByRole('button', { name: 'Fahrplan' }).tap()
  }
  await open()
  const app = page.getByRole('dialog', { name: 'Fahrplan' })
  // Mühlhausen, Mühlhausen Nord, Uelzen and Unna
  await expect(app.locator('.timetable-stop')).toHaveCount(4)
  await expect(app.locator('.timetable-time').first()).toHaveText(
    /^(\d:\d\d|hält jetzt)$/,
  )
  await app.getByRole('button', { name: 'Linie 1' }).tap()
  const ways = app.getByRole('group', { name: 'Richtung' }).getByRole('button')
  await expect(ways).toHaveCount(2)
  await ways.last().tap()
  await expect(ways.last()).toHaveAttribute('aria-pressed', 'true')
  const stops = app.locator('ol li')
  expect(await stops.count()).toBeGreaterThan(5)
  await expect(stops.first().locator('.timetable-time')).toHaveText(
    /^(\d+ min|gleich|hält jetzt)$/,
  )
  await expect(app.locator('.timetable-nearest')).toHaveCount(1)
  const wide = await app
    .locator('.timetable')
    .evaluate((it) => it.scrollWidth - it.clientWidth)
  expect(wide).toBe(0)

  await app.getByRole('button', { name: 'Züge' }).tap()
  await app.getByRole('button', { name: 'Zu Bahnhof Uelzen führen' }).tap()
  await expect(app).toHaveCount(0)
  await expect(page.getByText('Bahnhof Uelzen').first()).toBeVisible()
  expect(errors).toEqual([])
})
