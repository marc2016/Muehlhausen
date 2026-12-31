import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/**
 * In milliseconds, two to three times what machines of GitHub need. They are for
 * noticing that something takes several times as long, not a few per cent more.
 */
const LIMITS = { start: 6000, standing: 15, walking: 25, furthest: 30 }

/** Fails above the limit, or only warns on main, where the pull request has passed already. */
function check(value: number, what: string, limit: number) {
  if (process.env.SPEED_WARN_ONLY !== 'true')
    expect.soft(value, what).toBeLessThan(limit)
  else if (!(value < limit))
    console.log(`::warning::${what}: ${value} ms, limit ${limit} ms`)
}

/** Longer than the debug display looks back, so that it only knows this. */
const PERIOD = 6000

/** So often it is measured before it counts as too slow. */
const ROUNDS = 3

/**
 * Checks the game's own work in a frame. Others on the same machine only make it
 * slower, never faster. So a round over the limit is repeated, and the best one counts:
 * what is slow by itself is slow each time.
 */
async function work(
  page: Page,
  what: 'standing' | 'walking' | 'furthest',
  during?: () => Promise<void>,
) {
  const limit = LIMITS[what]
  let best = Infinity
  for (let round = 1; round <= ROUNDS && !(best < limit); round++)
    best = Math.min(best, await measure(page, `${what} ${round}`, during))
  check(best, `work per frame, ${what}`, limit)
}

/** The work in a frame, in milliseconds, as the debug display shows it. */
async function measure(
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

  await work(page, 'standing')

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
    await page.keyboard.up('ArrowRight')
  }
  await work(page, 'walking', walk)

  const further = page.getByLabel('Weiter weg')
  while (await further.isEnabled()) await page.keyboard.press('-')
  // Everything that comes into view is drawn once. How long that takes for each
  // frame depends on how few frames there are, so it is shown but does not count.
  await measure(page, 'zooming out')
  await work(page, 'furthest')
  expect(errors).toEqual([])
})
