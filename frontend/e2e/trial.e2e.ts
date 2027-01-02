import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('an admin measures the game and can stop it', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(() =>
    Object.assign(window, { claude: { use: async () => null } }),
  )
  await start(page)
  const before = page.url()
  await page.keyboard.press('o')
  await page.getByRole('button', { name: 'Messen' }).click()

  // The page starts again and nobody has to tap.
  const board = page.getByRole('dialog', { name: 'Messung' })
  await expect(board).toContainText('Messung 1 von 2', { timeout: 60_000 })
  expect(page.url()).toContain('wetter=gewitter')
  await board.getByRole('button', { name: 'Abbrechen' }).click()
  await page.waitForURL(before)
  await expect(page.locator('canvas')).toBeVisible()
  await expect(board).toHaveCount(0)
  expect(errors).toEqual([])
})
