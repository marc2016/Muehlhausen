import { readFileSync } from 'node:fs'

import { expect, type Page, test } from '@playwright/test'

import { Trains } from '../src/map/trains'
import type { GameMap, World } from '../src/map/map'
import { listen, start } from './game'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
/** On the platform of the station Mühlhausen, before its door. */
const PLATFORM = { x: 8808, y: 8952 }

/** The southern one, where the train to Unna stands. */
const PLATFORM_SOUTH = { x: 8768, y: 9048 }

/** The moment in milliseconds when a train to another station opens its doors there. */
function arrival(to: string, place: typeof PLATFORM) {
  const trains = new Trains({ world } as GameMap)
  for (let s = 240_000; ; s += 0.5) {
    trains.update(s, null)
    if (trains.boards(place)?.to === to) return s * 1000
  }
}

/** Opens the game at a place, so many seconds before that moment. */
async function wait(
  page: Page,
  seconds: number,
  place = PLATFORM,
  to = 'Mühlhausen Nord',
  platform = place === PLATFORM_SOUTH ? place : PLATFORM,
) {
  await page.addInitScript(
    ([at, game]) => {
      const began = performance.now()
      let ahead = 0
      Date.now = () => at + performance.now() - began + ahead
      Object.assign(window, { skip: (ms: number) => (ahead += ms) })
      if (!localStorage.getItem('muehlhausen.game'))
        localStorage.setItem('muehlhausen.game', JSON.stringify(game))
    },
    [
      arrival(to, platform) - seconds * 1000,
      {
        revision: 0,
        finds: [],
        errands: { done: [0, 0, 0], active: null },
        place,
      },
    ] as const,
  )
  await start(page)
}
const skip = (page: Page, seconds: number) =>
    page.evaluate(
      (ms) => (window as unknown as { skip(ms: number): void }).skip(ms),
      seconds * 1000,
    ),
  shot = (page: Page, name: string) =>
    process.env.SHOTS
      ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
      : null

test('rides the train from one station to the other', async ({ page }) => {
  const errors = listen(page)
  await wait(page, 5)
  await shot(page, 'platform')
  const into = page.getByRole('button', { name: 'Einsteigen' }),
    out = page.getByRole('button', { name: 'Aussteigen' })
  await into.click({ timeout: 60_000 })
  await expect(out).toBeVisible()
  await shot(page, 'inside')
  await skip(page, 8)
  await expect(page.getByText('Nächster Halt: Mühlhausen Nord')).toBeVisible({
    timeout: 30_000,
  })
  await expect(out).toBeHidden()
  if (process.env.SHOTS) await page.waitForTimeout(6000)
  await shot(page, 'riding')
  // Not the whole way: the train is where the clock says.
  for (let i = 0; i < 40 && !(await out.isVisible()); i++) {
    await skip(page, 5)
    await page.waitForTimeout(400)
  }
  await out.click()
  await expect(into).toBeVisible()
  await expect(out).toBeHidden()
  await shot(page, 'north')
  expect(errors).toEqual([])
})

test('the large loop leads by way of Uelzen back to Mühlhausen', async ({
  page,
}) => {
  const errors = listen(page)
  await wait(page, 5, PLATFORM, 'Uelzen')
  const into = page.getByRole('button', { name: 'Einsteigen' }),
    out = page.getByRole('button', { name: 'Aussteigen' }),
    place = page.locator('.hud-place strong')
  await into.click({ timeout: 60_000 })
  // Whoever stays in the train never leaves the map.
  for (const stop of ['Uelzen', 'Mühlhausen Nord', 'Mühlhausen']) {
    const here = page.getByText(`Bahnhof ${stop}. Hier kannst du aussteigen.`)
    for (let i = 0; i < 60 && !(await here.isVisible()); i++) {
      await skip(page, 4)
      await page.waitForTimeout(400)
    }
    await expect(out).toBeVisible()
    if (stop === 'Uelzen') await expect(place).toHaveText('Uelzen')
    await shot(page, stop)
  }
  await out.click()
  await expect(into).toBeVisible()
  expect(errors).toEqual([])
})

test('a train goes to Unna, turns round there and comes back', async ({
  page,
}) => {
  const errors = listen(page)
  await wait(page, 5, PLATFORM_SOUTH, 'Unna')
  const into = page.getByRole('button', { name: 'Einsteigen' }),
    out = page.getByRole('button', { name: 'Aussteigen' })
  await into.click({ timeout: 60_000 })
  for (const stop of ['Uelzen', 'Unna']) {
    const here = page.getByText(`Bahnhof ${stop}. Hier kannst du aussteigen.`)
    for (let i = 0; i < 60 && !(await here.isVisible()); i++) {
      await skip(page, 3)
      await page.waitForTimeout(400)
    }
    await expect(here).toBeVisible()
    await expect(out).toBeVisible()
  }
  await shot(page, 'unna-train')
  await out.click()
  await expect(into).toBeVisible()
  await shot(page, 'unna')
  await into.click()
  const back = page.getByText('Nächster Halt: Uelzen.')
  for (let i = 0; i < 20 && !(await back.isVisible()); i++) {
    await skip(page, 2)
    await page.waitForTimeout(400)
  }
  await expect(back).toBeVisible()
  expect(errors).toEqual([])
})

test('the station hall shows the next trains', async ({ page }) => {
  const errors = listen(page)
  await wait(page, 100, { x: 8808, y: 8940 })
  await page.keyboard.down('ArrowUp')
  await expect(page.getByText('Im Bahnhof:')).toBeVisible()
  await page.keyboard.up('ArrowUp')
  await page.waitForTimeout(400)
  await shot(page, 'hall')
  // To the back wall, and along it to the counter. The hall listens to the keys anew.
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(2200)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('ArrowLeft')
  const ask = page.getByRole('button', { name: 'Auskunft' })
  await expect(ask).toBeVisible()
  await page.keyboard.up('ArrowLeft')
  await ask.click()
  await expect(page.getByText(/Der Zug nach .+ fährt in/)).toBeVisible()
  await shot(page, 'counter')
  expect(errors).toEqual([])
})
