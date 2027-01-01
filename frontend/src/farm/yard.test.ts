import { expect, test } from 'vitest'

import type { GameMap } from '../map/map'
import { type Game, newGame, readGame } from '../play/game'
import { mergeGames } from '../play/merge'
import { Yard } from './yard'

function farm() {
  const state = { game: newGame() as Game, day: 20_000 },
    map = { world: { things: [['hen_house', 10, 20]] } } as unknown as GameMap,
    yard = new Yard(map, {
      game: () => state.game,
      keep: () => {},
      say: () => {},
      sound: () => {},
      today: () => state.day,
    })
  return {
    state,
    yard,
    labels: (x = 80, y = 170) => yard.deeds({ x, y }).map((d) => d.label),
    press: (label: string) =>
      yard
        .deeds({ x: 80, y: 170 })
        .find((d) => d.label === label)!
        .run(),
  }
}

test('a cow gives milk once a day, after it was fed', () => {
  const { yard, state } = farm()
  yard.milk(3)
  expect(state.game.pantry).toBeUndefined()
  expect(yard.next(3)).toBe('feed')
  yard.feed(3)
  expect(yard.next(3)).toBe('milk')
  yard.milk(3)
  yard.milk(3)
  expect(state.game.pantry!.milk).toBe(1)
  expect(yard.next(3)).toBeNull()
  expect(yard.next(4)).toBe('feed')
  state.day++
  expect(yard.next(3)).toBe('feed')
})

test('fed hens lay three more eggs, and the next day there are new ones', () => {
  const { yard, state, labels, press } = farm()
  expect(labels(400)).toEqual([])
  expect(labels()).toEqual(['Eier nehmen', 'Körner streuen'])
  press('Eier nehmen')
  expect(labels()).toEqual(['Körner streuen'])
  press('Körner streuen')
  expect(yard.grain).not.toBeNull()
  press('Eier nehmen')
  expect(state.game.pantry!.eggs).toBe(6)
  expect(labels()).toEqual([])
  yard.update(60)
  expect(yard.grain).toBeNull()
  state.day++
  press('Eier nehmen')
  expect(state.game.pantry!.eggs).toBe(9)
})

test('the day at the farm is saved, and put together from two devices', () => {
  const { yard, state } = farm(),
    base = structuredClone(state.game)
  yard.feed(1)
  const mine = readGame(JSON.parse(JSON.stringify(state.game)))!
  expect(mine.yard).toEqual({ day: 20_000, fed: [1], milked: [], eggs: [] })
  const other = farm()
  other.yard.feed(2)
  other.press('Körner streuen')
  const theirs = other.state.game
  expect(mergeGames({ mine, theirs, base }).yard).toEqual({
    day: 20_000,
    fed: [2, 1],
    milked: [],
    eggs: [],
    hens: true,
  })
  theirs.yard!.day++
  expect(mergeGames({ mine, theirs, base }).yard).toEqual(theirs.yard)
})

test('grain is strewn in the run, and the eggs are taken at the house', () => {
  const state = { game: newGame() as Game },
    house = { x: 10, y: 20, w: 6, h: 7, grain: [8, 24] },
    map = { world: { things: [], buildings: [house] } } as unknown as GameMap,
    yard = new Yard(map, {
      game: () => state.game,
      keep: () => {},
      say: () => {},
      sound: () => {},
      today: () => 20_000,
    }),
    labels = (x: number, y: number) =>
      yard.deeds({ x: x * 8, y: y * 8 }).map((d) => d.label)
  expect(labels(13, 28)).toEqual(['Eier nehmen', 'Körner streuen'])
  expect(labels(8, 23)).toEqual(['Körner streuen'])
  expect(labels(30, 23)).toEqual([])
  yard.deeds({ x: 64, y: 184 })[0].run()
  expect(yard.grain).toMatchObject({ x: 64, y: 192 })
})
