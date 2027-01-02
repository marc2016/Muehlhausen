import { expect, test, vi } from 'vitest'

import type { Spot } from '../map/footway'
import { type GameMap, M } from '../map/map'
import { corners } from '../map/passers'
import { Roads } from '../vehicles/roads'
import { byCar } from './bycar'
import { ErrandWay } from './errand'
import { along, Navigation, type Traveller } from './navigation'
import { onFoot } from './onfoot'
import { placesOf } from './places'
import { marks } from './trail'

const SIZE = 120
/** A square of streets, eight metres wide, and a dead end that leads to the east. */
const LINES = [
  [
    [20, 20],
    [80, 20],
    [80, 80],
    [20, 80],
    [20, 20],
  ],
  [
    [80, 80],
    [110, 80],
  ],
]

/** The distance to the nearest centre line, in units. */
function off(x: number, y: number) {
  let least = Infinity
  for (const line of LINES)
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i],
        u = bx - ax,
        v = by - ay,
        t = Math.max(
          0,
          Math.min(1, ((x / M - ax) * u + (y / M - ay) * v) / (u * u + v * v)),
        )
      least = Math.min(
        least,
        Math.hypot(ax + u * t - x / M, ay + v * t - y / M) * M,
      )
    }
  return least
}

/** Metres that are in `walls` are shut. */
const village = (walls: (x: number, y: number) => boolean = () => false) =>
  ({
    left: 0,
    right: SIZE,
    W: SIZE,
    H: SIZE,
    world: { zebras: [], streets: { Ring: LINES }, buildings: [] },
    edge: (channel: number, x: number, y: number) =>
      channel === 1 ? off(x, y) - 4 * M : 99,
    walk: (x: number, y: number) => off(x, y) - 7 * M,
    swimmable: () => false,
    get forSwimmers() {
      return this
    },
    blocked: (x: number, y: number) =>
      x < 0 ||
      y < 0 ||
      x >= SIZE * M ||
      y >= SIZE * M ||
      walls(Math.floor(x / M), Math.floor(y / M)),
  }) as unknown as GameMap
const at = (x: number, y: number): Spot => ({ x: x * M, y: y * M })

function finish<T>(search: Generator<void, T>): T {
  for (;;) {
    const { done, value } = search.next()
    if (done) return value as T
  }
}
/** Every point of a way, close together. */
const dots = (way: Spot[]) =>
  way.slice(1).flatMap((b, i) =>
    Array.from({ length: 60 }, (_, k) => ({
      x: way[i].x + ((b.x - way[i].x) * k) / 60,
      y: way[i].y + ((b.y - way[i].y) * k) / 60,
    })),
  )

/** Moves somebody along the way until they are there or give up. */
function travel(nav: Navigation, man: Traveller, seconds = 200) {
  for (let t = 0; t < seconds && nav.goal; t += 0.1) {
    nav.update(0.1, man)
    const { ahead } = nav
    if (!nav.route || !ahead) continue
    const long = Math.hypot(ahead.x - man.x, ahead.y - man.y) || 1
    man.u = (ahead.x - man.x) / long
    man.v = (ahead.y - man.y) / long
    man.x += man.u * M
    man.y += man.v * M
  }
}
function guide(map: GameMap) {
  const net = corners(map),
    said: string[] = []
  return {
    said,
    nav: new Navigation(map, new Roads(map, net), net, (text) =>
      said.push(text),
    ),
  }
}

test('on foot a wall is passed through its gap', () => {
  const map = village((x, y) => y === 50 && x !== 70 && x !== 71),
    { way, short } = finish(onFoot(map, at(50, 40), at(50, 60)))
  expect(short).toBe(false)
  expect(way[0]).toEqual(at(50, 40))
  expect(way.at(-1)).toEqual(at(50, 60))
  for (const { x, y } of dots(way)) expect(map.blocked(x, y)).toBe(false)
})

