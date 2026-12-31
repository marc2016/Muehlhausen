import { expect, test } from 'vitest'

import type { HorseNews } from '../online/connection'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { Horse } from './animals'
import { Horses, type Places } from './horses'
import { Life } from './life'
import { GameMap, M, type World } from './map'
import type { Walker } from './player'

const SIZE = 160

/** A meadow with a fence, beside which horses graze; the south is a yard. */
function meadow() {
  const land = new Uint8ClampedArray(SIZE * SIZE * 4),
    far = (count: number) => new Uint8ClampedArray(count).fill(255)
  land.fill(1, land.length * 0.75)
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['meadow', 'yard'],
      buildings: [],
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {},
      zebras: [],
      lights: [],
      drains: [],
      streams: [],
      pitches: [],
      goals: [],
      places: [],
      animals: [['horse', 40, 40]],
    } as unknown as World,
    {
      land,
      edges: far(SIZE * SIZE * 4),
      walks: far(SIZE * SIZE),
      heights: new Uint8ClampedArray((SIZE / 4 + 1) ** 2 * 4),
    },
  )
}

const view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M }

/** Always the same numbers, so that the horses stand in the same places. */
function numbers() {
  let n = 7
  return () => (n = (n * 16807) % 2147483647) / 2147483647
}

/** One player's game with a trailer whose back points to the south. */
function game(kind: KindName = 'horseCart', at = { x: 48, y: 40 }) {
  const map = meadow(),
    life = new Life(map, map, numbers()),
    { size }: Kind = KINDS[kind],
    trailer: Vehicle = {
      kind,
      size,
      x: at.x * M,
      y: at.y * M,
      angle: -Math.PI / 2,
      speed: 0,
      colour: 0,
    },
    fleet = {
      vehicles: [trailer],
      driven: null as Vehicle | null,
      ridden: null as Vehicle | null,
      moved: (v: Vehicle) => v === fleet.driven?.tows,
      blocked: () => false,
    },
    kept: { places?: Places } = {},
    man: Walker = { x: 0, y: 0, side: 0, step: 0 },
    horses = new Horses(map, life, fleet, (places) => (kept.places = places)),
    others = new Map<number, Walker & { horses?: HorseNews }>()
  const pass = (seconds: number, seen = true) => {
      for (let left = seconds; left > 0; left -= 1 / 30) {
        horses.update(1 / 30, man, others, () => !seen)
        life.update(1 / 30, man, view)
      }
    },
    grazing = () =>
      life.creatures.filter(
        (c): c is Horse => c instanceof Horse && !life.led.includes(c),
      ),
    /** Stands beside something, a horse for example. */
    goTo = ({ x, y }: { x: number; y: number }, dy = 14) =>
      Object.assign(man, { x, y: y + dy }),
    does = (label: string) => {
      const deed = horses.deeds(man).find((d) => d.label === label)
      expect(deed, label).toBeDefined()
      deed!.run()
    },
    /** Walks to the back of the trailer, so that a led horse can follow. */
    behind = () => {
      const { x, y } = man
      goTo(trailer, size.length / 2 + 12)
      const to = { ...man },
        steps = Math.ceil(Math.hypot(to.x - x, to.y - y) / 3)
      for (let i = 1; horses.leading && i <= steps; i++) {
        man.x = x + ((to.x - x) * i) / steps
        man.y = y + ((to.y - y) * i) / steps
        pass(1 / 30)
      }
    },
    /** Leads the nearest horse to the trailer and into it. */
    load = () => {
      goTo(grazing()[0])
      does('Pferd führen')
      behind()
      pass(0.1)
      does('Einladen')
      pass(3)
    }
  pass(0.1)
  return {
    ...{ life, trailer, fleet, kept, man, horses, others },
    ...{ pass, grazing, goTo, does, behind, load },
  }
}

test('a led horse walks behind the player and leaves its herd', () => {
  const { grazing, goTo, does, man, pass, life, horses } = game(),
    count = grazing().length
  expect(count).toBeGreaterThan(1)

  goTo(grazing()[0])
  does('Pferd führen')
  for (let i = 0; i < 60; i++) {
    man.x += 3
    pass(1 / 30)
  }

  const [led] = life.led
  expect(led.distance(man)).toBeGreaterThan(20)
  expect(led.distance(man)).toBeLessThan(40)
  expect(grazing()).toHaveLength(count - 1)
  expect(horses.news).toEqual({ lead: (led as Horse).id })
})

