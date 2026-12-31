import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('messages are read and written as plain text', async ({ page }) => {
  const errors = listen(page),
    written: string[] = []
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
    return route.fulfill({ status: 404, json: {} })
  })
  await page.routeWebSocket('**/api/play', (socket) => {
    tell = (message) => socket.send(JSON.stringify(message))
    socket.onMessage((data) => {
      const message = JSON.parse(String(data))
      if (message.type === 'say') written.push(message.text)
    })
    tell({ type: 'welcome', id: 1 })
    tell({ type: 'players', players: [{ id: 1, x: 1, y: 1, side: 0 }] })
  })
  await start(page)
  const chat = page.getByRole('dialog', { name: 'Chat' }),
    html = '<img src=x onerror=alert(1)>'

  tell({ type: 'said', account: 2, name: 'Ben', text: html })
  const missed = page.locator('[data-app=chat] .badge')
  await page.locator('.phone-open').tap()
  await expect(missed).toHaveText('1')
  await page.locator('.phone-close').tap()
  await page.keyboard.press('Enter')
  await expect(chat.locator('li')).toHaveText(`Ben ${html}`)

  // The letters are also keys of the game.
  await page.keyboard.type('was? q1nobefp')
  await page.keyboard.press('Enter')
  await expect.poll(() => written).toEqual(['was? q1nobefp'])
  for (const name of ['Tasche', 'Aufgaben', 'Karte', 'Handy'])
    await expect(page.getByRole('dialog', { name })).toBeHidden()

  await chat.getByRole('button', { name: 'Ben' }).tap()
  await chat.getByRole('button', { name: 'Für mich ausblenden' }).tap()
  await expect(chat.locator('li')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(chat).toBeHidden()
  expect(errors).toEqual([])
})

test('friends have a tab of their own', async ({ page }) => {
  const errors = listen(page),
    written: string[] = []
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
        json: [
          { account: 2, name: 'Ben', mutual: true },
          { account: 3, name: 'Cem', mutual: false },
        ],
      })
    return route.fulfill({ status: 404, json: {} })
  })
  await page.routeWebSocket('**/api/play', (socket) => {
    tell = (message) => socket.send(JSON.stringify(message))
    socket.onMessage((data) => {
      const { type, text } = JSON.parse(String(data))
      if (text) written.push(`${type} ${text}`)
    })
    tell({ type: 'welcome', id: 1 })
    tell({
      type: 'looks',
      looks: [1, 2, 3].map((id) => ({
        id,
        account: id,
        name: ['Anna', 'Ben', 'Cem'][id - 1],
      })),
    })
    tell({
      type: 'players',
      players: [1, 2, 3].map((id) => ({ id, x: id, y: 1, side: 0 })),
    })
  })
  await start(page)
  const chat = page.getByRole('dialog', { name: 'Chat' }),
    field = chat.getByRole('textbox'),
    all = chat.getByRole('button', { name: 'Alle', exact: true }),
    friends = chat.getByRole('button', { name: 'Freunde' })

  // A message of a friend leads to their tab.
  tell({ type: 'told', account: 2, name: 'Ben', text: 'psst' })
  await page.getByRole('button', { name: 'Ben (Freunde) psst' }).tap()
  await expect(chat.locator('li')).toHaveText('Ben psst')
  await expect(chat.locator('.chat-readers')).toHaveText(
    'Es liest mit: Ben. Cem muss dich erst zu den Kontakten nehmen.',
  )

  // What was typed for friends is not sent to all.
  await field.fill('geheim')
  await all.tap()
  await expect(field).toHaveValue('')
  await expect(chat.locator('li')).toHaveCount(0)
  await expect(chat.locator('.chat-readers')).toBeHidden()
  tell({ type: 'told', account: 2, name: 'Ben', text: 'da?' })
  await expect(friends.locator('.badge')).toHaveText('1')
  await field.fill('offen')
  await field.press('Enter')
  await friends.tap()
  await expect(friends.locator('.badge')).toBeHidden()
  await expect(chat.locator('li')).toHaveCount(2)
  await expect(field).toHaveValue('geheim')
  await field.press('Enter')
  await expect.poll(() => written).toEqual(['say offen', 'tell geheim'])

  // Nobody got it, so the text comes back, also after a change of the tab.
  await all.tap()
  tell({ type: 'unsaid', reason: 'alone', minutes: 0 })
  await expect(chat.locator('.notes-state')).toContainText('niemand')
  await expect(field).toHaveValue('')
  await friends.tap()
  await expect(field).toHaveValue('geheim')
  expect(errors).toEqual([])
})
