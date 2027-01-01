import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('shows a poster large to whoever stands at its lamp', async ({ page }) => {
  const errors = listen(page)
  // The game begins beside a street lamp that carries one.
  await page.route('**/map/world.json', async (route) => {
    const response = await route.fetch(),
      world = await response.json()
    world.things = world.things.filter(
      ([kind]: [string]) => kind !== 'street_lamp',
    )
    // On the grass beside the street. Whether a lamp carries one depends on its place.
    const { x, y } = (world.start = { x: 679, y: 560 })
    for (let i = 0; i < 30; i++)
      world.things.push(['street_lamp', x - 0.5 + i / 30, y - 1.4])
    await route.fulfill({ response, json: world })
  })
  await start(page)
  await page.getByRole('button', { name: 'Ansehen' }).tap({ timeout: 15_000 })
  const poster = page.getByRole('dialog', { name: /^Plakat/ })
  await expect(poster).toBeVisible()
  await expect(poster.locator('canvas')).toBeInViewport({ ratio: 1 })
  await poster.getByRole('button', { name: 'Schließen' }).tap()
  await expect(poster).toBeHidden()

  await page.keyboard.press('e')
  await expect(poster).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(poster).toBeHidden()
  expect(errors).toEqual([])
})
