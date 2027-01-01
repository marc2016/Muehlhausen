import { expect, test } from '@playwright/test'

import { listen, start } from './game'

/** Milliseconds between two frames, as on a slow phone */
const FRAME = 80
/** Metres that the character walks in a second */
const WALK = 9.75

test('the game is not slower on a device with few frames', async ({ page }) => {
  const errors = listen(page)
  await page.addInitScript((frame) => {
    // Without a server, whoever has this is an admin, as in the preview.
    Object.assign(window, { claude: { use: async () => null } })
    localStorage.setItem('muehlhausen.debug', 'open')
    const ask = window.requestAnimationFrame.bind(window)
    let last = 0
    window.requestAnimationFrame = (then) => {
      const wait = (now: number) => {
        // All that ask for the same frame get it.
        if (now !== last && now - last < frame - 5) return ask(wait)
        last = now
        then(now)
      }
      return ask(wait)
    }
  }, FRAME)
  await start(page)
  await page.locator('.debug summary').click()
  const place = page.locator('.debug dt:text-is("Ort") + dd'),
    east = async () =>
      Number(/x (-?\d+)/.exec((await place.textContent())!)![1]),
    from = await east()
  // Right after the start. A frame counts for a tenth of a second at most, so what
  // the machine itself is slower is left out.
  await page.keyboard.down('ArrowLeft')
  const seconds = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        let sum = 0,
          before = performance.now()
        const count = (now: number) => {
          sum += Math.min(0.1, Math.max(0, now - before) / 1000)
          before = now
          // Later a parked car is in the way.
          if (sum > 1.5) done(sum)
          else requestAnimationFrame(count)
        }
        requestAnimationFrame(count)
      }),
  )
  await page.keyboard.up('ArrowLeft')
  await expect
    .poll(async () => from - (await east()))
    .toBeGreaterThan(seconds * WALK * 0.7)
  expect(errors).toEqual([])
})
