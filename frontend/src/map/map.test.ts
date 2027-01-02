import type { Surface } from './squares'
import { beforeEach, expect, test } from 'vitest'

import { freeSeat, seatAt, standUp } from './bench'
import { shedFrame } from './houses'
import {
  type Building,
  CHUNK,
  GameMap,
  M,
  type MapImages,
  type World,
} from './map'
import type { Piece } from './paint'
import { Painter } from './painter'
import { type Walker, fits, walk } from './player'
import { findSpots } from '../play/spots'

const SIZE = 32

/** Meadow with a stream from x = 20 to 24, a street across it at y = 8 to 12. */
function meadow(changes: Partial<World> = {}): GameMap {
  const distances = (value: (x: number, y: number) => number[]) => {
    const bytes = value(0, 0).length,
      data = new Uint8ClampedArray(SIZE * SIZE * bytes)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        data.set(
          value(x + 0.5, y + 0.5).map((d) => 128 + d * 20),
          (y * SIZE + x) * bytes,
        )
    return data
  }
  // One height for every four metres: a metre up for each step to the south.
  const n = SIZE / 4 + 1,
    heights = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < n * n; i++) heights[i * 4] = Math.floor(i / n)
  const images: MapImages = {
    land: new Uint8ClampedArray(SIZE * SIZE * 4),
    edges: distances((x, y) => [
      Math.abs(x - 22) - 2,
      Math.abs(y - 10) - 2,
      6,
      0,
    ]),
    walks: distances(() => [6]),
    heights,
  }
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['grass'],
      buildings: [],
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {},
      places: [],
      zebras: [],
      lights: [],
      drains: [],
      goals: [],
      streams: [],
      pitches: [],
      ...changes,
    },
    images,
  )
}

const house: Building = {
  x: 10,
  y: 2,
  w: 6,
  h: 5,
  form: 'haus',
  wall: 'rot',
  roof: 'rot',
  shape: 'gabled',
  ridge: 'side',
  floors: 1,
}

let man: Walker
beforeEach(() => {
  man = { x: 5 * M, y: 5 * M, side: 0, step: 0 }
})

/** Walks for some seconds in the pictures of a running game. */
function go(map: GameMap, dx: number, dy: number, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) walk(map, man, dx, dy, 1 / 60)
}

test('walks over open ground and shows the side it goes to', () => {
  go(meadow(), 1, 0, 1)

  expect(man.x).toBeCloseTo(5 * M + 78)
  expect(man.y).toBe(5 * M)
  expect(man.side).toBe(2)
  walk(meadow(), man, 0, 0, 1 / 60)
  expect(man.step).toBe(0)
})

test('is no faster on a diagonal', () => {
  go(meadow(), 1, 1, 1)

  expect(Math.hypot(man.x - 40, man.y - 40)).toBeCloseTo(78)
})

test('stops in front of a house and slides along its wall', () => {
  const map = meadow({ buildings: [house] })

  go(map, 1, 0, 3)
  expect(man.x).toBeLessThan(10 * M)
  expect(man.x).toBeGreaterThan(9 * M)

  go(map, 1, 1, 1)
  expect(man.y).toBeGreaterThan(6 * M)
})

test.each([
  ['a tree', { things: [['tree', 9, 5] as [string, number, number]] }],
  [
    'a fence',
    {
      barriers: [
        [
          'fence',
          [
            [9, 1],
            [9, 7],
          ],
        ],
      ] as World['barriers'],
    },
  ],
  [
    'a hedge',
    {
      barriers: [
        [
          'hedge',
          [
            [9, 1],
            [9, 7],
          ],
        ],
      ] as World['barriers'],
    },
  ],
])('stops at %s', (_name, changes) => {
  go(meadow(changes), 1, 0, 3)

  expect(man.x).toBeLessThan(9 * M)
})

test('stops at the water, but crosses it on the street', () => {
  go(meadow(), 1, 0, 5)
  expect(man.x).toBeLessThan(20.5 * M)

  man = { x: 5 * M, y: 10 * M, side: 0, step: 0 }
  go(meadow(), 1, 0, 2.5)
  expect(man.x).toBeGreaterThan(24 * M)
})

