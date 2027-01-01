import type { Scene } from 'phaser'
import { expect, test, vi } from 'vitest'

import type { SeasonName } from '../map/art'
import type { GameMap, World } from '../map/map'
import { PEOPLE } from '../map/passers'
import type { Walker } from '../map/player'
import type { TextureStore } from '../map/textures'
import { Marks } from '../marks/marks'
import { ALL, move } from '../play/freight'
import { type Game, newGame, readGame } from '../play/game'
import { lookOf } from '../online/others'
import type { Door } from '../play/spots'
import { GRIPS, heapPicture, pusher, sideOf } from './barrow'
import { Barrows, heapOf, heapPile, heapSort, LOOSE } from './barrows'
import { Fleet } from './fleet'
import { JACK_GRIPS } from './forklift'
import { type KindName, KINDS } from './kinds'
import { type Model } from './model'
import { PILES } from './opentrailer'
import type { Vehicle } from './parked'

const make = (x: number, y: number, kind: KindName = 'barrow'): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  x,
  y,
  angle: 0,
  speed: 0,
  colour: 0,
})

/**
 * A meadow with a wheelbarrow at (600, 600) that points to the east, a street in the
 * south, the door of a cowshed at (1000, 400) and a dung heap at (1400, 400).
 */
function meadow(season: SeasonName = 'sommer') {
  const world = {
      things: [
        ['tree', 150, 150],
        ['straw_bales', 175, 50],
      ],
      buildings: [
        { look: 'cows', x: 120, y: 30, w: 10, h: 20, door: [5] },
        { look: 'dung', x: 170, y: 40, w: 10, h: 10 },
      ],
    } as unknown as World,
    map = {
      world,
      furnished: () => false,
      blocked: () => false,
      ice: () => false,
      onRails: () => false,
      water: () => 99,
      walk: () => 9,
      edge: (_: number, __: number, y: number) => (y > 800 ? -3 : 9),
    } as unknown as GameMap,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, {
      things: [],
      buildings: [],
    } as unknown as World),
    barrow = make(600, 600),
    other = make(600, 700)
  fleet.vehicles.splice(0, Infinity, barrow, other)
  let now = 1000
  const marks = new Marks(undefined, () => now),
    said: string[] = [],
    opened: string[] = [],
    worked = vi.fn<(trade: string) => number>(() => 3),
    thank = vi.fn<(door: Door, words: string) => void>()
  let game: Game = newGame()
  const shovelled = new Set<string>(),
    doors = Array.from({ length: 12 }, (_, i) => ({
      x: 1190 + i,
      y: 1150,
    })) as unknown as Door[],
    create = () =>
      new Barrows({
        map,
        fleet,
        marks,
        doors,
        game: () => game,
        keep: () => {},
        say: (text) => said.push(text),
        sound: () => {},
        season: () => season,
        soft: () => true,
        shovel: (x, y) =>
          !shovelled.has(`${x},${y}`) && !!shovelled.add(`${x},${y}`),
        worked,
        thank,
        open: (carrier) => opened.push(carrier),
      })
  const barrows = create(),
    man: Walker = { x: 575, y: 600, side: 0, step: 0 }
  const wait = (others = new Map()) => {
    for (let i = 0; i < 60; i++) {
      barrows.update(1 / 10, others)
      now += 100
    }
  }
  const labels = () => barrows.deeds(man).map(({ label }) => label)
  const act = (label: string) => {
    const deed = barrows.deeds(man).find((one) => one.label === label)
    expect(deed, `${label} in ${labels().join()}`).toBeDefined()
    deed!.run()
    barrows.update(1 / 60, new Map())
  }
  const at = (x: number, y: number) => Object.assign(barrow, { x, y })
  const names = (v = barrow) => (v.piles ?? []).map((n) => PILES[n])
  return {
    fleet,
    barrow,
    other,
    marks,
    said,
    opened,
    worked,
    thank,
    man,
    barrows,
    create,
    wait,
    labels,
    act,
    at,
    names,
    get game() {
      return game
    },
    set game(next: Game) {
      game = next
    },
  }
}

const seen = ({ length, width, height, at }: Model, part: string) => {
  let n = 0
  for (let x = -length / 2 + 0.25; x < length / 2; x += 0.5)
    for (let y = -width / 2 + 0.25; y < width / 2; y += 0.5)
      for (let z = 0.25; z < height; z += 0.5) if (at(x, y, z) === part) n++
  return n
}

