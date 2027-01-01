import { expect, test } from '@playwright/test'

import { ADDRESS, listen, start } from './game'

test('pretzels show the hunger, and eating brings them back', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [0, 0, 0], active: null },
      device: 'margherita',
      pantry: { margherita: 1 },
      // Two seconds before the character is hungry.
      hunger: 2698,
    },
  )
  await start(page, ADDRESS)
  const row = page.locator('.hud-hunger')
  await expect(row).toBeVisible()
  await expect(page.getByText('Dein Magen knurrt')).toBeVisible()
  await expect(row).toHaveAttribute('aria-label', /noch 1 von 5/)
  await page.locator('.pad-l2').tap()
  await expect(row).toHaveAttribute('aria-label', /noch 5 von 5/)
  expect(errors).toEqual([])
})
