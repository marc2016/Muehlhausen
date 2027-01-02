import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { ofEstate } from './halls'
import type { World } from './map'
import { fits } from './player'
import { Stable } from './stable'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
const stable = new Stable()

/** Everywhere the player gets to from the door of the cow barn. */
function reached() {
  const seen = new Set<string>(),
    next = [[stable.door, stable.h - 2]]
  while (next.length) {
    const [x, y] = next.pop()!,
      key = `${x},${y}`
    if (seen.has(key) || !fits(stable, x, y)) continue
    seen.add(key)
    next.push([x + 4, y], [x - 4, y], [x, y + 4], [x, y - 4])
  }
  return [...seen].map((key) => key.split(',').map(Number))
}

test('the farm has what its aerial image shows', () => {
  const looks = world.buildings
    .filter(
      (b) =>
        b.x >= 0 && b.look !== 'station' && b.look !== 'shed' && !ofEstate(b),
    )
    .flatMap(({ look }) =>
      look &&
      ![
        'school',
        'fire',
        'kita',
        'parish',
        'toilets',
        'club',
        'changing',
        'byre',
      ].includes(look)
        ? look
        : [],
    )
    .sort()
  expect(looks).toEqual([
    'cows',
    'dung',
    'hens',
    'machines',
    'silo',
    'silo',
    'slurry',
    'straw',
  ])
})

test('the player gets into the cow barn and out again', () => {
  const places = reached()
  expect(places.some(([, y]) => y > stable.h + 6)).toBe(true)
  expect(places.some(([, y]) => y < 40)).toBe(true)
  // The cows have their side for themselves.
  for (const [x] of places) expect(x > 140 && x < 204).toBe(true)
})

test('every cow at the rails can be petted, and the others cannot', () => {
  const places = reached(),
    petted = new Set(places.map(([x, y]) => stable.near({ x, y })))
  petted.delete(undefined)
  const eating = stable.cows.filter((c) => c.doing === 'eating')
  expect(eating.length).toBeGreaterThan(6)
  expect(petted).toEqual(new Set(eating))
  expect(stable.cows.length).toBeGreaterThan(12)
})

test('no cow stands in another', () => {
  for (const a of stable.cows)
    for (const b of stable.cows)
      if (a !== b)
        expect(Math.abs(a.x - b.x) > 40 || Math.abs(a.y - b.y) > 20).toBe(true)
})
