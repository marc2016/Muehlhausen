import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the binoculars show a round part of the picture', async ({ page }) => {
  const errors = listen(page)
  await start(page)
  await page.locator('.hud-menu').tap()
  await page.locator('.menu-tiles button', { hasText: 'Tasche' }).tap()
  await page.locator('.play-devices button', { hasText: 'Fernglas' }).tap()
  await page.locator('.pad-l2').tap()
  await expect(page.locator('.lens')).toBeAttached()
  // Everything that is written on the picture is out of the way now.
  await page.addStyleTag({
    content: '.hud, .play { display: none !important }',
  })
  const corner = await page.screenshot({
    clip: { x: 2, y: 2, width: 1, height: 1 },
  })
  const colour = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const c = document.createElement('canvas').getContext('2d')!
    c.drawImage(image, 0, 0)
    return [...c.getImageData(0, 0, 1, 1).data]
  }, corner.toString('base64'))
  expect(colour).toEqual([20, 16, 28, 255])
  expect(errors).toEqual([])
})

test.describe('on a computer', () => {
  test.use({
    viewport: { width: 1024, height: 600 },
    isMobile: false,
    hasTouch: false,
  })

  test('the help leaves the buttons on the right free', async ({ page }) => {
    await start(page)
    const [help, actions] = await page.evaluate(() => {
      const actions = document.querySelector('.hud-actions')!,
        button = document.createElement('button')
      button.className = 'hud-action'
      button.textContent = 'Anhänger abhängen'
      actions.append(button)
      return ['.hud-help', '.hud-actions'].map((name) => {
        const { left, right } = document
          .querySelector(name)!
          .getBoundingClientRect()
        return { left, right }
      })
    })
    expect(help.right).toBeLessThan(actions.left)
  })
})
