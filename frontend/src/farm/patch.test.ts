import { expect, test } from 'vitest'

import { type Game, newGame, readGame } from '../play/game'
import { balance, GOODS, type GoodName, PAY, sell } from '../play/goods'
import { mergeGames } from '../play/merge'
import { Patch } from './patch'
import { BED, PLANTS } from './rows'

const ROW = [95, 112, 129, 146]

function garden() {
  const state = { game: newGame() as Game, day: 20_000, now: 1 },
    patch = new Patch(
      { patch: { x: 400, y: 80 } },
      {
        game: () => state.game,
        keep: () => {},
        say: () => {},
        sound: () => {},
        today: () => state.day,
      },
      () => state.now++,
    ),
    deeds = (row: number, x = 400) => patch.deeds({ x, y: ROW[row] })
  return {
    state,
    patch,
    labels: (row: number, x?: number) => deeds(row, x).map((d) => d.label),
    press: (row: number) => deeds(row)[0].run(),
  }
}

test('a row is ripe after it was watered on three days', () => {
  const { state, labels, press } = garden()
  expect(labels(1, 400 + BED.w)).toEqual([])
  expect(labels(1)).toEqual(['Möhren säen'])
  press(1)
  expect(labels(0)).toEqual(['Tomaten säen'])
  for (let day = 0; day < 3; day++) {
    expect(labels(1)).toEqual(['Gießen'])
    press(1)
    expect(labels(1)).toEqual([])
    state.day++
  }
  expect(labels(1)).toEqual(['Ernten'])
  press(1)
  expect(state.game.pantry!.carrots).toBe(PLANTS)
  expect(labels(1)).toEqual(['Möhren säen'])
  press(1)
  expect(labels(1)).toEqual(['Gießen'])
})

test('without water it waits, and rain waters it', () => {
  const { state, patch, labels, press } = garden()
  press(3)
  state.day += 20
  expect(patch.grown(3)).toBe(0)
  for (let day = 0; day < 3; day++) {
    patch.update(1, true)
    patch.update(1, true)
    expect(labels(3)).toEqual([])
    state.day++
  }
  press(3)
  expect(state.game.supplies!.pumpkins).toBe(PLANTS)
  patch.update(1, true)
  expect(labels(3)).toEqual(['Kürbisse säen'])
})

test('the patch is saved, and put together from two devices', () => {
  const { state, press } = garden()
  press(0)
  press(2)
  const base = structuredClone(state.game),
    other = structuredClone(state.game)
  press(0)
  other.patch![0]!.watered.push(20_001)
  other.patch![2]!.reaped = true
  const mine = readGame(JSON.parse(JSON.stringify(state.game)))!
  expect(mine.patch).toEqual(state.game.patch)
  expect(mergeGames({ mine, theirs: other, base }).patch).toEqual([
    { sown: 1, watered: [20_001, 20_000] },
    null,
    { sown: 2, watered: [], reaped: true },
    null,
  ])
})

test('the stall pays, but never more than the shop asks', () => {
  const game = newGame()
  game.pantry = { carrots: 1, milk: 1 }
  game.supplies = { pumpkins: 1 }
  const before = balance(game)
  expect(sell(game, 'carrots')).toBe(true)
  expect(sell(game, 'carrots')).toBe(false)
  expect(sell(game, 'pumpkins')).toBe(true)
  expect(balance(game) - before).toBe(PAY.stall.carrots! + PAY.stall.pumpkins!)
  expect(readGame(JSON.parse(JSON.stringify(game)))!.shop!.market).toBe(3)
  for (const [name, coins] of Object.entries(PAY.stall))
    expect(coins).toBeLessThanOrEqual(GOODS[name as GoodName][0])
})