test('each load is seen in both shapes, and all stand on the ground', () => {
  const { model, passenger } = KINDS.barrow.pushed
  for (const wooden of [false, true]) {
    const empty = model([], wooden)
    for (const [n, name] of PILES.entries()) {
      const full = model([n, n, n], wooden)
      let more = 0
      for (let x = -12; x < 16; x += 0.5)
        for (let y = -7; y < 7; y += 0.5)
          for (let z = 8.25; z < 24; z += 0.5)
            if (!empty.at(x, y, z) && full.at(x, y, z)) more++
      expect(more, name).toBeGreaterThan(60)
    }
    expect(seen(empty, 'skin')).toBe(0)
    expect(seen(empty, 'tub')).toBeGreaterThan(100)
  }
  expect(passenger(false).figure).toBeDefined()
})

test('the figure looks where it walks', () => {
  expect([0, 8, 16, 24].map(sideOf)).toEqual([2, 0, 1, 3])
})

test('a heap says what it is and how much', () => {
  for (const what of [...LOOSE, ...ALL])
    for (const count of [1, 12]) {
      const sort = heapSort(what, count)
      expect(heapOf(sort)).toEqual({ what, count })
      // The server takes no more.
      expect(sort).toBeLessThan(2000)
      expect(heapPicture(heapPile(what), count).h).toBeGreaterThan(10)
    }
  expect(heapOf(1999)).toBeNull()
  expect(heapOf(0)).toBeNull()
})

test('things from the bag lie in it, are tipped out and picked up again', () => {
  const { game, fleet, barrow, man, marks, act, labels, wait, names, opened } =
    meadow()
  game.camp = { ...game.camp, wood: 5 } as Game['camp']
  game.pantry = { apples: 3 } as Game['pantry']
  expect(labels()).toEqual(['Beladen'])
  act('Beladen')
  expect(opened).toEqual(['barrow'])
  move(game, 'barrow', 'wood', 5, true)
  move(game, 'barrow', 'apples', 3, true)
  wait()
  expect(names()).toContain('wood')
  expect(names()).toContain('red')

  fleet.enter(barrow)
  expect(labels()).toEqual(['Beladen', 'Auskippen'])
  act('Auskippen')
  wait()
  const heaps = marks.all().filter(({ kind }) => kind === 'heap')
  expect(heaps.map(({ sort }) => heapOf(sort))).toEqual(
    expect.arrayContaining([
      { what: 'wood', count: 5 },
      { what: 'apples', count: 3 },
    ]),
  )
  expect(names()).toEqual([])
  expect(labels()).not.toContain('Auskippen')

  // Into the wheelbarrow again, and the other one into the bag.
  act('Aufladen')
  fleet.driven = null
  Object.assign(man, heaps[1])
  Object.assign(barrow, { x: 2000 })
  wait()
  const left = marks.all().filter(({ kind }) => kind === 'heap')
  expect(left).toHaveLength(1)
  Object.assign(man, { x: left[0].x, y: left[0].y })
  act('Einsammeln')
  expect(marks.all().filter(({ kind }) => kind === 'heap')).toEqual([])
  const total = (game.camp?.wood ?? 0) + (game.freight?.barrow?.wood ?? 0) * 1
  expect(total).toBe(5)
  expect((game.pantry?.apples ?? 0) + (game.freight?.barrow?.apples ?? 0)).toBe(
    3,
  )
})

test('nothing is tipped out on a street', () => {
  const { game, fleet, barrow, marks, act, at, wait, said } = meadow()
  act('Beladen')
  game.camp = { ...game.camp, wood: 2 } as Game['camp']
  move(game, 'barrow', 'wood', 2, true)
  fleet.enter(barrow)
  at(600, 900)
  act('Auskippen')
  wait()
  expect(marks.all()).toEqual([])
  expect(said.at(-1)).toContain('nicht auskippen')
  expect(game.freight?.barrow?.wood).toBe(2)
})

test('the load is kept and lies in the next wheelbarrow', () => {
  const { game, fleet, other, wait, names } = meadow()
  game.freight = { barrow: { wood: 2 } }
  wait()
  expect(names(other)).toEqual([])
  fleet.enter(other)
  wait()
  expect(names(other)[0]).toBe('wood')
  expect(readGame(JSON.parse(JSON.stringify(game)))?.freight).toEqual({
    barrow: { wood: 2 },
  })
})

