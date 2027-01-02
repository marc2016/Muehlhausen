import { expect, test } from 'vitest'

import { newGame, readGame } from '../play/game'
import { mergeGames } from '../play/merge'
import { Hideout } from './hideout'

const lake = { ice: () => false, swimmable: () => true }
const nothing = () => {}

test('it comes up when asked and hides again when nobody is there', () => {
  const hideout = new Hideout(lake),
    man = { x: hideout.x - 45, y: hideout.y },
    labels = () =>
      hideout
        .deeds(man, false, false, nothing, nothing)
        .map(({ label }) => label),
    wait = () => {
      for (let n = 0; n < 40; n++) hideout.update(0.05, man, true, false)
    }
  expect(labels()).toEqual(['Auftauchen'])
  hideout.deeds(man, false, false, nothing, nothing)[0].run()
  expect(labels()).toEqual([])
  wait()
  expect(labels()).toEqual(['Einsteigen'])
  man.x -= 400
  expect(labels()).toEqual([])
  wait()
  man.x += 400
  expect(labels()).toEqual(['Auftauchen'])
})

test('nobody walks over the hole in the ice', () => {
  const hideout = new Hideout({ ...lake, ice: () => true }),
    man = { x: hideout.x, y: hideout.y }
  hideout.update(0.05, man, true, true)
  expect(Math.hypot(man.x - hideout.x, man.y - hideout.y)).toBeGreaterThan(25)
})

test('in the ice one gets in at once', () => {
  const hideout = new Hideout({ ...lake, ice: () => true }),
    man = { x: hideout.x, y: hideout.y },
    labels = () =>
      hideout.deeds(man, false, true, nothing, nothing).map((d) => d.label)
  // From wherever one stands at the edge of the hole
  for (let turn = 0; turn < 12; turn++) {
    man.x = hideout.x + Math.cos(turn) * 3
    man.y = hideout.y + Math.sin(turn) * 3
    hideout.update(0.05, man, true, true)
    expect(labels()).toEqual(['Einsteigen'])
  }
  man.x -= 400
  expect(labels()).toEqual([])
})

test('finds of two devices are all kept', () => {
  const base = newGame(),
    mine = { ...newGame(), dive: [0, 2] },
    theirs = { ...newGame(), dive: [2, 3] }
  expect(readGame(JSON.parse(JSON.stringify(mine)))?.dive).toEqual([0, 2])
  expect(mergeGames({ mine, theirs, base }).dive?.toSorted()).toEqual([0, 2, 3])
})
