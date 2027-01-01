import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { TextureStore } from '../map/textures'
import type { Walker } from '../map/player'
import type { FreightNews } from '../online/connection'
import { type Game, newGame } from '../play/game'
import { place } from './drive'
import { Fleet } from './fleet'
import { Freighter } from './freight'
import { type KindName, KINDS } from './kinds'
import type { Vehicle } from './parked'

const make = (kind: KindName, x: number, y: number): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  x,
  y,
  angle: 0,
  speed: 0,
  colour: 0,
})

/** A meadow with a trailer that has its ramp in the west, and what stands behind it. */
function meadow(...kinds: KindName[]) {
  const map = {
      blocked: () => false,
      furnished: () => false,
      edge: () => 9,
    } as unknown as GameMap,
    world = { things: [], buildings: [] } as unknown as World,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    deck = make('rampTrailer', 600, 600),
    rides = kinds.map((kind, i) => make(kind, 530, 570 + i * 30)),
    game: Game = newGame(),
    opened: string[] = [],
    freight = new Freighter(
      fleet,
      () => game,
      (name) => opened.push(name),
    ),
    man: Walker = { x: 566, y: 618, side: 0, step: 0 }
  fleet.stowed.clear()
  fleet.vehicles.splice(0, Infinity, deck, ...rides)
  const wait = (others = new Map<number, { freight?: FreightNews }>()) => {
    for (let i = 0; i < 120; i++) freight.update(1 / 60, man, others)
  }
  const labels = () => freight.deeds(man).map(({ label }) => label)
  const act = (label: string) =>
    freight
      .deeds(man)
      .find((deed) => deed.label === label)!
      .run()
  return { fleet, deck, rides, game, opened, freight, man, wait, labels, act }
}

test('a go-kart goes up the ramp, along with the trailer, and down again', () => {
  const { fleet, deck, rides, freight, wait, labels, act, man } =
      meadow('kart'),
    [kart] = rides
  wait()
  expect(deck.open).toBe(true)
  act('Aufladen')
  expect(fleet.near(kart)).toBeUndefined()
  wait()
  expect(kart).toMatchObject({ x: 600, y: 600, angle: 0 })
  expect(labels()).toEqual(['Abladen'])

  Object.assign(deck, { x: 900, angle: 1 })
  wait()
  expect(kart).toMatchObject({ x: 900, angle: 1 })
  ;[man.x, man.y] = place(deck, -40, 14)
  act('Abladen')
  wait()
  expect(fleet.carried(kart)).toBe(false)
  expect(Math.hypot(kart.x - 900, kart.y - 600)).toBeGreaterThan(45)
  // The player wants to drive it now.
  expect(freight.deeds(man)).toEqual([])
})

test('two bicycles fit on the deck, but no third and no go-kart', () => {
  const { fleet, wait, labels, act } = meadow(
    'bicycle',
    'skateboard',
    'bicycle',
    'kart',
  )
  act('Aufladen')
  act('Aufladen')
  wait()
  expect(fleet.stowed.size).toBe(2)
  // Nor does the phone call one of them away.
  expect(fleet.idle(['bicycle'])).toHaveLength(1)
  expect(labels()).toEqual(['Abladen'])
})

test('a car does not fit, and nothing is loaded while somebody pulls the trailer', () => {
  expect(meadow('car').labels()).toEqual([])
  const { fleet, deck, labels } = meadow('kart', 'offroader'),
    car = fleet.vehicles[2]
  expect(labels()).toEqual(['Aufladen'])
  car.tows = deck
  expect(labels()).toEqual(['Aufladen'])
  fleet.enter(car)
  expect(labels()).toEqual([])
})

test('beside a trailer for things the bag opens, before getting into a car further away', () => {
  const { fleet, freight, man, opened } = meadow()
  fleet.vehicles.splice(0, 1, make('boxTrailer', 600, 600))
  Object.assign(man, { x: 600, y: 618 })
  const [deed] = freight.deeds(man)
  expect(deed).toMatchObject({ label: 'Beladen', first: true })
  deed.run()
  expect(opened).toEqual(['boxTrailer'])
  expect(freight.reaches(man)).toBe(true)
  // The car is closer now.
  fleet.vehicles.push(make('car', 600, 633))
  expect(freight.deeds(man)[0].first).toBe(false)
  man.x = 700
  expect(freight.reaches(man)).toBe(false)
})

test('others see what is on a trailer and in it', () => {
  const mine = meadow('kart'),
    other = meadow('kart'),
    told = () => new Map([[2, { freight: mine.freight.news }]])
  for (const { fleet } of [mine, other])
    fleet.vehicles.push(make('flatTrailer', 900, 900))
  mine.game.freight = { flatTrailer: { pumpkins: 2 } }
  mine.act('Aufladen')
  mine.wait()
  other.wait(told())
  expect(other.fleet.stowed.has(other.rides[0])).toBe(true)
  expect(other.fleet.vehicles.at(-1)!.piles).toEqual([2, 2])

  mine.act('Abladen')
  mine.wait()
  other.wait(told())
  expect(other.fleet.stowed.size).toBe(0)
  expect(other.rides[0].x).toBeCloseTo(mine.rides[0].x)
  // An old message undoes nothing that happened here since.
  Object.assign(other.rides[0], { x: 530, y: 600 })
  other.act('Aufladen')
  other.wait(told())
  expect(other.fleet.stowed.size).toBe(1)
})

test('every usual car pulls an open trailer, only strong ones a horse trailer', () => {
  const { fleet } = meadow(),
    can = (kind: KindName, trailer: KindName) => {
      const car = make(kind, 600, 600),
        { hitch = 0 } = car.size
      fleet.vehicles.splice(
        0,
        Infinity,
        car,
        make(trailer, 600 + hitch - KINDS[trailer].size.eye!, 600),
      )
      fleet.enter(car)
      return fleet.coupling === 'hitch'
    }
  for (const kind of ['car', 'tiny', 'estate', 'pickup', 'tractor'] as const)
    for (const trailer of ['boxTrailer', 'flatTrailer', 'rampTrailer'] as const)
      expect(can(kind, trailer), `${kind}, ${trailer}`).toBe(true)
  expect(can('sport', 'boxTrailer')).toBe(false)
  expect(can('car', 'horseBox')).toBe(false)
  expect(can('car', 'tipper')).toBe(false)
  expect(can('pickup', 'horseBox')).toBe(true)
})
