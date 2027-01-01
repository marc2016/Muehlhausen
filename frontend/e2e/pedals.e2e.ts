import { expect, test } from '@playwright/test'

import { listen, start } from './game'
import world from '../public/map/world.json' with { type: 'json' }

/** Beside the car that always stands at the same place */
const CAR = { x: (world.car.x + 5.4) * 8, y: (world.car.y + 1) * 8 }
const GAME = {
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place: CAR,
}

test('the joystick only steers a car, and R2 drives it', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    GAME,
  )
  await start(page)
  const into = page.getByRole('button', { name: 'Einsteigen' }),
    out = page.getByRole('button', { name: 'Aussteigen' }),
    /** How far the player is from the start; saved when on foot again. */
    far = () =>
      page.evaluate(({ x, y }) => {
        const { place } = JSON.parse(localStorage.getItem('muehlhausen.game')!)
        return Math.hypot(place.x - x, place.y - y)
      }, CAR)
  await into.click({ timeout: 10_000 })
  await expect(page.locator('.pad-r1')).toContainText('Bremse')
  await expect(page.locator('.pad-r2')).toContainText('Gas')
  await expect(page.locator('.pad-l2')).toContainText('Hupen')

  const box = (await page.locator('.pad-stick').boundingBox())!
  const stick = [box.x + box.width / 2, box.y + box.height / 2]
  for (const [x, y] of [
    [0, 60],
    [0, -60],
    [60, 0],
    [-60, 0],
  ]) {
    await page.mouse.move(stick[0], stick[1])
    await page.mouse.down()
    await page.mouse.move(stick[0] + x, stick[1] + y)
    await page.waitForTimeout(700)
    await page.mouse.up()
  }
  await out.click()
  await expect(into).toBeVisible()
  await page.waitForTimeout(1500)
  expect(await far()).toBeLessThan(40)

  await into.click()
  await page.locator('.pad-r2').hover()
  await page.mouse.down()
  await page.waitForTimeout(3000)
  await page.mouse.up()
  await out.click()
  await expect.poll(far, { timeout: 10_000 }).toBeGreaterThan(60)
  expect(errors).toEqual([])
})
