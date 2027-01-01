import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/** The game begins at a bus stop, so many metres beside its sign. */
const beginAt = (page: Page, x: number, y: number) =>
  page.route('**/map/world.json', async (route) => {
    const response = await route.fetch(),
      world = await response.json()
    const sign = world.things
      .filter(([kind]: [string]) => kind === 'bus_stop')
      .sort(
        (a: number[], b: number[]) =>
          Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y),
      )[0]
    world.start = { x: sign[1] + 0.8, y: sign[2] + 0.8 }
    await route.fulfill({ response, json: world })
  })

test('the plan at a bus stop tells when the next bus comes', async ({
  page,
}) => {
  const errors = listen(page)
  await beginAt(page, 374, 888)
  await start(page)
  const button = page.getByRole('button', { name: 'Fahrplan' })
  await button.tap({ timeout: 15_000 })
  const plan = page.getByRole('dialog', { name: 'Fahrplan Denkmal' })
  await expect(plan.locator('.stop-next strong')).toHaveText(
    /^(kommt gleich|kommt in etwa \d+ Minuten?|hält jetzt)$/,
  )
  await expect(plan.locator('.stop-next h3')).toContainText(/(zum|nach) /)
  await expect(plan.locator('ol').first()).toContainText('Du bist hier')
  const wide = await plan
    .locator('.stop-plan')
    .evaluate((it) => it.scrollWidth - it.clientWidth)
  expect(wide).toBe(0)
  await expect(plan.getByRole('button', { name: 'Schließen' })).toBeInViewport({
    ratio: 1,
  })
  await plan.getByRole('button', { name: 'Schließen' }).tap()
  await expect(plan).toHaveCount(0)

  await button.tap()
  // The arrows move the plan, every other key closes it.
  await page.keyboard.press('ArrowDown')
  await expect(plan).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(plan).toHaveCount(0)
  expect(errors).toEqual([])
})
