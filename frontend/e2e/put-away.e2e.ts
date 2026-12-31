import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('L1 puts away what is in hand', async ({ page }) => {
  const errors = listen(page)
  await start(page)
  const button = page.locator('.pad-l1')
  const torch = page
    .locator('.play-devices button')
    .filter({ hasText: 'Taschenlampe' })
  await expect(button).toHaveText(/Wegstecken/)
  await button.tap()
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await page.locator('.play-open').tap()
  await expect(torch).toHaveAttribute('aria-pressed', 'false')
  // Whatever is taken in hand can be put away again.
  await torch.tap()
  await expect(button).toHaveText(/Wegstecken/)
  expect(errors).toEqual([])
})

test.describe('at a computer', () => {
  test.use({
    viewport: { width: 1280, height: 720 },
    isMobile: false,
    hasTouch: false,
  })

  test('G puts away what is in hand', async ({ page }) => {
    await start(page)
    const button = page.locator('.hud-action[data-key=G]')
    await expect(button).toHaveText('Wegstecken')
    await page.keyboard.press('g')
    await expect(button).toHaveCount(0)
  })
})
