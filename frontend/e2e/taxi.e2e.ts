import { expect, type Page, test } from '@playwright/test'

import { listen, start, startAt } from './game'

/** On the pavement beside the taxi in the Heerener Straße, in units. */
const BESIDE = { x: 6988, y: 5888 }

const shot = (page: Page, name: string) =>
  process.env.SHOTS
    ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
    : null

test('a taxi takes the player to a place on the map', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = listen(page)
  await startAt(page, '2027-01-02T12:00:00Z')
  await page.addInitScript((place) => {
    localStorage.setItem(
      'muehlhausen.game',
      JSON.stringify({
        revision: 0,
        finds: [1, 2, 3, 4],
        errands: { done: [0, 0, 0], active: null },
        place,
      }),
    )
  }, BESIDE)
  await start(page)
  const along = page.getByRole('button', { name: 'Mitfahren' }),
    drive = page.getByRole('button', { name: /(^| )Fahren$/ }),
    out = page.getByRole('button', { name: 'Aussteigen' }),
    taxi = page.getByRole('dialog', { name: 'Taxi' })
  await expect(along).toBeVisible()
  await expect(drive).toBeVisible()
  await shot(page, 'beside')
  await along.click()
  await expect(taxi).toBeVisible()
  await shot(page, 'choice')
  await taxi.getByRole('button', { name: 'Ziel auf der Karte wählen' }).click()
  await expect(page.getByText('Wohin soll das Taxi fahren?')).toBeVisible()
  await page
    .getByLabel('Ort aussuchen')
    .selectOption({ label: 'Dorfladen Höltermann' })
  await shot(page, 'map')
  await page.getByRole('button', { name: 'Hinfahren' }).click()
  await expect(
    page.getByText('Es geht los: Dorfladen Höltermann.'),
  ).toBeVisible()
  await expect(out).toBeVisible()
  await expect(drive).toBeHidden()
  await shot(page, 'riding')
  // At the goal it stays, and the player with it.
  await expect(
    page.getByText('Wir sind da: Dorfladen Höltermann.'),
  ).toBeVisible({
    timeout: 150_000,
  })
  await expect(out).toBeVisible()
  await shot(page, 'there')
  await out.click()
  await expect(page.getByText(/Das macht \d+ Taler/)).toBeVisible()
  await expect(along).toBeVisible()
  await shot(page, 'out')
  expect(errors).toEqual([])
})
