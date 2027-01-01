import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { fits } from '../map/player'
import { grey, png } from '../map/png'
import { Santa } from '../map/santa'
import type { TextureStore } from '../map/textures'
import { soft } from '../marks/soft'
import { type Game, newGame, PRESENTS, readGame } from '../play/game'
import { mergeGames } from '../play/merge'
import { Fleet } from '../vehicles/fleet'
import { SLEIGH, SLEIGH_CRAFT, sleighPose } from '../vehicles/sleigh'
import { nameOf, unpacked } from '../vehicles/pocket'
import { ChristmasEve, FLIGHT } from './eve'
import { presentSpots, sleighPlace } from './places'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  })

/** Christmas Eve in the village, with a player where every game begins. */
function evening(game: Game = newGame()) {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    santa = new Santa(() => 0.9),
    man = {
      x: world.start.x * M,
      y: world.start.y * M,
      side: 0 as const,
      step: 0,
    },
    said: string[] = [],
    today = { eve: true, year: 2026 },
    eve = new ChristmasEve({
      man,
      fleet,
      santa,
      game: () => game,
      keep: () => {},
      today: () => today,
      spots: (year) => presentSpots(map, year),
      place: (at, below) =>
        sleighPlace(fleet, (x, y) => soft(map, x, y), at, below && 0),
      street: (x, y) => map.street(x, y),
      say: (text) => said.push(text),
      sound: () => {},
    }),
    /** What the map does in each frame. */
    go = (seconds: number, x = 0, y = 0) => {
      for (let i = 0; i < seconds * 30; i++) {
        if (fleet.driven) {
          const { steers } = eve
          fleet.drive(steers?.x ?? x, steers?.y ?? y, 1 / 30)
          if (!fleet.leave(man))
            Object.assign(man, { x: fleet.driven.x, y: fleet.driven.y })
        }
        eve.update(1 / 30)
        fleet.tick(1 / 30)
      }
    },
    findAll = () => {
      for (const spot of presentSpots(map, today.year)) {
        Object.assign(man, spot)
        go(0.1)
      }
    }
  return { fleet, santa, man, said, today, eve, go, findAll, game }
}

test('ten presents lie in the village, elsewhere every year, and can be reached', () => {
  const now = presentSpots(map, 2026)
  expect(now).toEqual(presentSpots(map, 2026))
  expect(presentSpots(map, 2027)).not.toEqual(now)
  for (let year = 2026; year < 2036; year++) {
    const spots = presentSpots(map, year)
    expect(spots, `${year}`).toHaveLength(PRESENTS)
    for (const { x, y } of spots) expect(fits(map, x, y)).toBe(true)
  }
})

test('there is nothing to find on other days', () => {
  const { today, eve, findAll, game, fleet, said } = evening()
  today.eve = false
  findAll()
  expect(game.presents).toBeUndefined()
  expect(eve.tasks()).toEqual([])
  expect(eve.items({ x: 0, y: 0, w: 1e6, h: 1e6 })).toEqual([])
  expect(fleet.sleigh).toBeNull()
  expect(said).toEqual([])
})

test('the sleigh comes only once every present is found', () => {
  const { eve, go, man, game, fleet, findAll } = evening(),
    all = { x: 0, y: 0, w: 1e6, h: 1e6 }
  expect(eve.tasks()[0].text).toContain('0 von 10')
  Object.assign(man, presentSpots(map, 2026)[3])
  go(1)
  expect(game.presents).toEqual({ year: 2026, found: [3], flown: 0 })
  expect(eve.items(all)).toHaveLength(PRESENTS - 1)
  expect(fleet.sleigh).toBeNull()

  findAll()
  go(4)
  expect(eve.items(all)).toEqual([])
  const sleigh = fleet.sleigh!
  // It has come down near the player, who can get in.
  expect(sleigh.high).toBe(0)
  expect(Math.hypot(sleigh.x - man.x, sleigh.y - man.y)).toBeLessThan(95 * M)
  expect(eve.tasks()[0].title).toBe('Schlitten fliegen')
  expect(fleet.near({ x: sleigh.x, y: sleigh.y + 20 })).toBe(sleigh)
})