test('the way to a closed garden ends at its fence', () => {
  const closed = (x: number, y: number) =>
      Math.max(Math.abs(x - 50), Math.abs(y - 50)) === 6,
    { way, short } = finish(
      onFoot(village(closed), at(30, 50), at(50.5, 50.5)),
    ),
    end = way.at(-1)!
  expect(short).toBe(true)
  expect(Math.hypot(end.x / M - 50.5, end.y / M - 50.5)).toBeLessThan(11)
})

test('cars keep to the right-hand lane and take the shorter way round', () => {
  const map = village(),
    net = corners(map),
    way = byCar(map, new Roads(map, net), net, at(50, 20), at(80, 50), {
      u: 1,
      v: 0,
    })!
  // To the east the right-hand lane is in the south, to the south in the west.
  expect(way[0].y / M).toBeGreaterThan(20.5)
  expect(way.at(-1)!.x / M).toBeLessThan(79.5)
  expect(Math.abs(way.at(-1)!.y / M - 50)).toBeLessThan(1)
  for (const { x, y } of dots(way)) expect(map.edge(1, x, y)).toBeLessThan(0)
  expect(way.length).toBe(3)
})

test('cars reach a dead end, and turning round costs a detour', () => {
  const map = village(),
    net = corners(map),
    roads = new Roads(map, net),
    end = byCar(map, roads, net, at(50, 80), at(108, 80), { u: 1, v: 0 })!
  expect(end.at(-1)!.x / M).toBeCloseTo(108)
  // Ten metres behind the car it is still better to turn round than to drive round the square.
  const back = byCar(map, roads, net, at(50, 20), at(40, 20), { u: 1, v: 0 })!
  expect(back.length).toBe(2)
  expect(back[1].x).toBeLessThan(back[0].x)
})

test('whoever follows the way arrives, and then it is gone', () => {
  const { nav, said } = guide(village())
  nav.start('Mühle', at(80, 86))
  travel(nav, { ...at(20, 14), means: 'foot', u: 0, v: 0 })
  expect(said).toEqual(['Du bist da: Mühle'])
  expect(nav.goal).toBeNull()
  expect(nav.route).toBeNull()
})

test('a driver walks the rest if the goal is far from the street', () => {
  const { nav, said } = guide(village()),
    man: Traveller = { ...at(30, 20), means: 'car', u: 1, v: 0 }
  nav.start('Teich', at(50, 50))
  travel(nav, man, 30)
  expect(said).toEqual(['Ab hier geht es zu Fuß weiter.'])
  man.means = 'foot'
  travel(nav, man)
  expect(said[1]).toBe('Du bist da: Teich')
})

test('whoever leaves the way gets a new one', () => {
  const { nav } = guide(village()),
    man: Traveller = { ...at(20, 14), means: 'foot', u: 0, v: 0 }
  nav.start('Mühle', at(100, 100))
  for (let i = 0; i < 50; i++) nav.update(0.1, man)
  const first = nav.route
  expect(first).not.toBeNull()
  Object.assign(man, at(50, 50))
  for (let i = 0; i < 50; i++) nav.update(0.1, man)
  expect(nav.route).not.toBe(first)
  const start = along(nav.route!, 0)
  expect(Math.hypot(start.x - man.x, start.y - man.y)).toBeLessThan(M)
})

test('the way follows a goal that moves, until it is gone', () => {
  const { nav, said } = guide(village()),
    man: Traveller = { ...at(20, 20), means: 'foot', u: 0, v: 0 }
  let car: Spot | null = at(80, 20)
  nav.start('Bus', car, () => car)
  for (let i = 0; i < 30; i++) nav.update(0.1, man)
  expect(nav.route!.points.at(-1)!.y / M).toBeLessThan(25)
  car = at(80, 70)
  for (let i = 0; i < 50; i++) nav.update(0.1, man)
  expect(nav.route!.points.at(-1)!.y / M).toBeGreaterThan(65)
  car = null
  for (let i = 0; i < 30; i++) nav.update(0.1, man)
  expect(nav.goal).toBeNull()
  expect(said).toEqual(['Bus ist nicht mehr da.'])
})

