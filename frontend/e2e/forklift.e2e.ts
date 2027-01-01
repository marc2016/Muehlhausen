import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Beside the pallet jack in the yard of the logistics centre, with pallets in front of it */
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: { x: 2904, y: 14432 },
}

test('a pallet is lifted, moved and set down', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  const button = (name: string) => page.getByRole('button', { name }),
    marks = () =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('muehlhausen.marks') ?? '[]') as {
            kind: string
            x: number
            y: number
          }[],
      ),
    kinds = async () => (await marks()).map(({ kind }) => kind),
    /** A little way. How far it is depends on the machine, so this is repeated. */
    push = async (key: string) => {
      await page.keyboard.down(key)
      await page.waitForTimeout(400)
      await page.keyboard.up(key)
    }
  await start(page)
  await button('Schieben').click()
  await expect(async () => {
    await push('ArrowUp')
    await expect(button('Anheben')).toBeVisible({ timeout: 2000 })
  }).toPass()
  await button('Anheben').click()
  await expect.poll(kinds).toEqual(['lifted'])
  // Close to the other pallets there is no room for it yet.
  await expect(async () => {
    if ((await kinds()).length < 2) {
      await push('ArrowDown')
      await button('Abstellen').click({ timeout: 2000 })
    }
    expect(await kinds()).toEqual(['lifted', 'cargo'])
  }).toPass()
  const [from, to] = await marks()
  expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(8)
  await button('Loslassen').click()
  await expect(button('Schieben')).toBeVisible()
  expect(errors).toEqual([])
})
