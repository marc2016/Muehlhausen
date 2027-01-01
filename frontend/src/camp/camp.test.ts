import { beforeEach, expect, test, vi } from 'vitest'

import type { GameMap } from '../map/map'
import type { Walker } from '../map/player'
import { SPRINT, Stamina } from '../map/stamina'
import { type Game, newGame, readGame } from '../play/game'
import { addFood, FOODS } from '../play/pantry'
import {
  BURNS,
  type Camp,
  covers,
  findPlace,
  POSES,
  seatsAt,
  yardOf,
} from './camp'
import { Camping, type Surroundings } from './camping'
import { DISHES, dishesOf, missing, roasted } from './dishes'

vi.mock('./panel', () => ({
  chooseTent: () => () => {},
  chooseDish: () => () => {},
  roastPanel: () => ({ holding: false, show() {}, remove() {} }),
}))
vi.mock('./stars', () => ({ showStars: () => () => {} }))
vi.mock('./food', () => ({ dishIcon: () => undefined }))

let game: Game,
  man: Walker,
  said: string[],
  rests: number[],
  dined: string[],
  time: number,
  holding: boolean,
  night: boolean,
  others: Camp[],
  free: (x: number, y: number) => boolean,
  camping: Camping

beforeEach(() => {
  game = newGame()
  man = { x: 1000, y: 1000, side: 0, step: 0 }
  said = []
  rests = []
  dined = []
  time = 1_000_000
  holding = night = false
  others = []
  free = () => true
  const around: Surroundings = {
    // Two trees close to where the tent will stand.
    map: {
      stage: () => undefined,
      world: {
        things: [
          ['tree', 140, 125],
          ['bush', 100, 125],
        ],
      },
    } as unknown as GameMap,
    man,
    game: () => game,
    keep: () => {},
    say: (text) => said.push(text),
    sound: () => {},
    free: (x, y) => free(x, y),
    others: () => others,
    night: () => night,
    rest: (seconds) => rests.push(seconds),
    dine: (dish) => dined.push(dish),
    holding: () => holding,
  }
  camping = new Camping(around, () => time)
})

const labels = () => camping.deeds().map(({ label }) => label)
const act = (label: string) =>
  camping
    .deeds()
    .find((d) => d.label === label)!
    .run()
const wait = (seconds: number) => {
  for (let t = 0; t < seconds; t += 0.05) camping.update(0.05)
}

test('a camp stands around the player and leaves room to walk', () => {
  camping.pitch()
  const at = game.camp!.at!
  expect(yardOf(at)).toEqual({ x: man.x, y: man.y })
  expect(covers(at, man.x, man.y)).toBe(false)
  expect(covers(at, at.x, at.y - 5)).toBe(true)
  expect(labels()).toEqual(['Anzünden', 'Schlafen', 'Abbauen'])
  act('Abbauen')
  expect(camping.own).toBeUndefined()
  expect(labels()).toEqual([])
})

test('without room it looks close by, and otherwise keeps the old camp', () => {
  free = (x) => x > 1000
  camping.pitch()
  const { at } = game.camp!
  expect(at!.x).toBeGreaterThan(1060)
  man.x = 5000
  free = () => false
  camping.pitch()
  expect(game.camp!.at).toEqual(at)
  expect(said.at(-1)).toContain('kein Platz')
  expect(findPlace(man, free)).toBeNull()
})

test('the fire takes wood, burns for a while, and trees nearby have more', () => {
  camping.pitch()
  act('Anzünden')
  expect(camping.own!.fire).toBe(true)
  time += BURNS + 1
  expect(camping.own!.fire).toBeUndefined()
  act('Anzünden')
  expect(said.at(-1)).toContain('Dir fehlt Feuerholz')
  Object.assign(man, { x: 140 * 8 + 5, y: 125 * 8 + 5 })
  act('Holz sammeln')
  expect(game.camp!.wood).toBe(3)
  // The same tree needs time.
  expect(labels()).toEqual([])
})

