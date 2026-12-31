import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/**
 * In milliseconds, two to three times what machines of GitHub need. They are for
 * noticing that something takes several times as long, not a few per cent more.
 */
const LIMITS = { start: 6000, standing: 15, walking: 25, furthest: 60 }

/** Fails above the limit, or only warns on main, where the pull request has passed already. */
function check(value: number, what: string, limit: number) {
  if (process.env.SPEED_WARN_ONLY !== 'true')
    expect.soft(value, what).toBeLessThan(limit)
  else if (!(value < limit))
    console.log(`::warning::${what}: ${value} ms, limit ${limit} ms`)
}

/** Longer than the debug display looks back, so that it only knows this. */
const PERIOD = 6000

/** The game's own work in a frame, in milliseconds, as the debug display shows it. */
async function work(
  page: Page,
  what: string,
  during = () => page.waitForTimeout(PERIOD),
): Promise<number> {
  await during()
  const rows = await page
    .locator('.debug dl')
    .evaluate((list) =>
      [...list.querySelectorAll('dt')].map((term) => [
        term.textContent,
        term.nextElementSibling!.textContent,
      ]),
    )
  const figures = rows.filter(([, value]) => / ms$/.test(value ?? ''))
  console.log(`${what}: ${figures.map((row) => row.join(' ')).join(', ')}`)
  const value = rows.find(([name]) => name === 'Rechenzeit je Bild')?.[1]
  return parseFloat(value!.replace('.', '').replace(',', '.'))
}

test('the game starts and runs fast enough', async ({ page }) => {
  const errors = listen(page)
  // Without a server, whoever has this is an admin, as in the preview.
  await page.addInitScript(() => {
    Object.assign(window, { claude: { use: async () => null } })
    localStorage.setItem('muehlhausen.debug', 'open')
  })
  const took = await start(page)
  console.log(`start: ${Math.round(took)} ms`)
  check(took, 'from the tap to the map', LIMITS.start)
  await page.locator('.debug summary').click()

  check(
    await work(page, 'standing'),
    'work per frame, standing',
    LIMITS.standing,
  )

  const place = () => page.locator('.debug dt:text-is("Ort") + dd').innerText()
  const before = await place()
  // About 30 metres to one side and back, so that nothing stops the character for long.
  const walk = async () => {
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(PERIOD / 2)
    await page.keyboard.up('ArrowLeft')
    expect(await place(), 'the character has walked').not.toBe(before)
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(PERIOD / 2)
  }
  check(
    await work(page, 'walking', walk),
    'work per frame, walking',
    LIMITS.walking,
  )
  await page.keyboard.up('ArrowRight')

  const further = page.getByLabel('Weiter weg')
  while (await further.isEnabled()) await page.keyboard.press('-')
  check(
    await work(page, 'furthest'),
    'work per frame, furthest zoom',
    LIMITS.furthest,
  )
  expect(errors).toEqual([])
})
