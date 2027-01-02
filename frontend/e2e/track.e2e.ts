import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const list = (page: Page) =>
    page.getByRole('button', { name: /^Fahrzeuge \(/ }),
  /** On a phone the name begins with the button of the pad, as in "A Luke öffnen". */
  button = (page: Page, name: string) =>
    page.getByRole('button', { name: new RegExp(`${name}$`) })

test('a hidden hatch leads to the test ground with every vehicle', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // Beside the hatch at the edge of the woods
      place: { x: 3768, y: 2626 },
      device: null,
    },
  )
  await start(page, '/?datum=2026-07-10T14:00&wetter=sonne')
  await button(page, 'Luke öffnen').click()
  await expect(page.locator('.hud-map')).toBeHidden()

  await list(page).click()
  const rows = page.locator('.track-rows button')
  expect(await rows.count()).toBeGreaterThan(80)
  await rows.filter({ hasText: /^Kombi$/ }).click()
  await button(page, 'Einsteigen').click()
  await expect(button(page, 'Aussteigen')).toBeVisible()

  await list(page).click()
  await button(page, 'Zurück ins Dorf').click()
  await expect(page.locator('.hud-map')).toBeVisible()
  await expect(button(page, 'Luke öffnen')).toBeVisible()
  expect(errors).toEqual([])
})

test('admins go to the test ground from the admin menu', async ({ page }) => {
  const errors = listen(page)
  // As in the preview without its database, where everybody is an admin.
  await page.addInitScript(() =>
    Object.assign(window, { claude: { use: async () => null } }),
  )
  await start(page)
  await page.getByRole('button', { name: /^Handy/ }).click()
  await page.getByRole('button', { name: /^Admin/ }).click()
  await button(page, 'Zum Testgelände').click()
  await expect(list(page)).toBeVisible()
  await expect(page.locator('.hud-map')).toBeHidden()
  await button(page, 'Zurück').click()
  await expect(page.locator('.hud-map')).toBeVisible()
  expect(errors).toEqual([])
})