test('walks into a goal and is stopped by its net', () => {
  // The goal line is at x = 12, the net goes to x = 14.
  const map = meadow({ goals: [[12, 5, 1, 0]] })

  go(map, 1, 0, 3)
  expect(man.x).toBeGreaterThan(12 * M)
  expect(man.x).toBeLessThan(14 * M)

  go(map, 0, 1, 3)
  expect(man.y).toBeLessThan(9 * M)
})

test('knows how far across and down a stream a point lies', () => {
  const map = meadow({
    streams: [
      [
        2,
        [
          [22, 0],
          [22, 32],
        ],
      ],
    ],
  })
  const segs = map.near(
    map.world.streams.map((s) => s[1]),
    0,
    0,
    256,
    256,
    0,
  )

  expect(GameMap.flow(segs, 21 * M, 5 * M)).toEqual([M, 5 * M])
  expect(GameMap.flow(segs, 23 * M, 6 * M)).toEqual([-M, 6 * M])
})

test('draws the current on open water only, not under the street', () => {
  const map = meadow({
      streams: [
        [
          2,
          [
            [22, 0],
            [22, 32],
          ],
        ],
      ],
    }),
    seen: number[][] = []
  for (let i = 0; i < 60; i++)
    map.ripples(i / 3, 0, 0, SIZE * M, SIZE * M, (x, y) => seen.push([x, y]))

  expect(seen.length).toBeGreaterThan(20)
  for (const [x, y] of seen) {
    expect(Math.abs(x / M - 22)).toBeLessThan(2)
    expect(y / M < 8 || y / M > 12).toBe(true)
  }
})

test('has a Christmas tree in its season only', () => {
  const map = meadow({ tree: [6, 12] }),
    lights = () => map.lamps(0, 0, SIZE * M, SIZE * M)
  expect(map.blocked(6 * M, 12 * M - 2)).toBe(false)
  expect(lights()).toHaveLength(0)

  map.setSeason('winter', true)
  expect(map.blocked(6 * M, 12 * M - 2)).toBe(true)
  expect(lights()).toHaveLength(1)

  // Another season keeps what is not mentioned.
  map.setSeason('sommer', false)
  expect(map.blocked(6 * M, 12 * M - 2)).toBe(false)
})

const home = (more: Partial<Building> = {}): Building => ({
  ...house,
  ...{ x: 4, y: 10, w: 10, h: 8, form: 'haus', floors: 1, ridge: 'side' },
  ...more,
})
const allLamps = (map: GameMap) => map.lamps(0, 0, SIZE * M, SIZE * M, true)

test('lights up most homes and some garages at Christmas only', () => {
  // The number of a building decides what it wears.
  const lit = (form: string) =>
    Array.from({ length: 40 }, (_, i) => {
      const far = home({ x: 400 }),
        map = meadow({ buildings: [...Array(i).fill(far), home({ form })] }),
        before = allLamps(map).length
      map.setSeason('winter', true)
      const during = allLamps(map).length
      // Only lanterns and the like stay until the winter is over.
      map.setSeason('winter', false)
      expect(allLamps(map).length).toBeLessThan(before + 9)
      map.setSeason('sommer', false)
      expect(allLamps(map)).toHaveLength(before)
      return during > before + 3
    }).filter(Boolean).length
  expect(lit('haus')).toBeGreaterThan(30)
  expect(lit('garage')).toBeGreaterThan(5)
  expect(lit('garage')).toBeLessThan(30)
})

test('hangs a star on each street lamp at Christmas', () => {
  const map = meadow({ things: [['street_lamp', 3, 9]] })
  expect(allLamps(map)).toHaveLength(2)
  map.setSeason('winter', true)
  expect(allLamps(map)).toHaveLength(3)
})

