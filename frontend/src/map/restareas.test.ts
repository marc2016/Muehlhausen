import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Highway } from '../vehicles/highway'
import { GameMap, M, type World } from './map'
import { png } from './png'
import { REST_THINGS, toiletHouse } from './restareas'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  load = (name: string) => png(`public/map/${name}.png`),
  one = (data: Uint8ClampedArray) => data.filter((_, i) => i % 4 === 0),
  map = new GameMap(world, {
    land: one(load('land')),
    edges: load('edges'),
    walks: one(load('walks')),
    heights: load('height'),
  })

/** Every place around the rest areas that one reaches on foot from a path, in metres. */
function reached(from: [number, number]) {
  const key = (x: number, y: number) => x * 10_000 + y,
    seen = new Set([key(...from)]),
    open = [from]
  for (let at = open.pop(); at; at = open.pop())
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const x = at[0] + dx,
        y = at[1] + dy
      if (x < 560 || x > 1300 || y < 2200 || y > 2540) continue
      if (seen.has(key(x, y))) continue
      if (
        map.blocked((x + 0.5) * M, (y + 0.5) * M) ||
        map.blocked((at[0] + 0.5 + dx / 2) * M, (at[1] + 0.5 + dy / 2) * M)
      )
        continue
      seen.add(key(x, y))
      open.push([x, y])
    }
  return (x: number, y: number) => seen.has(key(Math.floor(x), Math.floor(y)))
}

test('both rest areas can be reached, but never the motorway itself', () => {
  const on = reached([633, 2330])
  for (const { look, x, y, w, h } of world.buildings)
    if (look === 'toilets') expect(on(x + w / 2, y + h + 1.5)).toBe(true)
  const way = new Highway(map)
  for (const { s, x, y } of way.lanes(1_800_000_000))
    // On the viaducts one is below them.
    if (s >= 0 && x > 450 * M && x < 1060 * M)
      expect(on(x / M, y / M), `${x / M}, ${y / M}`).toBe(false)
})

test('toilets have their doors, also in winter and at night', () => {
  const b = world.buildings.filter(({ look }) => look === 'toilets')
  expect(b).toHaveLength(2)
  const looks = [
    [false, false],
    [true, false],
    [false, true],
  ].map(
    // prettier-ignore
    ([snow, lit]) => toiletHouse(b[0], snow, lit),
  )
  for (const { c } of looks) expect(c.width).toBeGreaterThan(b[0].w * 8)
  expect(Object.keys(REST_THINGS).length).toBeGreaterThan(3)
})
