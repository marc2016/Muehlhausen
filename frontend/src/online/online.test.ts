import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { session } from '../account/account'
import { P } from '../map/art'
import { height, jumping } from '../map/player'
import { Connection } from './connection'
import { notice } from './notice'
import { lookOf, Others } from './others'

vi.mock('./notice', () => ({ notice: vi.fn() }))

class FakeSocket {
  static readonly OPEN = 1
  static all: FakeSocket[] = []
  readyState = 0
  sent: unknown[] = []
  readonly url: string
  onmessage?: (event: { data: string }) => void
  onclose?: (event: { code: number }) => void

  constructor(url: URL) {
    this.url = url.href
    FakeSocket.all.push(this)
  }
  send(text: string) {
    this.sent.push(JSON.parse(text))
  }
  close(code = 1006) {
    this.readyState = 3
    this.onclose?.({ code })
  }
  hear(message: unknown) {
    this.readyState = 1
    this.onmessage!({ data: JSON.stringify(message) })
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  FakeSocket.all = []
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('location', { href: 'https://example.org/' })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const at = (x: number) => ({ x, y: 5, side: 0 as const })

test('goes on alone where the browser forbids the connection', () => {
  vi.stubGlobal(
    'WebSocket',
    class {
      constructor() {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      }
    },
  )
  const connection = new Connection(vi.fn(), vi.fn())
  connection.send(at(1))
  connection.close()
})

test('sends where the player is, but not too often and only news', () => {
  const connection = new Connection(vi.fn(), vi.fn())
  const [socket] = FakeSocket.all
  expect(socket.url).toBe('wss://example.org/api/play')
  connection.send(at(1))
  socket.hear({ type: 'welcome', id: 7 })
  connection.send(at(1.04))
  connection.send(at(2))
  vi.advanceTimersByTime(100)
  connection.send(at(3))
  vi.advanceTimersByTime(100)
  connection.send(at(3))
  expect(socket.sent).toEqual([
    { type: 'move', ...at(1) },
    { type: 'move', ...at(3) },
  ])
})

test('passes on the time in the village', () => {
  const time = vi.fn(),
    news = { type: 'time', now: 1, clock: { season: 'winter' } }
  new Connection(vi.fn(), vi.fn(), time)
  FakeSocket.all[0].hear(news)
  expect(time).toHaveBeenCalledExactlyOnceWith(news)
})

test('passes on the players and ignores messages it does not know', () => {
  const listen = vi.fn()
  new Connection(listen, vi.fn())
  const [socket] = FakeSocket.all,
    players = [{ id: 7, ...at(1) }]
  socket.hear({ type: 'welcome', id: 7 })
  socket.hear({ type: 'weather' })
  socket.hear({ type: 'players', players })
  expect(listen.mock.calls).toEqual([[players, 7]])
})

test('passes on the chat, and says whether a message could go', () => {
  const connection = new Connection(vi.fn(), vi.fn()),
    heard = (connection.onChat = vi.fn()),
    [socket] = FakeSocket.all,
    gifts = (connection.onGifts = vi.fn()),
    said = { type: 'said', account: 3, name: 'Anna', text: 'Hallo' }
  expect(connection.say('all', 'zu früh')).toBe(false)
  socket.hear({ type: 'welcome', id: 7 })
  expect(connection.say('all', 'Moin')).toBe(true)
  expect(connection.say('friends', 'psst')).toBe(true)
  expect(socket.sent).toEqual([
    { type: 'say', text: 'Moin' },
    { type: 'tell', text: 'psst' },
  ])
  socket.hear(said)
  socket.hear({ type: 'time' })
  socket.hear({ type: 'gifts', gifts: 50 })
  expect(heard).toHaveBeenCalledExactlyOnceWith(said)
  expect(gifts).toHaveBeenCalledExactlyOnceWith(50)
  socket.hear({ ...said, type: 'told' })
  expect(heard).toHaveBeenLastCalledWith({ ...said, type: 'told' })
})

test('comes back after the server was gone and says again where it is', () => {
  const listen = vi.fn()
  const connection = new Connection(listen, vi.fn())
  FakeSocket.all[0].hear({ type: 'welcome', id: 7 })
  connection.send(at(1))
  FakeSocket.all[0].close()
  expect(listen).toHaveBeenLastCalledWith(null, null)
  vi.advanceTimersByTime(1000)
  expect(FakeSocket.all).toHaveLength(2)
  // Not reachable yet: the next try takes longer.
  FakeSocket.all[1].close()
  vi.advanceTimersByTime(1999)
  expect(FakeSocket.all).toHaveLength(2)
  vi.advanceTimersByTime(1)
  FakeSocket.all[2].hear({ type: 'welcome', id: 9 })
  connection.send(at(1))
  expect(FakeSocket.all[2].sent).toEqual([{ type: 'move', ...at(1) }])
})

test('stays closed once the map is left', () => {
  const connection = new Connection(vi.fn(), vi.fn())
  connection.close()
  vi.advanceTimersByTime(60_000)
  expect(FakeSocket.all).toHaveLength(1)
})

test('whoever is sent away does not come back on their own', () => {
  const signedOut = vi.fn()
  new Connection(vi.fn(), signedOut)
  FakeSocket.all[0].close(4001)
  vi.advanceTimersByTime(60_000)
  expect(FakeSocket.all).toHaveLength(1)
  expect(signedOut).toHaveBeenCalledOnce()
})

test('a connection that falls silent is lost, and comes back', () => {
  const listen = vi.fn()
  new Connection(listen, vi.fn())
  const [socket] = FakeSocket.all
  socket.hear({ type: 'welcome', id: 7 })
  socket.hear({ type: 'players', players: [{ id: 7, ...at(1) }] })
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(20_000)
    socket.hear({ type: 'time' })
  }
  vi.advanceTimersByTime(44_000)
  expect(listen).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(1000)
  expect(listen).toHaveBeenCalledTimes(2)
  expect(listen).toHaveBeenLastCalledWith(null, null)
  expect(socket.readyState).toBe(3)
  vi.advanceTimersByTime(1000)
  expect(FakeSocket.all).toHaveLength(2)
  // A late word from the old one changes nothing.
  socket.hear({ type: 'players', players: [] })
  expect(listen).toHaveBeenCalledTimes(2)
})

test('says that the village is full, and tries again', () => {
  new Connection(vi.fn(), vi.fn())
  FakeSocket.all[0].close(4000)
  expect(notice).toHaveBeenLastCalledWith(expect.stringContaining('voll'))
  vi.advanceTimersByTime(1000)
  FakeSocket.all[1].hear({ type: 'welcome', id: 7 })
  expect(notice).toHaveBeenLastCalledWith(null)
})

test.each([
  ['answers', 1],
  ['is away', 0],
])('the connection fails twice and the server %s', async (state, times) => {
  vi.mocked(notice).mockClear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      state === 'answers'
        ? Response.json({ name: 'Mühlhausen' })
        : new Response(null, { status: 502 }),
    ),
  )
  new Connection(vi.fn(), vi.fn())
  FakeSocket.all[0].close()
  await vi.advanceTimersByTimeAsync(1000)
  expect(notice).not.toHaveBeenCalled()
  FakeSocket.all[1].close()
  await vi.advanceTimersByTimeAsync(0)
  expect(notice).toHaveBeenCalledTimes(times)
  if (!times) return
  expect(notice).toHaveBeenLastCalledWith(expect.stringContaining('allein'))
  await vi.advanceTimersByTimeAsync(2000)
  FakeSocket.all[2].hear({ type: 'welcome', id: 7 })
  expect(notice).toHaveBeenLastCalledWith(null)
})