test('changes a poster only while nobody sees it', () => {
  const lamps: [string, number, number][] = []
  for (let x = 1; x < 31; x += 0.5) lamps.push(['street_lamp', x, 27])
  const map = meadow({ things: lamps }),
    [, x, y] = lamps.find(([, a, b]) => map.posterAt(a, b))!,
    before = map.posterAt(x, y)
  expect(map.posterNear((x + 1) * M, (y + 1) * M)?.name).toBe(before)
  expect(map.posterNear((x + 5) * M, (y + 1) * M)).toBeUndefined()
  map.turnPosters(1, () => true)
  expect(map.posterAt(x, y)).toBe(before)
  map.turnPosters(1, () => false)
  const after = map.posterAt(x, y)
  expect(after).not.toBe(before)
  map.turnPosters(1, () => false)
  expect(map.posterAt(x, y)).toBe(after)
})

test('shows no light of a house that another one hides', () => {
  const alone = meadow({ buildings: [home()] }),
    behind = meadow({
      buildings: [home(), home({ x: 1, w: 16, y: 11, h: 20, floors: 3 })],
    }),
    count = (map: GameMap) => {
      map.setSeason('winter', true)
      // The street in front is lit by the house in front.
      return allLamps(map).filter(({ y }) => y < 18 * M && y > 15 * M).length
    }
  expect(count(alone)).toBeGreaterThan(0)
  expect(count(behind)).toBe(0)
})

test('does not leave the map', () => {
  go(meadow(), -1, -1, 5)

  expect(man.x).toBeGreaterThanOrEqual(0)
  expect(man.y).toBeGreaterThanOrEqual(0)
  expect(fits(meadow(), -1, 40)).toBe(false)
})

test('names the nearest street and the height of the place', () => {
  const map = meadow({
    streets: {
      Mühlenweg: [
        [
          [0, 10],
          [32, 10],
        ],
      ],
    },
  })

  expect(map.street(5 * M, 12 * M)).toBe('Mühlenweg')
  expect(map.street(5 * M, 25 * M)).toBe('')
  expect(map.height(5 * M, 10 * M)).toBeCloseTo(52.5)
})

test('finds the door of a home right in front of the player', () => {
  const x = (10 + 6 * 0.32) * M,
    y = 7 * M + 5,
    map = meadow({ buildings: [house] })

  expect(map.door(x, y)).toEqual({ building: house, id: 0, door: 0 })
  expect(map.door(x + 12, y)).toBeNull()
  expect(map.door(x, y + 8)).toBeNull()
})

test('tells two doors of a house apart', () => {
  const map = meadow({ buildings: [{ ...house, doors: 2 }] })

  expect(map.door(13 * M - 13, 7 * M + 5)?.door).toBe(0)
  expect(map.door(13 * M + 13, 7 * M + 5)?.door).toBe(1)
})

test.each([
  ['a garage', { buildings: [{ ...house, form: 'garage' }] }],
  ['a wing', { buildings: [{ ...house, wing: 1 }] }],
  ['a hidden front', { buildings: [{ ...house, door: [] }] }],
  [
    'a public building',
    { buildings: [house], places: [{ name: 'Feuerwehr', x: 13, y: 8 }] },
  ],
])('keeps %s closed', (_name, changes) => {
  const map = meadow(changes)

  for (let x = 9 * M; x < 17 * M; x++) expect(map.door(x, 7 * M + 5)).toBeNull()
})

test('garages one behind the other join their roofs', () => {
  const garage = { ...house, form: 'garage', w: 6, h: 3 },
    behind = { ...garage, y: 2 },
    front = { ...garage, y: 5 },
    aside = { ...garage, x: 20, y: 2 }
  meadow({ buildings: [behind, front, aside] })

  const top = (b: Building) => {
    const { wh, D } = shedFrame(b)
    return (b.y + b.h) * M - wh - D
  }
  expect([behind.rear, front.rear, aside.rear]).toEqual([true, false, false])
  // The roof behind ends where the roof in front begins, and starts where it did.
  expect((behind.y + behind.h) * M - shedFrame(behind).wh).toBe(top(front))
  expect(top(behind)).toBe(top(aside))
})

test('things lie beside the street, where the player can go', () => {
  const map = meadow({
    streets: {
      Dorfstraße: [
        [
          [0, 10],
          [32, 10],
        ],
      ],
    },
  })
  const spots = findSpots(map)

  expect(spots.length).toBeGreaterThan(0)
  expect(findSpots(map)).toEqual(spots)
  for (const { x, y } of spots) {
    expect(fits(map, x, y)).toBe(true)
    expect(map.edge(1, x, y)).toBeGreaterThan(0)
  }
})

