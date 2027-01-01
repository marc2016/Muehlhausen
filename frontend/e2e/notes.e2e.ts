import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/** Plays as in the preview without its database, where everybody may leave notes. */
const asAdmin = (page: Page) =>
  page.addInitScript(() =>
    Object.assign(window, { claude: { use: async () => null } }),
  )

const metres = (text: string | null) =>
  [.../x (-?\d+) m, y (-?\d+) m/.exec(text!)!].slice(1).map(Number)

test('each note has a picture and the place that was tapped in it', async ({
  page,
}) => {
  const errors = listen(page)
  await asAdmin(page)
  await start(page)
  await page.locator('.phone-open').tap()
  await page.locator('.phone').getByRole('button', { name: 'Notiz' }).tap()
  const panel = page.locator('.notes'),
    place = panel.locator('.notes-place'),
    picture = panel.locator('.notes-picture canvas'),
    save = async (text: string) => {
      await panel.locator('#note-text').fill(text)
      await panel.getByRole('button', { name: 'Speichern' }).first().tap()
      await expect(panel.locator('ol')).toContainText(text)
    }
  await expect(picture).toBeVisible()
  await expect(place).toContainText('Blick nach')
  const before = metres(await place.textContent())

  await picture.scrollIntoViewIfNeeded()
  const { width, height } = (await picture.boundingBox())!
  await picture.tap({ position: { x: width * 0.9, y: height * 0.2 } })
  await expect(place).not.toContainText('Blick nach')
  const tapped = metres(await place.textContent())
  expect(tapped[0]).toBeGreaterThan(before[0])
  expect(tapped[1]).toBeLessThan(before[1])
  await save('Der Kasten steht im Weg')

  // The next one begins anew, and does not take over the spot of the last.
  await expect(place).toContainText('Blick nach')
  await picture.tap({ position: { x: width * 0.1, y: height * 0.8 } })
  await save('Das Schild steht im Garten')
  const items = panel.locator('li')
  await expect(items).toHaveCount(2)
  const places = await items.locator('small').allTextContents()
  expect(metres(places[0])).toEqual(tapped)
  expect(metres(places[1])[0]).toBeLessThan(before[0])
  await expect
    .poll(() =>
      items
        .locator('img')
        .evaluateAll((all) =>
          all.map((image) => (image as HTMLImageElement).naturalHeight > 300),
        ),
    )
    .toEqual([true, true])
  await expect(panel.locator('.notes-share')).toBeVisible()
  expect(errors).toEqual([])
})
