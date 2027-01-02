import { expect, type Page } from '@playwright/test'

/** Always the same summer day without rain, so that all runs do the same work. */
export const ADDRESS = '/?datum=2026-07-10T14:00&wetter=sonne'

declare global {
  interface Window {
    /** Milliseconds from the tap to the first frame of the map. */
    startTook?: number
  }
}

/** Collects what goes wrong in the page. Has to be called before the game is opened. */
export function listen(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.stack ?? String(error)))
  return errors
}

/**
 * Begins every run at the same moment. Those who work in the village drive by the real
 * time, whatever the address says, and may stand just where a test wants to get in
 * somewhere. Has to be called before the game is opened.
 */
export const startAt = (page: Page, time: string) =>
  page.addInitScript((begin) => {
    const now = Date.now.bind(Date),
      shift = begin - now()
    Date.now = () => now() + shift
    window.Date = new Proxy(Date, {
      construct: (what, args) =>
        args.length ? Reflect.construct(what, args) : new what(what.now()),
    })
  }, Date.parse(time))

/**
 * Opens the title and taps on it. Ends when the map is there, which shows in more than so
 * many colours. A plain field has fewer than any other place.
 */
export async function start(
  page: Page,
  address = ADDRESS,
  many = 30,
): Promise<number> {
  await page.addInitScript(() => {
    let tapped = 0
    addEventListener('pointerup', () => (tapped ||= performance.now()), true)
    new MutationObserver((_, observer) => {
      if (!document.querySelector('canvas[data-shown]')) return
      observer.disconnect()
      // The frame that is being drawn now is on the screen when the next one begins.
      requestAnimationFrame(() =>
        requestAnimationFrame(
          () => (window.startTook = performance.now() - tapped),
        ),
      )
    }).observe(document, { attributes: true, childList: true, subtree: true })
  })
  await page.goto(address)
  await expect(page.locator('canvas')).toBeVisible()
  await expect
    .poll(() => colours(page), 'the title is drawn')
    .toBeGreaterThan(9)
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches))
    await page.touchscreen.tap(195, 300)
  else await page.mouse.click(195, 300)
  await page.waitForFunction(() => window.startTook !== undefined, null, {
    timeout: 60_000,
  })
  // The street and the clock are filled in by the running map, not when it is built.
  await expect(page.locator('.hud-place strong')).not.toBeEmpty()
  // It fades in.
  await expect
    .poll(() => colours(page), 'the map is drawn')
    .toBeGreaterThan(many)
  return page.evaluate(() => window.startTook!)
}

/** How many colours the middle of the screen has. An empty page has one. */
async function colours(page: Page): Promise<number> {
  const picture = await page.screenshot({
    clip: { x: 45, y: 250, width: 300, height: 250 },
  })
  return page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const g = canvas.getContext('2d')!
    g.drawImage(image, 0, 0)
    const { buffer } = g.getImageData(0, 0, image.width, image.height).data
    return new Set(new Uint32Array(buffer)).size
  }, picture.toString('base64'))
}
