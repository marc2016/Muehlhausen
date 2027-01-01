import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

const shoot = async (page: Page, name: string) => {
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
}

/** Starts at a place, in metres. */
async function at(page: Page, x: number, y: number) {
  await page.addInitScript(
    (saved) => localStorage.setItem('muehlhausen.game', JSON.stringify(saved)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      place: { x: x * 8, y: y * 8 },
      device: null,
    },
  )
  return start(page)
}

test('one can walk over the market of Unna', async ({ page }) => {
  const errors = listen(page)
  console.log(
    `start at the market: ${Math.round(await at(page, -2525, 1706))} ms`,
  )
  await shoot(page, 'markt')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(1500)
  await page.keyboard.up('ArrowRight')
  await shoot(page, 'markt2')
  expect(errors).toEqual([])
})

test('the railway runs over the Kantstraße', async ({ page }) => {
  const errors = listen(page)
  await at(page, -2691, 1184)
  await shoot(page, 'kantstrasse')
  expect(errors).toEqual([])
})
