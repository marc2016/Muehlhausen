import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { session } from '../account/account'
import { P } from '../map/art'
import { Others } from '../online/others'
import { ALL, lookFrom, PARTS, randomAvatar, readAvatar, USUAL } from './avatar'
import { dress, own, saveAvatar, undress } from './own'

let stored: Map<string, string>
beforeEach(() => {
  stored = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  session.account = { id: 7, name: 'Anna', role: 'player', hasAddress: true }
})
afterEach(() => {
  vi.unstubAllGlobals()
  session.account = null
})

const answer = (status: number, body?: object) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () => new Response(body ? JSON.stringify(body) : null, { status }),
    ),
  )

test('the usual avatar is the usual figure', () => {
  expect(lookFrom(USUAL)).toEqual(P.du)
})

test('what the game does not know becomes the usual', () => {
  expect(
    readAvatar({ skin: 3, hair: 99, cut: -1, top: 1.5, wings: 4 }),
  ).toEqual({ ...USUAL, skin: 3 })
  for (const none of [null, undefined, 5, 'x', [1]])
    expect(readAvatar(none)).toBeNull()
})

test('every choice and every random avatar can be read again', () => {
  for (const part of ALL)
    for (let n = 0; n < PARTS[part].list.length; n++) {
      const avatar = { ...USUAL, [part]: n }
      expect(readAvatar(avatar)).toEqual(avatar)
      expect(lookFrom(avatar).skin).toMatch(/^#/)
    }
  for (let i = 0; i < 50; i++) {
    const avatar = randomAvatar()
    expect(readAvatar(avatar)).toEqual(avatar)
  }
})

test('an avatar from before the new choices looks as it did', () => {
  const old = { skin: 1, beard: 2, glasses: 1, cut: 3, hair: 4, hat: 2 }
  expect(lookFrom(readAvatar(old)!)).toEqual(lookFrom({ ...USUAL, ...old }))
  const look = lookFrom(readAvatar(old)!)
  for (const added of ['beardHair', 'eyes', 'mark', 'ears', 'whiskers'])
    expect(look).not.toHaveProperty(added)
})

test('a beard has the colour of the hair or its own', () => {
  const beard = PARTS.beard.list.findIndex(([name]) => name === 'Rauschebart')
  expect(lookFrom({ ...USUAL, beard }).beardHair).toBeUndefined()
  expect(lookFrom({ ...USUAL, beard, beardColour: 9 }).beardHair).toBe(
    PARTS.hair.list[8][1],
  )
})

test('only whoever surely has no avatar has to build one', async () => {
  answer(204)
  expect(await dress(true)).toBe(true)
  expect(own.look).toBe(P.du)
  answer(200, { ...USUAL, skin: 4 })
  expect(await dress(true)).toBe(false)
  expect(own.avatar?.skin).toBe(4)
  // The server is away: the browser still knows it.
  answer(502)
  expect(await dress(true)).toBe(false)
  expect(own.avatar?.skin).toBe(4)
  undress()
  expect(await dress(true)).toBe(false)
  expect(own.avatar).toBeNull()
})

test('a refused avatar is not worn', async () => {
  answer(204)
  await dress(true)
  answer(400, { error: 'avatar' })
  await expect(saveAvatar({ ...USUAL, skin: 2 })).rejects.toThrow()
  expect(own.avatar).toBeNull()
})

test('without an account the figure stays in the browser', async () => {
  session.account = null
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  await saveAvatar({ ...USUAL, skin: 2 })
  expect(await dress(false)).toBe(false)
  expect(own.avatar?.skin).toBe(2)
  expect(fetch).not.toHaveBeenCalled()
})

test('others wear what they have built, and a look stays the same object', () => {
  const others = new Others(),
    avatar = { ...USUAL, skin: 4 },
    before = others.look(2)
  others.dress([{ id: 1, avatar }, { id: 2 }])
  const look = others.look(1)
  expect(look).toEqual(lookFrom(avatar))
  expect(others.look(2)).toBe(before)
  others.dress([{ id: 1, avatar: { ...avatar } }])
  expect(others.look(1)).toBe(look)
  others.dress([{ id: 1, avatar: { ...avatar, skin: 5 } }])
  expect(others.look(1).skin).not.toBe(look.skin)
})
