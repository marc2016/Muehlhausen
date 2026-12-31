import { expect, type Page, test } from '@playwright/test'

import { listen } from './game'

declare global {
  interface Window {
    /** How loud the game has been at most since the last question. */
    loudest?: () => number
  }
}

// As in a browser that knows nothing of the player yet.
test.use({
  launchOptions: {
    args: ['--autoplay-policy=document-user-activation-required'],
  },
})

/** Opens the title and listens to what leaves the game. */
async function open(page: Page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (to: AudioNode) => AudioNode
    AudioNode.prototype.connect = function (
      this: AudioNode,
      ...to: [AudioNode]
    ) {
      if (to[0] instanceof AudioDestinationNode) {
        const ear = this.context.createAnalyser(),
          wave = new Float32Array(ear.fftSize)
        let most = 0
        connect.call(this, ear)
        setInterval(() => {
          ear.getFloatTimeDomainData(wave)
          for (const value of wave) most = Math.max(most, Math.abs(value))
        }, 20)
        window.loudest = () => {
          const was = most
          most = 0
          return was
        }
      }
      return connect.apply(this, to)
    } as typeof AudioNode.prototype.connect
  })
  await page.goto('/?datum=2026-07-10T14:00&wetter=sonne')
  return page.locator('.title-music')
}
const loudest = (page: Page) => page.evaluate(() => window.loudest?.() ?? 0)

test('the button turns the music of the title on and off', async ({ page }) => {
  const errors = listen(page),
    button = await open(page)
  await expect(button).toHaveAccessibleName('Musik einschalten')
  await page.waitForTimeout(2500)
  expect(await loudest(page)).toBe(0)

  await button.tap()
  await expect(button).toHaveAccessibleName('Musik ausschalten')
  await expect.poll(() => loudest(page)).toBeGreaterThan(0.005)

  await button.tap()
  await expect(button).toHaveAccessibleName('Musik einschalten')
  // The last notes and their echo.
  await page.waitForTimeout(1000)
  await loudest(page)
  await page.waitForTimeout(1500)
  expect(await loudest(page)).toBeLessThan(0.001)

  await page.keyboard.press('m')
  await expect(button).toHaveAccessibleName('Musik ausschalten')
  // Nothing of this has started the game.
  await expect(page.locator('.hud-place')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the music is louder on the map than on the title', async ({ page }) => {
  const errors = listen(page),
    button = await open(page)
  await button.tap()
  await page.waitForTimeout(6000)
  const title = await loudest(page)
  await page.touchscreen.tap(195, 300)
  await expect(page.locator('.hud-place strong')).not.toBeEmpty({
    timeout: 60_000,
  })
  await expect(button).toHaveCount(0)
  await page.waitForTimeout(4000)
  await loudest(page)
  await page.waitForTimeout(6000)
  const map = await loudest(page)
  expect(title).toBeGreaterThan(0.005)
  expect(map).toBeGreaterThan(title * 1.3)
  expect(errors).toEqual([])
})
