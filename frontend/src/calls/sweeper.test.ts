import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { beforeEach, expect, test, vi } from 'vitest'

import type { Gully } from '../map/gullies'
import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { Fleet } from '../vehicles/fleet'
import { Traffic } from '../vehicles/traffic'
import { NEAR, SweeperCall } from './sweeper'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  }),
  net = corners(map)

/** The real village with one blocked gully and the player beside it. */
function village(x: number, y: number) {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    traffic = new Traffic(map, fleet, net, vi.fn(), () => 0.4),
    gully: Gully = { id: 7, since: 0, x: x * M, y: y * M },
    man = { x: gully.x + 12 * M, y: gully.y + 14 * M },
    blocked = new Set([7]),
    freed: number[] = [],
    thank = vi.fn(),
    say = vi.fn()
  let time = 0
  const call = new SweeperCall({
      fleet,
      traffic,
      gullies: {
        nearest: () => (blocked.has(7) ? gully : null),
        isBlocked: (id) => blocked.has(id),
        clear: (id) => blocked.delete(id),
      },
      freed: (id) => freed.includes(id),
      thank,
      say,
      now: () => time,
      random: () => 0.4,
    }),
    view = () => ({ x: man.x - 130, y: man.y - 220, w: 260, h: 440 }),
    run = (seconds: number, until: () => boolean = () => false) => {
      for (let t = 0; t < seconds && !until(); t += 1 / 30) {
        time += 1 / 30
        vi.advanceTimersByTime(1000 / 30)
        fleet.tick(1 / 30)
        traffic.update(1 / 30, man, [], view(), 0)
        call.update(man, view())
      }
    }
  run(0.1)
  return { fleet, traffic, call, man, gully, blocked, freed, thank, say, run }
}

beforeEach(() => {
  // Traffic lights go by the clock.
  vi.useFakeTimers({ now: 0, toFake: ['Date', 'performance'] })
  return () => vi.useRealTimers()
})

/** Streets, dead ends, and one where it has to come from the other side. */
const places = [
  [940.5, 581.3],
  [1298.2, 584.6],
  [601.1, 1290.4],
  [353.5, 949.2],
].map(([a, b]) => {
  const far = ([x, y]: readonly number[]) => Math.hypot(x - a, y - b)
  return world.drains.reduce((p, q) => (far(q) < far(p) ? q : p))
})

test.each(places.map(([x, y]) => [x, y]))(
  'the sweeper frees the gully at %f, %f',
  (x, y) => {
    const { call, run, gully, thank, blocked } = village(x, y)
    expect(call.report()).toBe(true)
    run(150, () => call.current?.phase === 'works')
    expect(call.current?.phase).toBe('works')
    const v = call.vehicle!
    expect(Math.hypot(v.x - gully.x, v.y - gully.y) / M).toBeLessThan(5)
    run(6)
    expect(blocked.size).toBe(0)
    expect(thank).toHaveBeenCalledTimes(1)
    expect(call.current).toBeNull()
  },
)

const [x, y] = places[0]

test('only a gully nearby can be reported, and only one at a time', () => {
  const { call, man, run, gully } = village(x, y)
  expect(call.offer().near).toBe(true)
  man.x = gully.x + NEAR + 5 * M
  run(0.1)
  expect(call.offer()).toMatchObject({ gully, near: false })
  expect(call.report()).toBe(false)
  Object.assign(man, { x: gully.x + 12 * M })
  run(0.1)
  expect(call.report()).toBe(true)
  expect(call.report()).toBe(false)
})

test('whoever calls it off gets nothing', () => {
  const { call, run, thank, blocked, fleet } = village(x, y)
  call.report()
  run(8.5)
  expect(call.vehicle).not.toBeNull()
  expect(call.cancel()).toBe(true)
  run(40)
  expect(call.current).toBeNull()
  expect(fleet.hired.size).toBe(0)
  expect(blocked.size).toBe(1)
  expect(thank).not.toHaveBeenCalled()
})

test('it pays if the sweeper on its round was faster, but not for an own gully', () => {
  const one = village(x, y)
  one.call.report()
  one.blocked.clear()
  one.run(0.1)
  expect(one.thank).toHaveBeenCalledWith(7)
  const two = village(x, y)
  two.call.report()
  two.blocked.clear()
  two.freed.push(7)
  two.run(0.1)
  expect(two.thank).not.toHaveBeenCalled()
  expect(two.call.current).toBeNull()
})

test('the sweeper drives on and can be called again', () => {
  const { call, run, fleet, traffic, man, gully, blocked } = village(x, y)
  call.report()
  run(150, () => call.current === null)
  expect(traffic.cars).toHaveLength(1)
  // The player goes away, and it gets back to its place.
  Object.assign(man, { x: 190 * M, y: 860 * M })
  run(5)
  expect(fleet.hired.size).toBe(0)
  Object.assign(man, { x: gully.x, y: gully.y })
  run(0.1)
  blocked.add(7)
  expect(call.report()).toBe(true)
})
