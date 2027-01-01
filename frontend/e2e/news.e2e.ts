import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the phone tells what is new, and its buttons act on it', async ({
  page,
}) => {
  const errors = listen(page)
  let tell: (message: object) => void = () => {}
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname,
      account = { id: 1, name: 'Anna', role: 'player', hasAddress: true }
    if (path === '/api/account')
      return route.fulfill({
        json: { registration: true, mail: false, account },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    if (path === '/api/friends')
      return route.fulfill({
        json: [{ account: 2, name: 'Ben', mutual: true }],
      })
    return route.fulfill({ status: 404, json: {} })
  })
  const people = (ids: number[]) => {
    tell({
      type: 'looks',
      looks: ids.map((id) => ({
        id,
        account: id,
        name: ['Anna', 'Ben', 'Cem'][id - 1],
      })),
    })
    tell({
      type: 'players',
      players: ids.map((id) => ({ id, x: 9000, y: 9000 + id, side: 0 })),
    })
  }
  await page.routeWebSocket('**/api/play', (socket) => {
    tell = (message) => socket.send(JSON.stringify(message))
    tell({ type: 'welcome', id: 1 })
    people([1, 3])
  })
  await start(page)
  const news = page.locator('.news'),
    count = page.locator('.phone-open .badge'),
    chat = page.getByRole('dialog', { name: 'Chat' })
  await expect(news).toBeHidden()

  // The first look at who is there takes up to two seconds.
  await page.waitForTimeout(2500)
  people([1, 2, 3])
  await expect(news).toContainText('ist gerade ins Dorf gekommen.')
  await news.getByRole('button', { name: 'Hinführen' }).tap()
  await expect(news).toBeHidden()
  await expect(page.locator('.play-goal')).toHaveText('Ben')

  // Whoever is no friend offers no way, and what they write stays text.
  tell({ type: 'said', account: 3, name: 'Cem', text: '<b>hallo</b>' })
  await expect(news.locator('.news-words')).toHaveText('Cem <b>hallo</b>')
  await expect(news.getByRole('button', { name: 'Hinführen' })).toHaveCount(0)
  await expect(count).toHaveText('1')
  await news.getByRole('button', { name: 'Antworten' }).tap()
  await expect(chat.getByRole('textbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(count).toBeHidden()

  // Topics that only count do not show, and the list keeps everything.
  await page.locator('.phone-open').tap()
  await page.locator('.phone [data-app=options]').tap()
  const topic = page.getByRole('group', { name: 'Mitteilungen: Chat' })
  await topic.getByRole('button', { name: 'Zahl' }).tap()
  await page.locator('.phone-close').tap()
  tell({ type: 'said', account: 3, name: 'Cem', text: 'noch da?' })
  await expect(count).toHaveText('1')
  await expect(news).toBeHidden()
  await page.locator('.phone-open').tap()
  await page.getByRole('button', { name: '1 neue Mitteilung' }).tap()
  const list = page.getByRole('dialog', { name: 'Mitteilungen' })
  await expect(list.locator('h3')).toHaveText(['Neu', 'Früher'])
  await expect(list.locator('li')).toHaveCount(3)
  await expect(count).toBeHidden()

  // What a muted player wrote is gone here, too.
  tell({ type: 'hush', account: 3 })
  await list.locator('.phone-home').tap()
  await page.getByRole('button', { name: 'Mitteilungen' }).tap()
  await expect(list.locator('li')).toHaveCount(1)
  await list.locator('li button').tap()
  await expect(page.getByRole('dialog', { name: 'Kontakte' })).toBeVisible()
  expect(errors).toEqual([])
})
