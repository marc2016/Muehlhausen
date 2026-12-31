import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test.use({
  viewport: { width: 1280, height: 720 },
  isMobile: false,
  hasTouch: false,
})

test('on a computer buttons show their keys, and each key does one thing', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const shown = () =>
    page
      .locator('.hud [data-key], .play [data-key]')
      .evaluateAll((all) =>
        all
          .filter((it) => it.checkVisibility())
          .map((it) => (it as HTMLElement).dataset.key),
      )
  const keys = await shown()
  expect(keys).toEqual(expect.arrayContaining(['P', 'Q', 'N', '1']))
  expect(new Set(keys).size).toBe(keys.length)
  const badge = await page
    .locator('.play-open')
    .evaluate((it) => getComputedStyle(it, '::after').content)
  expect(badge).toBe('"Q"')

  await page.keyboard.press('n')
  const map = page.getByRole('dialog', { name: 'Karte' })
  await expect(map).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(map).toHaveCount(0)

  // The apps have keys too, and no button for them stands on the page.
  const phone = page.locator('.phone')
  await page.keyboard.press('j')
  await expect(page.getByRole('dialog', { name: 'Aufgaben' })).toBeVisible()
  await page.keyboard.press('j')
  await expect(phone).toHaveCount(0)
  await page.keyboard.press('m')
  await expect(page.locator('.phone-open span')).toHaveText('Ohne Musik')
  await expect(phone).toHaveCount(0)
  await page.keyboard.press('p')
  const sound = page.locator('[data-app=sound]')
  await expect(sound).toContainText('Ohne Musik')
  await expect(sound).toHaveAttribute('data-key', 'M')
  await page.keyboard.press('m')
  await expect(sound).toContainText('Ton aus')
  await page.keyboard.press('p')
  await expect(page.locator('.hud-place button, .hud-sound')).toHaveCount(0)

  await page.keyboard.press('1')
  await expect(page.getByRole('dialog', { name: 'Aufgaben' })).toBeVisible()
  await page.keyboard.press('Escape')

  // Beside a car, E gets in, and then E means to get out.
  const action = page.locator('.hud-action[data-key=E]')
  await expect(action).toHaveText('Einsteigen')
  await page.keyboard.press('e')
  await expect(action).toHaveText('Aussteigen')
  await expect(page.locator('.hud-action[data-key=H]')).toHaveText('Hupen')

  // Keys with Ctrl belong to the browser.
  await page.keyboard.press('Control+e')
  await expect(action).toHaveText('Aussteigen')
  expect(errors).toEqual([])
})

test.describe('on a touch screen', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })

  test('buttons show no keys', async ({ page }) => {
    await start(page)
    expect(
      await page
        .locator('[data-key]')
        .evaluateAll((all) =>
          all.map((it) => getComputedStyle(it, '::after').content),
        ),
    ).not.toContainEqual(expect.stringMatching(/^"/))
  })
})
