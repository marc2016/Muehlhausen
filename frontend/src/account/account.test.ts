import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { session, signIn, signOut, whoPlays } from './account'

const ANNA = { id: 7, name: 'Anna', role: 'player', hasAddress: true }

let stored: Map<string, string>
beforeEach(() => {
  stored = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

const answer = (status: number, text: string | null) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(text, { status })),
  )

test('the server says who plays', async () => {
  answer(200, JSON.stringify({ account: null, registration: true }))
  expect(await whoPlays()).toBe('out')
  expect(session).toEqual({ account: null, registration: true, mail: false })
  answer(
    200,
    JSON.stringify({ account: ANNA, registration: false, mail: true }),
  )
  expect(await whoPlays()).toBe('in')
  expect(session).toEqual({ account: ANNA, registration: false, mail: true })
})

test.each([
  [404, 'Not found'],
  [502, 'Bad gateway'],
  // Some servers answer every address with the page of the game.
  [200, '<!doctype html>'],
  [200, '{}'],
])('without a server nobody signs in: %i %s', async (status, text) => {
  answer(status, text)
  expect(await whoPlays()).toBe('offline')
  expect(session.account).toBeNull()
})

test('who was signed in goes on with their game while the server is away', async () => {
  answer(200, JSON.stringify(ANNA))
  await signIn('Anna', 'password')
  answer(502, '')
  expect(await whoPlays()).toBe('offline')
  expect(session.account).toEqual(ANNA)
  answer(204, null)
  await signOut()
  answer(502, '')
  await whoPlays()
  expect(session.account).toBeNull()
})

test('a refusal becomes a sentence', async () => {
  answer(401, '{"error":"wrong"}')
  await expect(signIn('Anna', 'x')).rejects.toThrow('Anmeldung stimmt nicht')
  answer(403, '{"error":"blocked"}')
  await expect(signIn('Anna', 'x')).rejects.toThrow('gesperrt')
  answer(502, '<html>')
  await expect(signIn('Anna', 'x')).rejects.toThrow('nicht geklappt')
})