test('a horse goes into the trailer and out again on another meadow', () => {
  const { load, trailer, life, fleet, pass, behind, does, grazing, kept } =
      game(),
    count = grazing().length
  load()
  const [id] = trailer.horses!
  expect(life.led).toEqual([])
  expect(grazing().map((h) => h.id)).not.toContain(id)
  expect(trailer.open).toBe(true)

  // Far away from the herd
  const car = { ...trailer, tows: trailer }
  fleet.driven = fleet.ridden = car
  trailer.y = 100 * M
  pass(0.1)
  expect(trailer.open).toBe(false)
  fleet.driven = fleet.ridden = null
  behind()
  does('Ausladen')
  pass(3)

  expect(trailer.horses).toEqual([])
  const horse = grazing().find((h) => h.id === id)!
  expect(horse.y).toBeGreaterThan(95 * M)
  expect(kept.places?.[id]).toBeDefined()
  expect(grazing()).toHaveLength(count)
})

test('without a meadow a horse goes home once nobody sees it', () => {
  const { grazing, goTo, does, man, pass, life, kept } = game(),
    count = grazing().length
  goTo(grazing()[0])
  does('Pferd führen')
  pass(0.1)
  Object.assign(life.led[0], { x: 40 * M, y: 140 * M })
  Object.assign(man, { x: 40 * M, y: 142 * M })
  does('Loslassen')
  pass(1)
  expect(life.led).toHaveLength(1)

  pass(0.1, false)

  expect(life.led).toHaveLength(0)
  expect(kept.places).toEqual(undefined)
  // The herd is whole again the next time that it comes into view.
  life.update(0.1, man, { x: 1e5, y: 1e5, w: 1, h: 1 })
  life.update(0.1, man, view)
  expect(grazing()).toHaveLength(count)
})

test('on a street a horse from the trailer stays with the player', () => {
  const { load, trailer, behind, does, horses } = game()
  load()
  trailer.y = 140 * M
  behind()
  does('Ausladen')
  expect(horses.leading).toBe(true)
})

test('no more horses get in than there is room for', () => {
  const { load, trailer, goTo, grazing, does, behind, pass, horses, man } =
    game()
  load()
  load()
  expect(trailer.horses).toHaveLength(2)

  goTo(grazing()[0])
  does('Pferd führen')
  behind()
  pass(0.1)
  expect(horses.deeds(man).map(({ label }) => label)).toEqual(['Loslassen'])
})

test('a horse that is just boarding comes along when the player drives off', () => {
  const { goTo, grazing, does, behind, pass, trailer, fleet } = game()
  goTo(grazing()[0])
  does('Pferd führen')
  behind()
  pass(0.1)
  does('Einladen')
  fleet.driven = fleet.ridden = { ...trailer, tows: trailer }
  pass(0.1)
  expect(trailer.horses).toHaveLength(1)
})

test('getting into a car lets go of the horse', () => {
  const { goTo, grazing, does, pass, horses, fleet, trailer } = game()
  goTo(grazing()[0])
  does('Pferd führen')
  fleet.ridden = trailer
  pass(0.1)
  expect(horses.leading).toBe(false)
})

test('a saved game puts the horses back where they were taken', () => {
  const { horses, pass, grazing } = game()
  horses.load({ 1: [100 * M, 60 * M] })
  pass(0.1)
  const there = grazing().filter(({ id }) => id === 1)
  expect(there).toHaveLength(1)
  expect(there[0].distance({ x: 100 * M, y: 60 * M })).toBeLessThan(16 * M)
})

test('other players see the horse led, in the trailer and let out', () => {
  const anna = game(),
    ben = game(),
    hear = (seconds: number) => {
      for (let left = seconds; left > 0; left -= 0.1) {
        const { news } = anna.horses,
          before = ben.others.get(7)?.horses
        ben.others.set(7, {
          ...anna.man,
          horses:
            JSON.stringify(news) === JSON.stringify(before) ? before : news,
        })
        anna.pass(0.1)
        ben.pass(0.1)
      }
    },
    where = (id: number) =>
      ben.life.creatures.filter((c) => (c as Horse).id === id)
  anna.goTo(anna.grazing()[0])
  anna.does('Pferd führen')
  const id = anna.horses.news!.lead!
  hear(1)
  expect(ben.life.led).toHaveLength(1)
  expect(where(id)).toHaveLength(1)
  expect([...ben.horses.reins(ben.man, ben.others)]).toHaveLength(1)

  anna.behind()
  hear(0.2)
  anna.does('Einladen')
  hear(3)
  expect(ben.trailer.horses).toEqual([id])
  expect(where(id)).toHaveLength(0)

  anna.does('Ausladen')
  hear(3)
  expect(ben.trailer.horses).toEqual([])
  expect(where(id)).toHaveLength(1)
  // Only whoever moved it keeps that.
  expect(ben.kept.places).toBeUndefined()

  // Ben takes the horse that Anna has let out; it is never there twice.
  ben.goTo(ben.grazing().find((h) => h.id === id)!)
  ben.does('Pferd führen')
  hear(1)
  expect(where(id)).toHaveLength(1)
})