test('two can sit on a bench, and nobody walks onto it', () => {
  const map = meadow({ things: [['bench', 10, 20.3]] }),
    [left, right] = map.seats
  expect(map.seats).toHaveLength(2)
  for (const { x, y } of map.seats) expect(fits(map, x, y)).toBe(false)
  man = { x: 9 * M, y: 22 * M, side: 3, step: 0 }
  expect(freeSeat(map.seats, man, [])).toEqual(left)
  expect(freeSeat(map.seats, man, [left])).toEqual(right)
  expect(freeSeat(map.seats, man, [left, right])).toBeUndefined()
  expect(freeSeat(map.seats, { x: 40, y: 40 }, [])).toBeUndefined()
  for (let i = 0; i < 60; i++) walk(map, man, 0, -1, 1 / 60)
  expect(seatAt(map.seats, man.x, man.y)).toBeUndefined()
})

test.each([
  ['west', 'left', -1],
  ['east', 'right', 1],
] as const)(
  'on a bench that faces the %s two look to the %s',
  (way, looks, on) => {
    const map = meadow({ things: [['bench', 10, 20.3, way]] })
    expect(map.seats).toHaveLength(2)
    for (const seat of map.seats) {
      expect(seat.looks).toBe(looks)
      expect(fits(map, seat.x, seat.y)).toBe(false)
      // They get up towards the side that they look to.
      const up = standUp(map, seat)
      expect((up.x - seat.x) * on).toBeGreaterThan(0)
      expect(up.y).toBe(seat.y)
      expect(freeSeat(map.seats, up, [])).toEqual(seat)
    }
  },
)

test('whoever gets up stands in front of the bench, or where there is room', () => {
  const bench: World['things'] = [['bench', 10, 20.3]],
    open = meadow({ things: bench }),
    [seat] = open.seats
  const up = standUp(open, seat)
  expect(up.x).toBe(seat.x)
  expect(up.y).toBeGreaterThan(seat.y)
  expect(fits(open, up.x, up.y)).toBe(true)
  const narrow = meadow({
      things: bench,
      buildings: [{ ...house, x: 5, y: 21, w: 10, h: 5 }],
    }),
    aside = standUp(narrow, seat)
  expect(fits(narrow, aside.x, aside.y)).toBe(true)
  expect(freeSeat(narrow.seats, aside, [])).toBeDefined()
})

test('covers what stands behind a house only with the part in front of it', () => {
  const map = meadow({ buildings: [house] }),
    at = (y: number) =>
      map.covers(
        [{ x: 12 * M, y: y * M - 20, w: 12, h: 20, base: y * M }],
        4,
        Infinity,
      ),
    [front] = at(house.y + 2)

  expect(front.base).toBeGreaterThan((house.y + 2) * M)
  expect(front.over!.w).toBeLessThan(house.w * M)
  // In front of the house nothing hides them.
  expect(at(house.y + house.h + 2)).toHaveLength(0)
})

test('what hides somebody is remembered only as long as it looks the same', () => {
  const map = meadow({ buildings: [house] }),
    ask = () =>
      map.covers(
        [
          {
            x: 12 * M,
            y: (house.y + 2) * M - 20,
            w: 12,
            h: 20,
            base: (house.y + 2) * M,
          },
        ],
        4,
        Infinity,
      )[0],
    first = ask()
  expect(ask().c).toBe(first.c)
  expect(ask().over).toEqual(first.over)
  map.repainted(new Map([[0, 'blau']]))
  expect(ask().c).not.toBe(first.c)
})