test('food let go in time is perfect, and later it is burnt', () => {
  addFood(game, 'marshmallows', 2)
  camping.make('marshmallow')
  expect(camping.pose).toBe(POSES.roast)
  holding = true
  wait(1)
  holding = false
  // Still raw: only taken off the fire.
  wait(1)
  expect(camping.pose).toBe(POSES.roast)
  holding = true
  wait(2)
  expect(camping.food).toBe('golden')
  holding = false
  wait(0.1)
  expect(camping.pose).toBeUndefined()
  expect(said.at(-1)).toContain('goldbraun')
  expect(rests).toEqual([120])
  expect(game.pantry!.marshmallows).toBe(1)

  camping.make('marshmallow')
  holding = true
  wait(6)
  expect(said.at(-1)).toContain('verbrannt')
  expect(dined).toEqual(['marshmallow'])
  expect(rests).toEqual([120])
  expect(missing('marshmallow', game.pantry)).toEqual(['Marshmallows'])
})

test('whoever walks away or stops loses no food', () => {
  addFood(game, 'milk', 2)
  addFood(game, 'cocoa', 2)
  camping.make('hotCocoa')
  wait(1)
  man.x += 10
  wait(0.1)
  expect(camping.pose).toBeUndefined()
  camping.make('friedFish')
  expect(camping.pose).toBeUndefined()
  camping.make('hotCocoa')
  wait(4.2)
  expect(game.pantry).toMatchObject({ milk: 1, cocoa: 1 })
})

test('five seconds of sleep are enough, once', () => {
  camping.pitch()
  act('Schlafen')
  expect(camping.busy).toBe(true)
  wait(4)
  expect(rests).toEqual([])
  wait(6)
  expect(rests).toEqual([300])
  act('Aufstehen')
  expect(camping.pose).toBeUndefined()
})

test('at the fire of another player one roasts, plays and looks at the stars', () => {
  others = [{ x: 1000, y: 1000, tent: 1, colour: 2, fire: true }]
  Object.assign(man, seatsAt(others[0])[1])
  expect(labels()).toEqual(['Rösten', 'Gitarre'])
  night = true
  act('Gitarre')
  expect(camping.pose).toBe(POSES.guitar)
  expect(camping.busy).toBe(false)
  expect(labels()).toEqual(['Rösten', 'Aufhören', 'Sterne'])
  // Only the owner takes the tent down.
  Object.assign(man, { x: 1000, y: 1008 })
  camping.stop()
  expect(labels()).toEqual(['Schlafen'])
})

test('every dish is made of food that exists', () => {
  expect(dishesOf(true)).toHaveLength(6)
  expect(dishesOf(false)).toHaveLength(6)
  for (const { needs } of Object.values(DISHES))
    for (const food of needs) expect(FOODS).toHaveProperty(food)
  expect([0.4, 0.6, 0.8].map(roasted)).toEqual(['raw', 'golden', 'burnt'])
})

test('the saved game keeps camp and pantry, and drops what it does not know', () => {
  camping.pitch()
  act('Anzünden')
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
  const odd = readGame({
    ...game,
    pantry: { milk: 2, stones: 3, eggs: -1 },
    camp: { wood: 1e9, tent: 7, colour: 1, at: { x: 'a', y: 2 } },
  })!
  expect(odd.pantry).toEqual({ milk: 2 })
  expect(odd.camp).toEqual({ wood: 3, tent: 0, colour: 1 })
})

test('rest makes sprinting last twice as long', () => {
  const lasts = (stamina: Stamina) => {
    let seconds = 0
    while (stamina.update(0.05, true, true, false) === SPRINT) seconds += 0.05
    return seconds
  }
  const rested = new Stamina()
  rested.rest(60)
  expect(lasts(rested) / lasts(new Stamina())).toBeCloseTo(2, 1)
})

test('without a stove from the shop the table is empty', () => {
  camping.pitch()
  expect(camping.own!.bare).toBe(true)
  camping.open()
  expect(said.at(-1)).toContain('Dorfladen')
  game.shop = { spent: 65, gear: ['tent', 'stove'], bottles: 0 }
  expect(camping.own!.bare).toBeUndefined()
})
