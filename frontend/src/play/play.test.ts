import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { type Account, session } from '../account/account'
import { type Game, newGame, readGame } from './game'
import { buy, takeBottle } from './goods'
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

/** A server that keeps one game, like the real one. */
function server() {
  const state = {
    version: 0,
    game: null as Game | null,
    /** The next answers get lost, after the message has arrived. */
    deaf: false,
  }
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    let status = state.game ? 200 : 404
    if (init?.method === 'PUT') {
      const known = Number(new Headers(init.headers).get('Save-Version'))
      status = known === state.version ? 204 : 409
      if (status === 204) {
        state.version++
        state.game = JSON.parse(init.body as string) as Game
      }
    }
    if (state.deaf) throw new TypeError('failed')
    return new Response(
      status === 204 || !state.game ? null : JSON.stringify(state.game),
      { status, headers: { 'Save-Version': `${state.version}` } },
    )
  })
  return state
}

/** Anna's game in a browser with a storage of its own. */
function device() {
  const own = new Map<string, string>()
  let saves: Saves
  const use = () => (stored = own),
    open = async () => {
      use()
      saves = new Saves(ANNA)
      await saves.refresh(true)
    },
    play = (change: (game: Game) => void) => {
      use()
      change(saves.game)
      saves.keep()
    },
    send = async () => {
      use()
      await saves.send(0, true)
    }
  return {
    open,
    play,
    send,
    look: async () => {
      use()
      return saves.refresh()
    },
    game: () => saves.game,
    isSent: () => saves.isSent,
  }
}

test('a tab that was open all the time does not remove what the phone did', async () => {
  const state = server(),
    computer = device(),
    phone = device()
  await computer.open()
  computer.play((game) => {
    game.finds.push(1)
    game.pantry = { milk: 2, fish: 1 }
  })
  await computer.send()

  await phone.open()
  expect(phone.game().finds).toEqual([1])
  phone.play((game) => {
    game.finds.push(2, 3)
    game.errands.done[0]++
    game.pantry!.fish = 3
  })
  await phone.send()

  // Without a look at the server before, as with the next step.
  for (let i = 0; i < 20; i++) computer.play(() => {})
  computer.play((game) => {
    game.finds.push(4)
    game.errands.done[1]++
    game.pantry!.milk = 1
  })
  await computer.send()
  expect(computer.isSent()).toBe(true)
  expect(state.game).toMatchObject({
    finds: [1, 2, 3, 4],
    errands: { done: [1, 1, 0], active: null },
    pantry: { milk: 1, fish: 3 },
  })
  expect(await phone.look()).toBe(true)
  expect(phone.game().finds).toEqual([1, 2, 3, 4])
  expect(phone.isSent()).toBe(true)
  expect(await phone.look()).toBe(false)
})

test('both play at the same time', async () => {
  const state = server(),
    both = [device(), device()]
  for (const one of both) await one.open()
  for (let n = 0; n < 40; n++) {
    both[n % 2].play((game) => {
      game.finds.push(n)
      game.catches = { boot: (game.catches?.boot ?? 0) + 1 }
      game.place = { x: n, y: 0 }
    })
    if (n % 3) await both[n % 2].send()
  }
  for (const one of [...both, both[0]]) await one.send()
  expect(state.game!.finds).toHaveLength(40)
  expect(state.game!.catches).toEqual({ boot: 40 })
  await both[0].look()
  // Each stays where it is.
  expect(both.map((one) => one.game().place!.x)).toEqual([38, 39])
})

test('what arrived without an answer does not count twice', async () => {
  const state = server(),
    computer = device(),
    phone = device()
  await computer.open()
  computer.play((game) => (game.catches = { boot: 1 }))
  await computer.send()
  computer.play((game) => (game.catches = { boot: 2 }))
  state.deaf = true
  // The page is closed.
  await computer.send()
  state.deaf = false

  await phone.open()
  phone.play((game) => {
    game.catches!.boot = 3
    game.place = { x: 9, y: 9 }
  })
  await phone.send()
  await computer.open()
  expect(computer.game()).toMatchObject({
    catches: { boot: 3 },
    place: { x: 9, y: 9 },
  })
  computer.play((game) => (game.catches!.boot = 4))
  await computer.send()
  expect(state.game!.catches).toEqual({ boot: 4 })
})

test('what two devices bought and picked up is paid once', async () => {
  const state = server(),
    both = [device(), device()]
  await both[0].open()
  both[0].play((game) => (game.finds = Array.from({ length: 60 }, (_, n) => n)))
  await both[0].send()
  await both[1].open()
  for (const [i, one] of both.entries()) {
    one.play((game) => {
      expect(buy(game, 'tent')).toBe(true)
      expect(buy(game, i ? 'milk' : 'bread')).toBe(true)
      takeBottle(game, 9, 0)
      takeBottle(game, 9, i + 1)
    })
    await one.send()
  }
  expect(state.game!.shop).toEqual({
    spent: 44,
    gear: ['tent'],
    bottles: 3,
    day: 9,
    taken: [0, 1, 2],
  })
  expect(state.game!.pantry).toEqual({ bread: 1, milk: 1 })
})