test.each([
  [null, 1],
  [{ id: 7 }, 0],
])(
  'refused at the door: is the player signed in? %j',
  async (account, times) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ account, registration: true })),
    )
    session.account = { id: 7, name: 'Anna', role: 'player', hasAddress: true }
    const signedOut = vi.fn()
    new Connection(vi.fn(), signedOut)
    FakeSocket.all[0].close()
    await vi.advanceTimersByTimeAsync(1000)
    expect(signedOut).toHaveBeenCalledTimes(times)
    expect(FakeSocket.all).toHaveLength(2 - times)
    session.account = null
  },
)

test('others walk evenly between two positions and then stand', () => {
  const others = new Others()
  others.receive(
    [
      { id: 1, ...at(100) },
      { id: 2, ...at(0) },
    ],
    1,
    1000,
  )
  others.receive(
    [
      { id: 1, ...at(100) },
      { id: 2, ...at(8) },
    ],
    1,
    1100,
  )
  expect([...others.at(1150).keys()]).toEqual([2])
  const x = [1150, 1200, 1250, 1300].map((t) => others.at(t).get(2)!.x)
  expect(x).toEqual([0, 4, 8, 8])
  expect(others.at(1210).get(2)!.step).toBe(0)
})

test('after a rest, others do not rush ahead', () => {
  const others = new Others()
  others.receive([{ id: 2, ...at(0) }], 1, 0)
  others.at(5000)
  others.receive([{ id: 2, ...at(8) }], 1, 5000)
  expect(others.at(5050).get(2)!.x).toBe(0)
  expect(others.at(5100).get(2)!.x).toBe(4)
  expect(others.at(5100).get(2)!.step).toBe(0)
})