test('others see what lies in it, and nobody takes that', () => {
  const { barrows, fleet, barrow, wait, names, labels } = meadow(),
    wood = PILES.indexOf('wood')
  wait(new Map([[7, { freight: { loads: [{ trailer: 0, piles: [wood] }] } }]]))
  expect(names()).toEqual(['wood'])
  expect(labels()).toEqual([])
  fleet.enter(barrow)
  expect(labels()).toEqual([])
  expect(barrows.news).toEqual([])
})

test('dung goes to the dung heap and straw to the cows, for three Taler a load', () => {
  const { fleet, barrow, marks, at, act, worked, names, game } = meadow()
  fleet.enter(barrow)
  at(990, 410)
  act('Mist aufladen')
  expect(names()).toEqual(['dung', 'dung', 'dung', 'dung'])
  at(1380, 410)
  act('Auskippen')
  expect(worked).toHaveBeenCalledExactlyOnceWith('barrow')
  act('Stroh aufladen')
  at(990, 410)
  act('Auskippen')
  expect(worked).toHaveBeenCalledTimes(2)
  expect(marks.all()).toEqual([])
  expect(names()).toEqual([])
  expect(game.freight).toBeUndefined()
})

test('leaves lie in gardens in autumn only and are paid for away from the houses', () => {
  expect(meadow().barrows.garden).toEqual([])
  const { fleet, barrow, barrows, marks, at, act, worked, thank, names } =
      meadow('herbst'),
    [heap] = barrows.garden
  expect(heap).toBeDefined()
  fleet.enter(barrow)
  at(heap.x - 15, heap.y)
  act('Laub aufladen')
  expect(names()).toEqual(['leaves', 'leaves'])
  expect(barrows.garden).not.toContain(heap)
  at(400, 300)
  act('Auskippen')
  expect(worked).toHaveBeenCalledTimes(1)
  expect(thank).toHaveBeenCalledTimes(1)
  // Nobody is paid twice for the same leaves.
  act('Laub aufladen')
  act('Auskippen')
  expect(worked).toHaveBeenCalledTimes(1)
  expect(marks.all().filter(({ kind }) => kind === 'heap')).toHaveLength(1)
})

test('four loads of the shovel fill it with snow for a snowman', () => {
  const { fleet, barrow, barrows, at, act, names, labels } = meadow('winter')
  fleet.enter(barrow)
  expect(labels()).toEqual(['Beladen'])
  for (let i = 0; i < 4; i++) {
    at(600 + i * 20, 900)
    act('Schnee aufladen')
  }
  expect(names()).toHaveLength(4)
  expect(labels()).toEqual(['Auskippen'])
  at(600, 600)
  act('Auskippen')
  expect(barrows.snow).toHaveLength(4)
})

test('somebody sits down only in an empty one, which is then slower', () => {
  const { fleet, barrow } = meadow(),
    go = () => {
      for (let i = 0; i < 60; i++) fleet.drive(1, 0, 1 / 60)
      return barrow.speed
    }
  fleet.enter(barrow)
  const fast = go()
  expect(fast).toBeGreaterThan(50)
  barrow.piles = [1, 1, 1, 1]
  expect(go()).toBeLessThan(fast * 0.8)
})

test('another player sits down in it only when it is empty', () => {
  const { fleet, barrow, man } = meadow(),
    guest = {
      ...man,
      x: 600,
      y: 600,
      ride: { vehicle: 0, angle: 0 },
    }
  fleet.lend(new Map([[2, guest]]), lookOf)
  barrow.piles = [1]
  expect(fleet.joinable(barrow)).toBe(false)
  barrow.piles = []
  expect(fleet.joinable(barrow)).toBe(true)
  fleet.enter(barrow)
  expect(fleet).toMatchObject({ driven: null, ridden: barrow })
})

test('the handles end where the hands are, and below the face', () => {
  const look = PEOPLE[0]
  for (const child of [false, true])
    for (const [model, tone, grips] of [
      [KINDS.barrow.pushed.model([], false), 'grip', GRIPS],
      [KINDS.barrow.pushed.model([], true), 'grip', GRIPS],
      [KINDS.palletJack.empty, 'rear', JACK_GRIPS],
    ] as const) {
      const { along, across, high } = grips
      expect(
        [-1, 1].map((k) => model.at(along, across * k, high)),
        tone,
      ).toEqual([tone, tone])
      // From the side: the chin of a grown-up is 13 above the feet, of a child 9.5.
      const { y } = pusher({ ...look, child }, 0, 0, grips)
      expect(across + high + y).toBeLessThan(child ? 9.5 : 13)
    }
})
