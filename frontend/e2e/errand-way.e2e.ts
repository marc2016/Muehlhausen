import { expect, test } from '@playwright/test'

import { newGame } from '../src/play/game'
import { listen, start } from './game'

test('whoever walks with an errand is led along a way', async ({ page }) => {
  const errors = listen(page),
    game = newGame()
  game.errands.active = 1
  await page.addInitScript(
    (text) => localStorage.setItem('muehlhausen.game', text),
    JSON.stringify(game),
  )
  await start(page)
  const far = async () =>
      parseInt(await page.locator('.play-far').innerText(), 10),
    // As long as the way is being looked for, it is as the crow flies.
    straight = await far()
  await expect.poll(far, { timeout: 40_000 }).toBeGreaterThan(straight + 50)
  expect(errors).toEqual([])
})
