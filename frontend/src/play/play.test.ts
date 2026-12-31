import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { Account } from '../account/account'
import { newGame, readGame } from './game'
import { readCode, Saves } from './saves'
import { type Door, errand } from './spots'
import { FINDS, STORIES } from './things'

const CODE = 'ABCDEFGH23456789'
const ANNA: Account = { id: 7, name: 'Anna', role: 'player', hasAddress: true },
  BEN: Account = { id: 8, name: 'Ben', role: 'player', hasAddress: true }

let stored: Map<string, string>
beforeEach(() => {
  stored = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const doors: Door[] = Array.from({ length: 60 }, (_, i) => ({
  x: (i % 10) * 400,
  y: Math.floor(i / 10) * 400,
  street: 'Hellweg',
}))

test('errands are the same for everybody and lead to another door', () => {
  const start = { x: 810, y: 790 }
  expect(errand(doors, start, 0, 0)!.from).toBe(doors[22])
  for (let done = 0; done < 50; done++) {
    const one = errand(doors, start, 1, done)!
    expect(errand(doors, start, 1, done)).toEqual(one)
    const metres = Math.hypot(one.from.x - one.to.x, one.from.y - one.to.y) / 8
    expect(metres).toBeGreaterThan(80)
    expect(metres).toBeLessThan(500)
  }
  expect(errand(doors.slice(0, 1), start, 0, 0)).toBeNull()
})

test('every picture is made of rows of the same width', () => {
  for (const { pixels, name } of [...FINDS, ...STORIES.map((s) => s.gift)])
    expect(new Set(pixels.map((row) => row.length)).size, name).toBe(1)
})

test.each([
  null,
  7,
  {},
  { ...newGame(), revision: -1 },
  { ...newGame(), finds: ['x'] },
  { ...newGame(), errands: { done: [0], active: null } },
  { ...newGame(), errands: { done: [0, 0, 0], active: 3 } },
  { ...newGame(), place: { x: 'a', y: 1 } },
])('a damaged saved game is not read: %j', (value) => {
  expect(readGame(value)).toBeNull()
})

const answer = (status: number, body: object | null = null) => {
  const fetch = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(body && JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('a damaged saved game begins anew', () => {
  stored.set('muehlhausen.game', '{"revision":')
  expect(new Saves(null).game).toEqual(newGame())
})

test('without an account the game stays in this browser', async () => {
  const fetch = answer(204),
    saves = new Saves(null)
  saves.game.finds.push(3)
  saves.keep()
  await saves.send(0, true)
  expect(await saves.refresh()).toBe(false)
  expect(fetch).not.toHaveBeenCalled()
  expect(new Saves(null).game.finds).toEqual([3])
  expect(new Saves(ANNA).game.finds).toEqual([])
})

test('the newer copy wins', async () => {
  const saves = new Saves(ANNA)
  saves.keep()
  answer(200, { ...newGame(), revision: 1, finds: [1] })
  expect(await saves.refresh()).toBe(false)
  expect(saves.game.finds).toEqual([])
  answer(200, { ...newGame(), revision: 5, finds: [5] })
  expect(await saves.refresh()).toBe(true)
  expect(saves.game.finds).toEqual([5])
})

test('only the first new account takes over what was played before', async () => {
  const before = new Saves(null)
  before.game.finds.push(4)
  before.keep()

  // Somebody who has a game already keeps it.
  answer(200, { ...newGame(), revision: 1, finds: [1] })
  const ben = new Saves(BEN)
  await ben.refresh()
  expect(ben.game.finds).toEqual([1])

  answer(404)
  const anna = new Saves(ANNA)
  expect(await anna.refresh()).toBe(true)
  expect(anna.game.finds).toEqual([4])
  expect(anna.isSent).toBe(false)
  expect(await new Saves({ ...BEN, id: 9 }).refresh()).toBe(false)
})

test('sends only news, and again when the server was away', async () => {
  const saves = new Saves(ANNA),
    fetch = vi.fn(() => Promise.reject<Response>(new TypeError('failed')))
  vi.stubGlobal('fetch', fetch)
  await saves.send(0)
  expect(fetch).not.toHaveBeenCalled()
  saves.keep()
  await saves.send(1)
  await saves.send(2)
  expect(fetch).toHaveBeenCalledTimes(1)
  fetch.mockImplementation(async () => new Response(null, { status: 204 }))
  await saves.send(20_000)
  await saves.send(40_000)
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(saves.isSent).toBe(true)
})

test('what is sent at once waits for what is on its way', async () => {
  const saves = new Saves(ANNA),
    fetch = answer(204)
  saves.keep()
  const first = saves.send(0)
  saves.keep()
  await saves.send(0, true)
  await first
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(saves.isSent).toBe(true)
})

test('after the end nothing is left or kept', async () => {
  const saves = new Saves(ANNA),
    fetch = answer(204)
  saves.keep()
  saves.end()
  saves.keep()
  await saves.send(0, true)
  expect(stored.size).toBe(0)
  expect(fetch).not.toHaveBeenCalled()
})

test('an old code brings its game, which wins over the present one', async () => {
  const saves = new Saves(ANNA)
  for (let i = 0; i < 20; i++) saves.keep()
  expect(await saves.open('too short')).toBe('unknown')
  answer(404)
  expect(await saves.open(CODE)).toBe('unknown')
  answer(502)
  expect(await saves.open(CODE)).toBe('offline')
  expect(saves.game.revision).toBe(20)

  const fetch = answer(200, { ...newGame(), revision: 9, finds: [2] })
  expect(await saves.open('abcd-efgh-2345-6789')).toBe('ok')
  expect(fetch.mock.lastCall![1]!.headers).toEqual({ 'Save-Code': CODE })
  expect(new Saves(ANNA).game).toMatchObject({ revision: 21, finds: [2] })
  expect(readCode('ABCD')).toBeNull()
})
