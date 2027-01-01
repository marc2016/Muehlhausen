import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { M, type World } from '../map/map'
import { type Game, newGame, readGame } from '../play/game'
import { mergeGames } from '../play/merge'
import { Farmhand } from './farmhand'
import { Yard } from './yard'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

function farm() {
  const state = { game: newGame() as Game, day: 20_000, paid: 0 },
    yard = new Yard(
      { world },
      {
        game: () => state.game,
        keep: () => {},
        say: () => {},
        sound: () => {},
        today: () => state.day,
      },
    ),
    hand = new Farmhand({ world }, yard, {
      pay: () => (state.paid++, 3),
      say: () => {},
      sound: () => {},
    }),
    press = (label: string, x: number, y: number) =>
      [
        ...hand.deeds({ x: x * M, y: y * M }),
        ...yard.deeds({ x: x * M, y: y * M }),
      ]
        .find((d) => d.label === label)!
        .run()
  return { state, yard, hand, press }
}

test('each job at the farm is paid once a day', () => {
  const { state, hand, press } = farm()
  hand.update({ x: -80 * M, y: 925 * M }, true)
  expect(hand.tasks()).toHaveLength(1)
  press('Futter aufladen', -57, 904)
  // With full hands nothing else can be taken.
  expect(hand.deeds({ x: -64 * M, y: 917 * M })).toEqual([])
  press('Futter in die Raufe', -96, 940)
  press('Stroh tragen', -64, 917)
  press('Stroh ausstreuen', -90.5, 925)
  press('Eimer füllen', -66, 906)
  press('Wasser eingießen', -87, 940)
  expect(state.paid).toBe(3)
  press('Körner streuen', -98, 938)
  hand.update({ x: -98 * M, y: 938 * M }, true)
  hand.update({ x: -98 * M, y: 938 * M }, true)
  expect(state.paid).toBe(4)
  expect(hand.tasks()).toEqual([])
  expect(hand.deeds({ x: -57 * M, y: 904 * M })).toEqual([])
  state.day++
  expect(hand.left).toHaveLength(4)
})

test('whoever leaves puts down what they carry', () => {
  const { state, hand, press } = farm()
  press('Futter aufladen', -57, 904)
  hand.update({ x: 400 * M, y: 904 * M }, true)
  expect(hand.carried).toBeNull()
  expect(state.paid).toBe(0)
})

test('the work of two devices is put together', () => {
  const mine = {
      ...newGame(),
      yard: { day: 3, fed: [], milked: [], eggs: [], work: [0] },
    },
    theirs = {
      ...newGame(),
      yard: { day: 3, fed: [], milked: [], eggs: [], work: [1] },
    }
  expect(readGame(JSON.parse(JSON.stringify(mine)))?.yard).toEqual(mine.yard)
  expect(
    mergeGames({ mine, theirs, base: newGame() }).yard?.work?.toSorted(),
  ).toEqual([0, 1])
})
