import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import type { World } from '../map/map'
import { newGame, readGame } from '../play/game'
import { mergeGames } from '../play/merge'
import { POEMS, Poems } from './poems'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

test('every poem has its board, and all of them together are paid once', () => {
  const read: number[] = [],
    shown: string[] = []
  let paid = 0
  const poems = new Poems({ world } as never, {
    read: () => read,
    add: (n) => read.push(n),
    pay: () => (paid++, 10),
    say: () => {},
    show: ({ title }) => shown.push(title),
  })
  expect(poems.boards).toHaveLength(POEMS.length)
  for (let round = 0; round < 2; round++)
    for (const { x, y } of poems.boards) {
      const [deed] = poems.deeds({ x, y: y + 12 })
      expect(deed.label).toBe('Gedicht lesen')
      deed.run()
    }
  expect(new Set(shown).size).toBe(POEMS.length)
  expect(paid).toBe(1)
  expect(poems.deeds({ x: 0, y: 0 })).toEqual([])
})

test('poems read on two devices are all kept', () => {
  const base = newGame(),
    mine = { ...newGame(), poems: [0, 2] },
    theirs = { ...newGame(), poems: [2, 3] }
  expect(readGame(JSON.parse(JSON.stringify(mine)))?.poems).toEqual([0, 2])
  expect(mergeGames({ mine, theirs, base }).poems?.toSorted()).toEqual([
    0, 2, 3,
  ])
})
