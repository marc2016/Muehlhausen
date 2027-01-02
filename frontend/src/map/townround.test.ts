import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { png } from './png'
import { Service, TOWN_SWEEPING, townRound } from './service'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  }),
  round = townRound(map)

test('the narrow sweeper goes round inside the ring of Unna and hits nothing', () => {
  const names = new Set<string>()
  expect(round.length * 4).toBeGreaterThan(700 * M)
  for (let i = 0; i < round.length; i += 3) {
    const [x, y, a] = [round.x[i], round.y[i], round.angle[i]]
    names.add(map.street(x, y))
    for (const side of [-11, 0, 11])
      expect(
        map.blocked(x - Math.sin(a) * side, y + Math.cos(a) * side),
        `${x / M}, ${y / M}`,
      ).toBe(false)
  }
  for (const name of ['Markt', 'Schulstraße', 'Klosterstraße'])
    expect(names).toContain(name)
  for (const name of ['Nordring', 'Ostring', 'Südring', 'Westring'])
    expect(names).not.toContain(name)
})

test('its place follows from the time alone', () => {
  const make = () => new Service(map, [], TOWN_SWEEPING, round),
    [one, other] = [make(), make()]
  one.update(1000, null)
  other.update(900, null)
  other.update(1000, null)
  expect(one.out).toHaveLength(1)
  expect(one.out[0].x).toBeCloseTo(other.out[0].x)
  expect(one.out[0].size.width).toBe(22)
})
