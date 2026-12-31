import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('on a touch screen there is no choice for the keyboard', async ({
  page,
}) => {
  await start(page)
  await page.locator('.phone-open').tap()
  await page.getByRole('button', { name: 'Optionen' }).tap()
  await expect(page.getByRole('switch', { name: 'Skateboard' })).toBeVisible()
  await expect(
    page.getByRole('switch', { name: 'Panzersteuerung' }),
  ).toHaveCount(0)
})

test.describe('on a computer', () => {
  test.use({
    viewport: { width: 1024, height: 600 },
    isMobile: false,
    hasTouch: false,
  })

  test('the keys can steer from the view of the driver', async ({ page }) => {
    const errors = listen(page)
    await start(page)
    await page.keyboard.press('p')
    await page.getByRole('button', { name: 'Optionen' }).click()
    const choice = page.getByRole('switch', { name: 'Panzersteuerung' })
    await expect(choice).toHaveAttribute('aria-checked', 'false')
    await choice.click()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('p')

    // The next visit remembers it, and the help names the keys.
    await start(page)
    await page.keyboard.press('p')
    await page.getByRole('button', { name: 'Optionen' }).click()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('p')
    // A car stands beside the place where the game starts.
    await page.keyboard.press('e')
    await expect(page.locator('.hud-help')).toContainText('A und D lenken')
    expect(errors).toEqual([])
  })
})
