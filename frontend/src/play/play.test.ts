import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { newGame, readGame } from './game'
import { readCode, Saves, showCode } from './saves'
import { type Door, errand } from './spots'
import { FINDS, STORIES } from './things'

const CODE = 'ABCDEFGH23456789'

let stored: Map<string, string>
beforeEach(() => {
  stored = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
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

test('a damaged saved game begins anew', () => {
  stored.set('muehlhausen.game', '{"revision":')
  expect(new Saves().game).toEqual(newGame())
})

test('the game and its code are there on the next visit', () => {
  const saves = new Saves()
  saves.game.finds.push(3)
  saves.keep()
  const again = new Saves()
  expect(again.game.finds).toEqual([3])
  expect(again.code).toBe(saves.code)
  expect(readCode(showCode(saves.code).toLowerCase())).toBe(saves.code)
})

test('the newer copy wins', async () => {
  const saves = new Saves(),
    answer = (revision: number) =>
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          Response.json({ ...newGame(), revision, finds: [revision] }),
        ),
      )
  saves.keep()
  answer(1)
  expect(await saves.refresh()).toBe(false)
  expect(saves.game.finds).toEqual([])
  answer(5)
  expect(await saves.refresh()).toBe(true)
  expect(saves.game.finds).toEqual([5])
})

test('sends only news, and again when the server was away', async () => {
  const saves = new Saves(),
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
})

test('an unknown code or no server leaves the game alone', async () => {
  const saves = new Saves(),
    { code } = saves
  expect(await saves.open('too short')).toBe('unknown')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 404 })),
  )
  expect(await saves.open(CODE)).toBe('unknown')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 502 })),
  )
  expect(await saves.open(CODE)).toBe('offline')
  expect(saves.code).toBe(code)
})

test('another code brings its game and is used from then on', async () => {
  const saves = new Saves()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ ...newGame(), revision: 9 })),
  )
  expect(await saves.open(showCode(CODE))).toBe('ok')
  expect(new Saves().code).toBe(CODE)
  expect(new Saves().game.revision).toBe(9)
})
