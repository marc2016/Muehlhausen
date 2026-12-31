import { afterEach, expect, test, vi } from 'vitest'

import { lookOf, type Present } from '../online/others'
import { driving, Friends } from './friends'

const here = (account: number, x: number): Present => ({
  account,
  name: `P${account}`,
  look: lookOf(account),
  x,
  y: 0,
})

/** A server that keeps a list. */
function serve(kept: number[]) {
  const asked: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, { method }: RequestInit) => {
      asked.push(`${method} ${path}`)
      const id = Number(path.split('/')[3])
      if (method === 'PUT') kept.push(id)
      if (method === 'DELETE') kept.splice(kept.indexOf(id), 1)
      return method === 'GET'
        ? Response.json(
            kept.map((account) => ({ account, name: `P${account}` })),
          )
        : new Response(null, { status: 204 })
    }),
  )
  return asked
}

afterEach(() => vi.unstubAllGlobals())

test('friends who are here come first, the nearest at the top', async () => {
  serve([2, 3, 4])
  const friends = new Friends()
  await friends.load()
  const rows = friends.rows([here(3, 50), here(5, 1), here(2, 10)], {
    x: 0,
    y: 0,
  })
  expect(rows.map(({ account }) => account)).toEqual([2, 3, 4, 5])
  expect(rows.map(({ friend }) => friend)).toEqual([true, true, true, false])
  expect(rows.map((row) => !!row.here)).toEqual([true, true, false, true])
})

test('only friends both ways read along', async () => {
  vi.stubGlobal('fetch', async () =>
    Response.json([
      { account: 2, name: 'P2', mutual: true },
      { account: 3, name: 'P3', mutual: false },
      { account: 4, name: 'P4', mutual: true },
    ]),
  )
  const friends = new Friends()
  await friends.load()
  expect(friends.circle([here(5, 1), here(3, 1), here(2, 1)])).toEqual({
    here: ['P2'],
    waiting: ['P3'],
  })
})

test('the server keeps who is added and taken off', async () => {
  const asked = serve([]),
    friends = new Friends()
  await friends.add(7)
  expect(friends.has(7)).toBe(true)
  await friends.remove(7)
  expect(friends.has(7)).toBe(false)
  expect(friends.has(undefined)).toBe(false)
  expect(asked).toEqual([
    'PUT /api/friends/7',
    'GET /api/friends',
    'DELETE /api/friends/7',
    'GET /api/friends',
  ])
})

test('there are words for whatever somebody drives', () => {
  expect(driving('tractor')).toBe('fährt Traktor')
  expect(driving('estate')).toBe('fährt Auto')
  expect(driving('rescueHelicopter')).toBe('fliegt Hubschrauber')
})
