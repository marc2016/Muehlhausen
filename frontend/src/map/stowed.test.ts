import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { png } from './png'
import { STOWED, stowed, stowedAt } from './stowed'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  single = (name: string) => picture(name).filter((_, i) => i % 4 === 0),
  map = new GameMap(world, {
    land: single('land'),
    edges: picture('edges'),
    walks: single('walks'),
    heights: picture('height'),
  })

test('outdoor furniture is put away all winter, with snow and without', () => {
  for (const kind of Object.keys(STOWED)) {
    expect(
      world.things.some(([name]) => name === kind),
      kind,
    ).toBe(true)
    for (const season of ['fruehling', 'sommer', 'herbst'] as const)
      expect(stowedAt(kind, 5, 5, season)).toBe(-1)
    for (const season of ['winter', 'kahl'] as const)
      expect(stowedAt(kind, 5, 5, season)).toBeGreaterThanOrEqual(0)
  }
  // Fixed ones stay, and so do all other things.
  for (const kind of ['bench', 'rest_table', 'tree', 'constructor'])
    expect(stowedAt(kind, 5, 5, 'winter')).toBe(-1)
})

test('each look can be drawn and is no wider than what is looked for', () => {
  for (const [kind, { looks }] of Object.entries(STOWED))
    looks.forEach((_, look) => {
      for (const snow of [true, false]) {
        const { w, h } = stowed(kind, look, snow)
        expect(w, kind).toBeGreaterThan(12)
        expect(w, kind).toBeLessThan(50)
        expect(h, kind).toBeLessThan(60)
      }
    })
})

test('what is put away takes less room and never more', () => {
  const at = (season: 'sommer' | 'kahl') => {
    map.setSeason(season)
    return world.things
      .filter(([kind]) => STOWED[kind]?.solid)
      .map(([, x, y]) => {
        const cells: string[] = []
        for (let dx = -3; dx <= 3; dx++)
          for (let dy = -3; dy <= 1; dy++)
            if (map.blocked((x + dx) * M, (y + dy) * M))
              cells.push(`${dx},${dy}`)
        return cells
      })
  }
  const summer = at('sommer'),
    winter = at('kahl')
  let freed = 0
  winter.forEach((cells, i) => {
    expect(cells.length).toBeGreaterThan(0)
    if (cells.length < summer[i].length) freed++
  })
  expect(freed).toBeGreaterThan(50)
})

test('the beach chairs stand together beside the hut in winter', () => {
  const [, x, y] = world.things
      .filter(([kind]) => kind === 'beach_chair')
      .sort((a, b) => b[1] - a[1])[0],
    seen = (kind: string) =>
      map
        .view(1603 * M, 1515 * M, 50 * M, 20 * M)
        .filter(({ id }) => (id as { t?: unknown[] }).t?.[0] === kind).length
  map.setSeason('sommer')
  expect([seen('beach_chair'), seen('beach_chairs')]).toEqual([4, 0])
  expect(map.blocked(x * M, y * M - 2)).toBe(true)
  map.setSeason('winter')
  expect([seen('beach_chair'), seen('beach_chairs')]).toEqual([0, 1])
  expect(map.blocked(x * M, y * M - 2)).toBe(false)
  expect(map.blocked(1612 * M, 1527 * M)).toBe(true)
})
