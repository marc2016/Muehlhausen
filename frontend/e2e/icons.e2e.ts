import { expect, type Page, test } from '@playwright/test'

import { listen, start } from './game'

/** The visible buttons that have neither an icon nor a picture. */
const bare = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter(
        (b) =>
          b.checkVisibility({ visibilityProperty: true }) &&
          !b.matches('[data-icon], .phone-home, .avatar-colour') &&
          !b.querySelector('[data-icon], svg, canvas, img'),
      )
      .map((b) => b.outerHTML),
  )

/** The icons that the style sheet does not know. */
const unknown = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-icon]')]
      .filter((it) => !getComputedStyle(it).getPropertyValue('--icon'))
      .map((it) => it.dataset.icon),
  )

/** How far the icons of these buttons are from the middle, in pixels. */
const aside = (page: Page) =>
  page.locator('.phone-open, .play-open, .quick-open').evaluateAll((all) =>
    all.map((it) => {
      const middle = (e: Element) => {
        const { left, right, top, bottom } = e.getBoundingClientRect()
        return [(left + right) / 2, (top + bottom) / 2]
      }
      const [x, y] = middle(it),
        [u, v] = middle(it.querySelector('svg, canvas')!)
      return Math.round(Math.hypot(u - x, v - y))
    }),
  )

const widths = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluateAll((all) =>
      all.map((it) => Math.round(it.getBoundingClientRect().width)),
    )

test('every button has an icon, and those that stand together are equally wide', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const check = async () => {
    expect(await bare(page)).toEqual([])
    expect(await unknown(page)).toEqual([])
  }
  await check()
  // On a phone these show no text.
  expect(await aside(page)).toEqual([0, 0, 0])

  await page.locator('.play-open').tap()
  await check()
  expect(
    new Set(await widths(page, '.play-bag > button:not([hidden])')).size,
  ).toBe(1)
  await page.locator('.play-close').tap()

  for (const app of [
    'Aufgaben',
    'Rufen',
    'Fotos',
    'Figur',
    'Optionen',
    'Karte',
  ]) {
    await page.locator('.phone-open').tap()
    await page
      .locator('.phone')
      .getByRole('button', { name: app, exact: app !== 'Aufgaben' })
      .tap()
    await check()
    if (app === 'Aufgaben')
      expect(new Set(await widths(page, '.todo-list button')).size).toBe(1)
    await page.locator('.phone-close').tap()
  }
  expect(errors).toEqual([])
})