test('the player flies it, lands early and flies on', () => {
  const { eve, go, game, fleet, findAll } = evening()
  findAll()
  go(4)
  const sleigh = fleet.sleigh!,
    { x } = sleigh
  fleet.enter(sleigh)
  go(1)
  expect(game.presents!.flown).toBe(0)
  fleet.lift()
  go(10, -1)
  expect(sleigh.high).toBe(SLEIGH_CRAFT.high)
  expect(sleigh.x).toBeLessThan(x - 1500)
  expect(game.presents!.flown).toBeGreaterThan(9)
  // Others learn what it is, although it is not on their map.
  expect(fleet.ride).toMatchObject({ vehicle: nameOf(sleigh), air: true })
  expect(unpacked(nameOf(sleigh), 1)).toMatchObject({ kind: 'sleigh' })

  for (let i = 0; i < 60 && fleet.driven; i++) {
    fleet.stop()
    go(3, fleet.flight === 'land' ? 0 : -0.3)
  }
  expect(fleet.driven).toBeNull()
  expect(fleet.sleigh).toBe(sleigh)
  expect(eve.tasks()[0].title).toBe('Schlitten fliegen')
})

test('when the time is over it lands by itself and Father Christmas takes it back', () => {
  const { eve, go, game, fleet, findAll, man, said, santa } = evening()
  findAll()
  go(4)
  fleet.enter(fleet.sleigh!)
  fleet.lift()
  go(20, 1, 0.3)
  game.presents!.flown = FLIGHT - 12
  go(5, 1, 0.3)
  expect(said.at(-1)).toContain('Gleich ist die Flugzeit um')
  go(60, 1, 0.3)
  expect(fleet.driven).toBeNull()
  expect(fleet.sleigh).toBeNull()
  expect(fits(fleet, man.x, man.y)).toBe(true)
  expect(santa.doing?.phase).toBe('leave')
  expect(said.at(-1)).toContain('Danke')
  // Once a year is enough.
  go(20)
  expect(fleet.sleigh).toBeNull()
  expect(eve.tasks()).toEqual([])
})

test('at midnight a flight goes on, but a sleigh that waits is gone', () => {
  const { go, today, fleet, findAll } = evening()
  findAll()
  go(4)
  fleet.enter(fleet.sleigh!)
  fleet.lift()
  go(5, 1)
  today.eve = false
  go(5, 1)
  expect(fleet.driven?.kind).toBe('sleigh')

  const other = evening()
  other.findAll()
  other.go(4)
  other.today.eve = false
  other.go(1)
  expect(other.fleet.sleigh).toBeNull()
})

test('it looks the way it flies, and its front rises on the way up', () => {
  const at = { x: 0, y: 0, angle: 0, speed: 0, high: 80 },
    top = SLEIGH.speed
  expect(sleighPose(at, top, 0)).toEqual([1, 0, 0])
  expect(sleighPose({ ...at, angle: Math.PI }, top, 0)).toEqual([-1, 0, 0])
  // Straight up it keeps the side to which it looked before.
  at.angle = Math.PI
  sleighPose(at, top, 0)
  at.angle = -Math.PI / 2
  expect(sleighPose(at, top, 0)).toEqual([-1, 0, 2])
  at.angle = Math.PI / 2
  expect(sleighPose(at, top, 0)).toEqual([-1, 0, -2])
  expect(sleighPose({ ...at, high: 0 }, 0, 0)[1]).toBe(4)
})

test('two devices put together what was found, and a new year begins anew', () => {
  const having = (year: number, flown: number, ...found: number[]) => ({
      ...newGame(),
      presents: { year, found, flown },
    }),
    merged = (mine: Game, theirs: Game) =>
      mergeGames({ mine, theirs, base: newGame() }).presents
  expect(merged(having(2026, 20, 1, 2), having(2026, 50, 2, 3))).toEqual({
    year: 2026,
    found: [2, 3, 1],
    flown: 50,
  })
  expect(merged(having(2026, 300, 1), having(2027, 0))?.year).toBe(2027)
  expect(readGame(having(2026, 4.5, 1, 1, 12, -1))?.presents).toEqual({
    year: 2026,
    found: [1],
    flown: 4.5,
  })
})
