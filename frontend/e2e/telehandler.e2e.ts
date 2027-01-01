import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** On the dairy farm beside the telescopic loader, with wrapped bales in front of it */
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: { x: 903 * 8 - 22, y: 592.5 * 8 },
}

test('the telescopic loader lifts a bale and raises its arm', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  const button = (name: string) => page.getByRole('button', { name }),
    kinds = () =>
      page.evaluate(() =>
        (
          JSON.parse(localStorage.getItem('muehlhausen.marks') ?? '[]') as {
            kind: string
          }[]
        ).map(({ kind }) => kind),
      ),
    /** A little way. How far it is depends on the machine, so this is repeated. */
    push = async (key: string) => {
      await page.keyboard.down(key)
      await page.waitForTimeout(300)
      await page.keyboard.up(key)
    }
  await start(page)
  await button('Einsteigen').click()
  await button('Arm heben').click()
  await button('Arm senken').click()
  await expect(async () => {
    if (!(await button('Anheben').isVisible())) await push('ArrowUp')
    await expect(button('Anheben')).toBeVisible({ timeout: 2000 })
  }).toPass()
  await button('Anheben').click()
  await expect.poll(kinds).toEqual(['lifted'])
  await expect(async () => {
    if ((await kinds()).length < 2) {
      await push('ArrowDown')
      await button('Abstellen').click({ timeout: 2000 })
    }
    expect(await kinds()).toEqual(['lifted', 'cargo'])
  }).toPass()
  expect(errors).toEqual([])
})
