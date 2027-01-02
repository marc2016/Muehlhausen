import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { UNNA } from '../map/villages'
import { homes } from '../play/spots'
import { Fleet } from '../vehicles/fleet'
import { catInTree, smallFire } from './fire'
import { distance, FAR, NEAR, type Village } from './places'
import { lostDog, lostPurse, loudMusic } from './police'
import { firstAid, toHospital } from './rescue'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: png('public/map/height.png'),
  }),
  fleet = new Fleet({} as Scene, {} as TextureStore, map, world)

/** The real town, seen from a place in metres. */
function town(x: number, y: number) {
  let seed = 11
  const man = { x: x * M, y: y * M, side: 0 as const, step: 0 }
  return {
    map,
    man,
    doors: homes(map),
    vehicles: fleet.vehicles,
    walking: () => true,
    free: (x, y) => !map.blocked(x, y) && map.edge(1, x, y) > 4,
    sound: () => {},
    say: () => {},
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  } satisfies Village
}

const stations = [
    ['police station', -2838, 1215],
    ['ambulance station', -1310, 1812],
    ['market', -2525, 1706],
  ] as const,
  kinds = { catInTree, smallFire, lostDog, lostPurse, loudMusic, firstAid }

test.each(stations)('all jobs begin around the %s of Unna', (_, x, y) => {
  const village = town(x, y)
  for (const [name, make] of Object.entries({ ...kinds, toHospital })) {
    // Now and then no place is found, and the next kind is offered.
    const jobs = Array.from({ length: 6 }, () => make(village, village.man))
    expect(jobs.filter((job) => job).length, name).toBeGreaterThan(3)
    for (const job of jobs) {
      if (!job) continue
      const far = distance(job.at, village.man)
      expect(far, name).toBeGreaterThan(NEAR - 1)
      expect(far, name).toBeLessThan(FAR + 1)
      expect(job.at.x, name).toBeLessThan((UNNA + 600) * M)
    }
  }
})

test('in Mühlhausen nobody is taken to the hospital, but helped', () => {
  const village = town(866, 779)
  expect(toHospital(village, village.man)).toBeNull()
  const job = firstAid(village, village.man)!
  expect(job.at.x).toBeGreaterThan(UNNA * M)
})