test('an errand is not delivered twice', async () => {
  const state = server(),
    computer = device(),
    phone = device()
  await computer.open()
  computer.play((game) => (game.errands.active = 1))
  await computer.send()
  await phone.open()
  phone.play((game) => (game.errands = { done: [0, 1, 0], active: null }))
  await phone.send()
  computer.play((game) => (game.place = { x: 1, y: 1 }))
  await computer.send()
  expect(state.game!.errands).toEqual({ done: [0, 1, 0], active: null })
})

test('a game from before there were versions loses nothing', async () => {
  const state = server(),
    old = { ...newGame(), revision: 7, finds: [1, 2], catches: { boot: 2 } }
  state.version = 1
  state.game = { ...newGame(), revision: 50, finds: [2, 3] }
  stored.set('muehlhausen.game.7', JSON.stringify(old))
  const saves = new Saves(ANNA)
  await saves.refresh(true)
  expect(saves.game.finds).toEqual([2, 3, 1])
  await saves.send(0, true)
  expect(state.game).toMatchObject({ finds: [2, 3, 1], catches: { boot: 2 } })
})

test('after the server went back to a backup, the game brings the rest again', async () => {
  const state = server(),
    computer = device()
  await computer.open()
  computer.play((game) => game.finds.push(1))
  await computer.send()
  const backup = { ...state }
  computer.play((game) => game.finds.push(2))
  await computer.send()
  Object.assign(state, backup)
  await computer.look()
  await computer.send()
  expect(state.game!.finds).toEqual([1, 2])
})

test('an old page keeps what only a newer one knows', async () => {
  const state = server(),
    computer = device()
  await computer.open()
  computer.play((game) => game.finds.push(1))
  await computer.send()
  state.version++
  state.game = { ...state.game!, boat: 'red' } as Game
  computer.play((game) => game.finds.push(2))
  await computer.send()
  expect(state.game).toMatchObject({ boat: 'red', finds: [1, 2] })
})

test.each([
  ['nobody', null],
  ['Ben', BEN],
])('Anna keeps her game when %s is signed in now', async (_, account) => {
  const reload = vi.fn()
  vi.stubGlobal('location', { reload })
  session.account = ANNA
  const fetch = vi.fn(async (url: string, _init?: RequestInit) =>
    url === '/api/save'
      ? new Response(null, { status: 403 })
      : Response.json({ account, registration: true }),
  )
  vi.stubGlobal('fetch', fetch)
  const saves = new Saves(ANNA)
  saves.game.finds.push(1)
  saves.keep()
  expect(await saves.refresh()).toBe(false)
  await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
  await saves.send(0, true)
  for (const [url, init] of fetch.mock.calls)
    if (url === '/api/save')
      expect(init!.headers).toMatchObject({ 'Save-Account': '7' })
  expect(new Saves(BEN).game.finds).toEqual([])
  expect(new Saves(ANNA).game.finds).toEqual([1])
  session.account = null
})

test('two tabs of one browser do not lose what was not sent', () => {
  const news = vi.fn(),
    one = new Saves(ANNA, news),
    two = new Saves(ANNA)
  two.game.finds.push(5)
  two.game.errands.done[2]++
  two.keep()
  one.game.finds.push(6)
  one.keep()
  expect(news).toHaveBeenCalledOnce()
  expect(new Saves(ANNA).game).toMatchObject({
    finds: [6, 5],
    errands: { done: [0, 0, 1] },
  })
})

test('whoever is no longer signed in keeps the game and signs in again', async () => {
  const reload = vi.fn(),
    noted = new Map<string, string>()
  vi.stubGlobal('location', { reload })
  vi.stubGlobal('sessionStorage', {
    setItem: (key: string, value: string) => noted.set(key, value),
  })
  session.account = ANNA
  let account: Account | null = ANNA
  vi.stubGlobal('fetch', async (url: string) =>
    url === '/api/save'
      ? new Response(null, { status: 401 })
      : new Response(JSON.stringify({ account, registration: true })),
  )
  const saves = new Saves(ANNA)
  saves.game.finds.push(1)
  saves.keep()
  await saves.send(0, true)
  await new Promise((done) => setTimeout(done, 20))
  // Only this was refused, so loading the page anew would not help.
  expect(reload).not.toHaveBeenCalled()
  account = null
  await saves.send(0, true)
  await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
  expect(noted.size).toBe(1)
  expect(new Saves(ANNA).game.finds).toEqual([1])
  session.account = null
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

  // Another device saved meanwhile; its finds do not come back.
  const state = server()
  state.version = 4
  state.game = { ...newGame(), revision: 30, finds: [8] }
  await saves.send(0, true)
  expect(state.game.finds).toEqual([2])
  expect(saves.isSent).toBe(true)
  expect(readCode('ABCD')).toBeNull()
})
