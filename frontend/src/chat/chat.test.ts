import { beforeEach, expect, test, vi } from 'vitest'

import { Chat, type Circle, left, readers } from './chat'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

const from = (account: number, text: string) => ({
    account,
    name: `Nummer ${account}`,
    text,
  }),
  texts = (chat: Chat, circle: Circle = 'all') =>
    chat.messages(circle).map(({ text }) => text)

test('hides a player, also after a new start, and shows them again', () => {
  const chat = new Chat()
  chat.add('all', from(1, 'a'))
  chat.add('all', from(2, 'b'))
  chat.hide(1, 'Nummer 1')
  expect(texts(chat)).toEqual(['b'])
  expect(chat.add('all', from(1, 'c'))).toBe(false)
  expect(new Chat().add('all', from(1, 'd'))).toBe(false)
  expect(new Chat().others).toEqual([{ account: 1, name: 'Nummer 1' }])
  chat.show(1)
  expect(texts(chat)).toEqual(['a', 'b', 'c'])
  expect(new Chat().others).toEqual([])
})

test('forgets what a muted player wrote', () => {
  const chat = new Chat()
  chat.add('all', from(1, 'a'))
  chat.add('all', from(2, 'b'))
  chat.hush(1)
  expect(texts(chat)).toEqual(['b'])
})

test('keeps what friends write apart, but hides and forgets it alike', () => {
  const chat = new Chat()
  chat.add('all', from(1, 'a'))
  chat.add('friends', from(1, 'b'))
  chat.add('friends', from(2, 'c'))
  expect(texts(chat)).toEqual(['a'])
  expect(texts(chat, 'friends')).toEqual(['b', 'c'])
  chat.hide(2, 'Nummer 2')
  expect(texts(chat, 'friends')).toEqual(['b'])
  chat.hush(1)
  expect(texts(chat)).toEqual([])
  expect(texts(chat, 'friends')).toEqual([])
})

test('says who reads along', () => {
  expect(readers([], [])).toBe('Gerade ist keiner deiner Freunde im Dorf.')
  expect(readers(['Ben'], [])).toBe('Es liest mit: Ben.')
  expect(readers(['Ben', 'Cem'], ['Dora'])).toBe(
    'Es lesen mit: Ben und Cem. Dora muss dich erst zu den Kontakten nehmen.',
  )
  expect(readers(['A', 'B', 'C', 'D', 'E'], [])).toBe(
    'Es lesen mit: A, B, C und 2 weitere.',
  )
})

test('keeps only the last messages, and those only while the game is open', () => {
  const chat = new Chat()
  for (let i = 0; i < 150; i++) chat.add('all', from(1, String(i)))
  expect(texts(chat)).toHaveLength(100)
  expect(texts(chat)[99]).toBe('149')
  expect(kept.size).toBe(0)
})

test.each(['nonsense', '{}', 'null', '[[null,1],3]'])(
  'nobody is hidden when the browser holds %s',
  (value) => {
    kept.set('muehlhausen.chat-hidden', value)
    expect(new Chat().others).toEqual([])
  },
)

test('says how long it lasts', () => {
  expect([1, 59, 60, 61, 1440, 43_200].map(left)).toEqual([
    'noch 1 Minute',
    'noch 59 Minuten',
    'noch 1 Stunde',
    'noch 2 Stunden',
    'noch 24 Stunden',
    'noch 30 Tage',
  ])
})
