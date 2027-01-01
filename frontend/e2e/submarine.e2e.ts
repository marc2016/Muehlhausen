import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the hidden submarine comes up, dives and brings back a find', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      // On the ice in the west of the island, beside the periscope
      place: { x: 13230, y: 15240 },
      device: null,
    },
  )
  await start(page, '/?datum=2027-01-10T14:00&wetter=sonne&schnee=keiner', 9)
  await page.getByRole('button', { name: 'Auftauchen' }).click()
  await page.getByRole('button', { name: 'Einsteigen' }).click()
  const log = page.getByRole('button', { name: 'Fundbuch' })
  await expect(log).toHaveText('Fundbuch 0/22')
  await expect(page.locator('.hud-map')).toBeHidden()

  // The chest lies on a ledge to the left, twelve metres down.
  await page.keyboard.down('ArrowDown')
  // Asked in every frame: it sinks past the ledge in less than a second.
  await page.waitForFunction(() =>
    /^1[01] m/.test(document.querySelector('.dive-depth')?.textContent ?? ''),
  )
  await page.keyboard.up('ArrowDown')
  const arm = page.getByRole('button', { name: 'Greifen' })
  await page.keyboard.down('ArrowLeft')
  await expect(arm).toBeVisible()
  await page.keyboard.up('ArrowLeft')
  await arm.click()
  await expect(log).toHaveText('Fundbuch 1/22')

  await log.click()
  await expect(page.locator('.dive-known')).toHaveText(/Schatztruhe/)
  await page.getByRole('button', { name: 'Zurück zum See' }).click()
  await page.getByRole('button', { name: 'Aussteigen' }).click()
  await expect(page.locator('.hud-map')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Einsteigen' })).toBeVisible()
  expect(errors).toEqual([])
})
