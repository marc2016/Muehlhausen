import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/** In front of a house with a cellar, two storeys and an attic. */
const DOOR = { x: 6588, y: 6886 }

/** Goes to the wall at the side, away from the stairs on which one came. */
async function aside(page: Page, key: string) {
  await page.keyboard.down(key)
  await page.waitForTimeout(2200)
  await page.keyboard.up(key)
}

/** Holds the keys until the help names the storey. */
async function climb(page: Page, keys: string[], name: string) {
  for (const key of keys) await page.keyboard.down(key)
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  for (const key of keys) await page.keyboard.up(key)
  // The game has to see that the keys were let go.
  await page.waitForTimeout(300)
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

test('the stairs lead into the cellar and up to the attic', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      place: DOOR,
    },
  )
  // At night nobody is about who could push the player away from the door.
  await start(page, `/?datum=${process.env.WHEN ?? '2027-01-13T03:30'}`)
  const inside = page.getByText('Über die Treppen', { exact: false })
  await page.keyboard.down('ArrowUp')
  await expect(inside).toBeVisible()
  await page.keyboard.up('ArrowUp')
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-unten.png` })

  // Along the wall to the left, until the stairs are there
  await climb(page, ['ArrowUp', 'ArrowLeft'], 'Keller')
  await climb(page, ['ArrowUp'], 'Erdgeschoss')
  await aside(page, 'ArrowRight')
  await climb(page, ['ArrowUp', 'ArrowRight'], '1. Stock')
  await aside(page, 'ArrowLeft')
  await climb(page, ['ArrowUp', 'ArrowLeft'], 'Dachboden')
  // Whoever keeps going does not fall back down the stairs.
  await page.keyboard.down('ArrowUp')
  await expect(page.getByText('1. Stock', { exact: true })).toBeVisible()
  await page.waitForTimeout(600)
  await expect(page.getByText('1. Stock', { exact: true })).toBeVisible()
  await page.keyboard.up('ArrowUp')
  expect(errors).toEqual([])
})