test('whoever left is gone', () => {
  const others = new Others()
  others.receive([{ id: 2, ...at(0) }], 1, 0)
  others.receive([], 1, 100)
  expect(others.at(200).size).toBe(0)
})

test('others have the names that the server tells', () => {
  const others = new Others()
  others.dress([{ id: 2, name: 'Änne' }, { id: 3 }])
  expect([2, 3, 4].map((id) => others.name(id))).toEqual([
    'Änne',
    undefined,
    undefined,
  ])
  others.dress([{ id: 2, name: 'Anna' }])
  expect(others.name(2)).toBe('Anna')
})

test('everybody else is present once, wherever they went last', () => {
  const others = new Others()
  others.dress([
    { id: 1, account: 10, name: 'Anna' },
    { id: 2, account: 20, name: 'Ben' },
    { id: 3, account: 20, name: 'Ben' },
    { id: 4, account: 10, name: 'Anna' },
    { id: 5 },
  ])
  const all = (x: number) => [1, 2, 3, 4, 5].map((id) => ({ id, ...at(x) }))
  others.receive(all(0), 1, 0)
  others.receive(all(8), 1, 100)
  others.receive([{ id: 2, ...at(8), aboard: 1 }], 1, 200)
  expect(others.present(10)[0].driver).toBe('Anna')
  others.receive(all(8), 1, 300)
  // Neither the player's other device nor whoever has no account.
  expect(others.present(10)).toEqual([
    expect.objectContaining({ account: 20, name: 'Ben', x: 8 }),
  ])
})

test('nobody wears the clothes of the own figure', () => {
  for (let id = 0; id < 60; id++) {
    expect(lookOf(id)).toEqual(lookOf(id))
    expect(lookOf(id).shirt).not.toBe(P.du.shirt)
    expect(lookOf(id).scarf).toBeUndefined()
  }
})

test('others turn the short way round in their vehicle', () => {
  const others = new Others(),
    ride = (angle: number) => ({ vehicle: 3, angle })
  others.receive([{ id: 2, ...at(0), ride: ride(3) }], 1, 1000)
  others.receive([{ id: 2, ...at(8), ride: ride(-3) }], 1, 1100)
  const { angle } = others.at(1200).get(2)!.ride!
  expect(Math.abs(angle)).toBeCloseTo(Math.PI)
  others.receive([{ id: 2, ...at(8) }], 1, 1200)
  expect(others.at(1400).get(2)!.ride).toBeUndefined()
})

