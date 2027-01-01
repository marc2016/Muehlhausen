import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const plate = (page: Page) => page.locator('.coordinates'),
  metres = async (page: Page) =>
    [.../x (-?\d+) +y (-?\d+)/.exec((await plate(page).textContent())!)!]
      .slice(1)
      .map(Number)

test('the preview shows the coordinates of the figure and of a tapped spot', async ({
  page,
}) => {
  const errors = listen(page)
  // As in the preview without its database, where everybody is an admin.
  await page.addInitScript(() =>
    Object.assign(window, { claude: { use: async () => null } }),
  )
  await start(page)
  // The first tap puts the help away, which has the place of the coordinates.
  await page.touchscreen.tap(200, 500)
  await expect(plate(page)).toBeVisible()
  await plate(page).tap()
  await expect(plate(page)).toContainText('Figur: ')
  const before = await metres(page)

  const { width, height } = page.viewportSize()!
  await page.touchscreen.tap(width * 0.7, height * 0.35)
  await expect(plate(page)).toContainText('Angetippt: ')
  await expect(page.locator('.coordinates-ring')).toBeVisible()
  const there = await metres(page)
  expect(there[0]).toBeGreaterThan(before[0])
  expect(there[1]).toBeLessThan(before[1])

  await plate(page).tap()
  await expect(plate(page)).toContainText('Figur: ')
  await expect(page.locator('.coordinates-ring')).toBeHidden()
  expect(errors).toEqual([])
})

test('other players see no coordinates', async ({ page }) => {
  await start(page)
  await expect(plate(page)).toHaveCount(0)
})
