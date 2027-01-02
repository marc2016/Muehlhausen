import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const shoot = async (page: Page, name: string) => {
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

/**
 * Holds a key until this text is seen. Asked in every frame: looking only once a second,
 * as `expect` does after a while, one may have walked past a shelf already.
 */
async function walk(page: Page, key: string, text: string) {
  await page.keyboard.down(key)
  await page.waitForFunction(
    (wanted) => document.body.innerText.includes(wanted),
    text,
    { timeout: 30_000 },
  )
  await page.keyboard.up(key)
  // The game has to see that the key was let go.
  await page.waitForTimeout(300)
}

test('the supermarket in Unna sells from its shelves and fresh juice at the press', async ({
  page,
}) => {
  const errors = listen(page),
    button = (name: string) => page.getByRole('button', { name })
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: -2300 * 8, y: 1756 * 8 },
      device: null,
    },
  )
  await start(page, '/?datum=2026-07-10T11:00&wetter=sonne')
  await shoot(page, 'aussen')
  await walk(page, 'ArrowUp', 'Im Supermarkt:')
  await shoot(page, 'innen')

  const phone = page.locator('.phone')
  await walk(page, 'ArrowUp', 'Obst und Gemüse')
  await button('Obst und Gemüse').click()
  await phone.getByRole('button', { name: 'Bananen' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('9')
  await shoot(page, 'regal')
  await page.locator('.phone-close').click()

  await walk(page, 'ArrowUp', 'Saftpresse')
  await shoot(page, 'saftpresse')
  await button('Saftpresse').click()
  await phone.getByRole('button', { name: 'Orangensaft' }).click()
  await expect(phone.locator('.shop-coins')).toHaveText('7')
  await page.locator('.phone-close').click()
  // In front of the press the button is for buying; a few steps away it is for the glass.
  await walk(page, 'ArrowDown', 'Trinken')
  await shoot(page, 'saft')
  expect(errors).toEqual([])
})