test('in the air there is only the direction', () => {
  const { nav, said } = guide(village()),
    man: Traveller = { ...at(20, 20), means: 'air', u: 0, v: 0 }
  nav.start('Mühle', at(100, 20))
  nav.update(0.1, man)
  expect(nav.route).toBeNull()
  expect(nav.left).toBeCloseTo(80)
  man.x = 95 * M
  nav.update(0.1, man)
  expect(said).toEqual(['Du bist da: Mühle'])
})

test('marks lie still on the way ahead, in view only', () => {
  const { nav } = guide(village()),
    man: Traveller = { ...at(20, 50), means: 'car', u: 0, v: -1 }
  nav.start('Mühle', at(80, 50))
  nav.update(0.1, man)
  const route = nav.route!,
    all = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    places = (from: number, view = all) =>
      [...marks(route, from, 0, view)].map(({ x, y }) => `${x},${y}`)
  expect(places(0).length).toBeGreaterThan(20)
  expect(places(0)).toEqual(expect.arrayContaining(places(200)))
  expect(places(200).length).toBeLessThan(places(0).length)
  expect(places(0, { x: 900, y: 900, w: 10, h: 10 })).toEqual([])
})

test('places come from the map, two of a name are told apart', () => {
  const map = {
      advent: false,
      world: {
        buildings: [],
        places: [
          { name: 'Löschgruppe Dorf', x: 5, y: 5 },
          { name: 'Schalthaus Dorf', x: 9, y: 5 },
        ],
        things: [
          ['bus_stop', 10, 10],
          ['bus_stop', 14, 20],
          ['bus_stop', 400, 10],
          ['bus_stop', 200, 10, 'Denkmal'],
          ['bus_stop', 212, 12, 'Denkmal'],
          ['tree', 1, 1],
          ['summit', 50, 60, ['Berg', '90 m']],
        ],
        pitches: [],
        tree: [30, 30],
      },
    } as unknown as GameMap,
    names = () => placesOf(map).map(({ name }) => name)
  expect(names()).toEqual([
    'Berg',
    'Bushaltestelle Ost',
    'Bushaltestelle West',
    'Haltestelle Denkmal',
    'Löschgruppe Dorf',
  ])
  map.advent = true
  expect(names()).toContain('Weihnachtsbaum')
})

test('an errand shows its way until it is delivered, and again after a walk', () => {
  const { nav, said } = guide(village()),
    way = new ErrandWay(nav),
    door = at(80, 40),
    man: Traveller = { ...at(20, 30), means: 'foot', u: 0, v: 0 }
  for (let n = 0; n < 50 && !nav.route; n++) way.update(0.1, man, door)
  expect(nav.route).not.toBeNull()
  travel(nav, man)
  expect(way.update(0.1, man, door)).toBeNull()
  Object.assign(man, at(20, 30))
  expect(way.update(0.1, man, door)).toBe(nav)
  expect(way.update(0.1, man, null)).toBeNull()
  expect(nav.route).toBeNull()
  expect(said).toHaveLength(1)
})

test('a goal that is gone is given up while the way to it is still looked for', () => {
  const { nav, said } = guide(village()),
    man: Traveller = { ...at(20, 20), means: 'foot', u: 0, v: 0 },
    // A device on which the time for a frame is over at once.
    clock = vi.spyOn(performance, 'now')
  let now = 0
  clock.mockImplementation(() => (now += 1000))
  let car: Spot | null = at(80, 20)
  nav.start('Bus', car, () => car)
  nav.update(1, man)
  car = null
  for (let i = 0; i < 3; i++) nav.update(1, man)
  clock.mockRestore()
  expect(nav.goal).toBeNull()
  expect(said).toEqual(['Bus ist nicht mehr da.'])
})

test('nobody is told to walk who can do it from the vehicle', () => {
  const { nav, said } = guide(village())
  nav.start('Müll', at(50, 50), undefined, true)
  travel(nav, { ...at(30, 20), means: 'car', u: 1, v: 0 }, 30)
  expect(said).toEqual([])
})
