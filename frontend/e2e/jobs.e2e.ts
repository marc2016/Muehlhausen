import { expect, test } from '@playwright/test'

import { listen, start } from './game'

for (const [width, height] of [
  [320, 454],
  [390, 844],
  [667, 331],
])
  test(`the button for a job covers nothing at ${width} x ${height}`, async ({
    page,
  }) => {
    const errors = listen(page)
    await page.setViewportSize({ width, height })
    await start(page)
    const covered = await page.evaluate(() => {
      const button = document.querySelector<HTMLElement>('.play-job')!
      button.hidden = false
      button.querySelector('small')!.textContent = 'Strohballen brennt'
      button.querySelector('span')!.textContent = 'Job übernehmen'
      const { left, right, top, bottom } = button.getBoundingClientRect()
      return [
        '.hud-map',
        '.phone-open',
        '.hud-help',
        '.hud-place',
        '.play-open',
        '.quick-open',
        '.play-way',
        '.pad-r1',
      ].filter((name) => {
        const other = document.querySelector(name)!.getBoundingClientRect()
        return (
          other.width &&
          other.left < right &&
          other.right > left &&
          other.top < bottom &&
          other.bottom > top
        )
      })
    })
    expect(covered).toEqual([])
    expect(errors).toEqual([])
  })