test('a car on a tow truck of others goes up evenly', () => {
  const others = new Others(),
    ride = (part: number) => ({
      vehicle: 3,
      angle: 0,
      load: { vehicle: 4, part },
    })
  others.receive([{ id: 2, ...at(0), ride: ride(0.2) }], 1, 1000)
  others.receive([{ id: 2, ...at(0), ride: ride(0.4) }], 1, 1100)
  expect(others.at(1200).get(2)!.ride!.load!.part).toBeCloseTo(0.3)
})

test('others jump once for each jump, however often the server says it', () => {
  const others = new Others(),
    hear = (time: number, jump?: true) =>
      others.receive([{ id: 2, ...at(0), jump }], 1, time)
  hear(0)
  let jumps = 0,
    up = false,
    top = 0
  for (let time = 0; time < 2000; time += 10) {
    if (time % 100 === 0)
      hear(
        time,
        (time >= 200 && time < 600) ||
          (time >= 800 && time < 1200) ||
          undefined,
      )
    const guest = others.at(time).get(2)!
    if (jumping(guest) && !up) jumps++
    up = jumping(guest)
    top = Math.max(top, height(guest))
  }
  expect(jumps).toBe(2)
  expect(top).toBeGreaterThan(9)
  expect(up).toBe(false)
})

test('tells with whom somebody rides along, and hears it', () => {
  const connection = new Connection(vi.fn(), vi.fn()),
    [socket] = FakeSocket.all
  socket.hear({ type: 'welcome', id: 7 })
  connection.send({ ...at(1), aboard: 2 })
  expect(socket.sent).toEqual([{ type: 'move', ...at(1), aboard: 2 }])
  const ride = { vehicle: 3, angle: 0 }
  connection.send({ ...at(1), ride, drives: 'boat' }, true)
  expect(socket.sent[1]).toEqual({
    type: 'move',
    ...at(1),
    ride,
    drives: 'boat',
  })

  const others = new Others()
  others.receive([{ id: 7, ...at(1), aboard: 2 }], 2, 0)
  expect(others.self).toBe(2)
  expect(others.at(200).get(7)!.aboard).toBe(2)
  others.receive([{ id: 7, ...at(1) }], 2, 300)
  expect(others.at(600).get(7)!.aboard).toBeUndefined()
})

test('others move in a room while their place on the map stays', () => {
  const others = new Others(),
    inside = (x: number) => ({ id: 2, ...at(5), inside: { x, y: 60 } })
  others.receive([inside(50)], 1, 1000)
  others.receive([inside(60)], 1, 1100)
  others.at(1190)
  const { x, step, inside: room } = others.at(1200).get(2)!
  expect(x).toBe(5)
  expect(room).toEqual({ x: 55, y: 60 })
  expect(step).toBeGreaterThan(0)
  others.receive([{ id: 2, ...at(5) }], 1, 1200)
  expect(others.at(1400).get(2)!.inside).toBeUndefined()
})

test('passes on kicks in both directions', () => {
  const connection = new Connection(vi.fn(), vi.fn()),
    heard = (connection.onBalls = vi.fn()),
    [socket] = FakeSocket.all,
    kick = { ball: -1, x: 1, y: 2, u: 30, v: 0 }
  connection.kick(kick)
  socket.hear({ type: 'welcome', id: 7 })
  connection.kick(kick)
  expect(socket.sent).toEqual([{ type: 'kick', ...kick }])
  const news = { type: 'balls', balls: [{ ...kick, age: 0, by: 3 }] }
  socket.hear(news)
  expect(heard).toHaveBeenCalledExactlyOnceWith(news, 7)
})