test('what changes by itself is found in every part of the map', () => {
  const things: World['things'] = [
      ['traffic_light', 10, 12],
      ['traffic_light', 30, 33],
      ['traffic_light', 12, 40],
      ['tree', 14, 14],
    ],
    map = meadow({ things }),
    lively = (x: number, y: number, w: number, h: number) =>
      map.lively(x * M, y * M, w * M, h * M, 4, Infinity).length
  expect(lively(0, 0, 48, 48)).toBe(3)
  expect(lively(5, 5, 10, 10)).toBe(1)
  // Its foot is below the view, and its top reaches into it.
  expect(lively(25, 20, 10, 12)).toBe(1)
  expect(lively(19, 0, 4, 48)).toBe(0)
})

test('without workers the pieces are drawn one by one', () => {
  const map = meadow({ buildings: [house] }),
    painter = new Painter(map, map.world, {} as Surface, false),
    pieces: Piece[] = [
      { layer: 'ground', u: 0, v: 0, coarse: 1 },
      { layer: 'standing', u: 0, v: 0, coarse: 4 },
    ]
  painter.want(pieces)
  expect(pieces.map((p) => !!painter.get(p))).toEqual([true, false])
  painter.want(pieces.slice(1))
  const [ground, standing] = pieces.map((p) => painter.get(p)!)
  expect(ground.w).toBe(CHUNK)
  expect(standing.w).toBe(CHUNK * 2)
  expect(painter.bytes).toBeGreaterThan(0)

  // At night the windows are lit, so the houses are drawn again, the ground is not.
  painter.wear({
    season: map.season,
    advent: map.advent,
    thaw: false,
    lit: true,
  })
  expect(pieces.map((p) => !!painter.get(p))).toEqual([true, false])
})

test('a felled tree leaves the pieces that show it, and only those', () => {
  const map = meadow({ things: [['tree', 9, 25] as [string, number, number]] }),
    painter = new Painter(map, map.world, {} as Surface, false),
    at = (layer: Piece['layer'], u: number): Piece => ({
      layer,
      u,
      v: 0,
      coarse: 4,
    }),
    ink = (piece: Piece) => {
      painter.want([piece])
      const c = painter.get(piece)!
      return c
        .getContext('2d')!
        .getImageData(0, 0, c.width, c.height)
        .data.filter((value, i) => i % 4 === 3 && value).length
    },
    tree = ink(at('standing', 0))
  ink(at('ground', 5))
  const stages = new Map([['9,25', 'stump' as const]])
  painter.regrow(stages, map.setStages(stages))

  expect(painter.get(at('standing', 0))).toBeUndefined()
  expect(painter.get(at('ground', 5))).toBeDefined()
  expect(ink(at('standing', 0))).toBeLessThan(tree / 2)
})

test('the picture of a large building comes from a helper', () => {
  const hall = home({ x: 2, y: 4, w: 20, h: 12, form: 'halle' }),
    seen = (map: GameMap, coarse = 1) =>
      map.view(0, 0, SIZE * M, SIZE * M, coarse).find((item) => 'b' in item.id)!
  // Nobody helps: the map draws it itself, as small houses always.
  const alone = meadow({ buildings: [hall] })
  alone.far = () => false
  expect(seen(alone).late).toBeFalsy()
  expect(seen(alone).c.w).toBeGreaterThan(20 * M)
  const small = meadow({ buildings: [home()] })
  small.far = () => true
  expect(seen(small).late).toBeFalsy()

  const map = meadow({ buildings: [hall] }),
    asked: [number, number][] = []
  map.far = (i, coarse) => !!asked.push([i, coarse])
  expect(seen(map).late).toBe(true)
  // Before it comes into view it is asked for as well, for the view in use.
  map.prepare(0, 0, SIZE * M, SIZE * M, 2)
  expect(asked).toEqual([
    [0, 1],
    [0, 2],
  ])
  const { c, ov } = alone.building(hall, 0)
  map.keepBuilding(0, 1, { c, ov })
  expect(seen(map).late).toBeFalsy()
  expect(seen(map).c).toBe(c)
  expect(asked).toHaveLength(2)
  // Other looks need another picture.
  map.setSeason('winter')
  expect(seen(map).late).toBe(true)
})

test('bushes west of the origin flower like all others', () => {
  const map = meadow()
  for (let x = -8; x < 8; x++)
    expect(map.thing('bush', x, 0), `x ${x}`).toBeTruthy()
})
