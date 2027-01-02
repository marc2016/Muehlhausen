import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const shoot = async (page: Page, name: string) => {
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

/** Starts at a place at the market of Unna, in metres, with ten Taler for each errand. */
async function at(page: Page, x: number, y: number, when?: string) {
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: x * 8, y: y * 8 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${when ?? process.env.WHEN ?? '2026-07-10T13:00'}&wetter=sonne`,
  )
}

/** Walks up until a button is there. */
const until = async (page: Page, name: string) => {
  const button = page.getByRole('button', { name })
  await expect(async () => {
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(700)
    await page.keyboard.up('ArrowUp')
    await expect(button).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 40_000 })
  return button
}

test('one can buy a book in Unna and read it', async ({ page }) => {
  const errors = listen(page)
  await at(page, -2524.5, 1665)
  await shoot(page, 'aussen')
  await (await until(page, 'Bücher')).click()
  await page.getByRole('button', { name: /Der Esel vom Brunnen/ }).click()
  await expect(page.getByText('Der Esel vom Brunnen gekauft.')).toBeVisible()
  await shoot(page, 'buecher')
  await page.keyboard.press('Escape')
  await page.keyboard.press('q')
  await page.getByRole('button', { name: 'Der Esel vom Brunnen lesen' }).click()
  await expect(page.getByText('Seite 1 von 4')).toBeVisible()
  await shoot(page, 'lesen')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Seite 2 von 4')).toBeVisible()
  expect(errors).toEqual([])
})

test('the stalls of the market sell flowers', async ({ page }) => {
  const errors = listen(page)
  await at(page, -2521, 1718)
  await shoot(page, 'stand')
  await (await until(page, 'Blumen kaufen')).click()
  await page.getByRole('button', { name: /Bund Lavendel/ }).click()
  await expect(page.getByText('Bund Lavendel gekauft.')).toBeVisible()
  await expect(page.locator('.shop-coins')).toHaveText('7')
  await shoot(page, 'blumen')
  expect(errors).toEqual([])
})

test('on other days there is no market', async ({ page }) => {
  const errors = listen(page)
  // A Saturday; where a stall stands on market days one can walk now.
  await at(page, -2521, 1715, '2026-07-11T10:00')
  await shoot(page, 'kein-markt')
  await expect(page.getByRole('button', { name: 'Blumen kaufen' })).toHaveCount(
    0,
  )
  expect(errors).toEqual([])
})

test('the large restaurant serves a burger', async ({ page }) => {
  const errors = listen(page)
  await at(page, -2509, 1670)
  await shoot(page, 'restaurant')
  await (await until(page, 'Speisekarte')).click()
  await shoot(page, 'karte')
  await expect(page.getByRole('button', { name: /Frühstück/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Burger/ }).click()
  await expect(page.locator('.shop-coins')).toHaveText('6')
  await shoot(page, 'burger')
  expect(errors).toEqual([])
})

test('one can walk into the sports hall of Unna', async ({ page }) => {
  const errors = listen(page)
  await at(page, -2135.5, 1821)
  await shoot(page, 'sporthalle')
  await expect(async () => {
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(500)
    await page.keyboard.up('ArrowUp')
    await expect(page.getByText('In der Sporthalle:')).toBeVisible({
      timeout: 1000,
    })
  }).toPass({ timeout: 40_000 })
  await page.waitForTimeout(500)
  await shoot(page, 'halle-innen')
  expect(errors).toEqual([])
})
