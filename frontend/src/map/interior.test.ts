import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { doorsOf } from './houses'
import { Interior } from './interior'
import type { World } from './map'
import { fits } from './player'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
/** Every home of the village, with its number and its door. */
const homes = world.buildings.flatMap((b, id) =>
  b.form === 'haus' ? doorsOf(b).map((_, door) => ({ b, id, door })) : [],
)
const layout = ({ b, id, door }: (typeof homes)[number]) =>
  // Some with the beds of children
  new Interior(b, id, door, id % 3)

test('a home is the same on every visit, and homes differ', () => {
  expect(homes.length).toBeGreaterThan(400)
  for (const home of homes) expect(layout(home)).toEqual(layout(home))

  const kinds = new Set(homes.map((home) => JSON.stringify(layout(home))))
  expect(kinds.size).toBe(homes.length)
})

test('every home has a kitchen and a bedroom, and a large one more', () => {
  const counts = new Set<number>()
  for (const home of homes) {
    const kinds = layout(home).rooms.map((room) => room.kind)
    expect(kinds).toContain('kitchen')
    expect(kinds).toContain('bedroom')
    counts.add(kinds.length)
  }
  expect([...counts].sort()).toEqual([2, 3, 4])
})

test('furniture stands inside its room and not in other furniture', () => {
  for (const home of homes) {
    const { rooms, pieces } = layout(home)
    for (const p of pieces) {
      expect(
        rooms.some((r) => p.x >= r.x && p.x + p.w <= r.x + r.w),
        p.kind,
      ).toBe(true)
      for (const q of pieces)
        if (p !== q)
          expect(
            p.x < q.x + q.w &&
              q.x < p.x + p.w &&
              p.y - p.d < q.y &&
              q.y - q.d < p.y,
            `${p.kind} in ${q.kind}`,
          ).toBe(false)
    }
  }
})

test('every room can be reached from the door, and the door from there', () => {
  for (const home of homes) {
    const house = layout(home),
      reached = new Set<string>(),
      next = [[house.door, house.h - 2]]
    while (next.length) {
      const [x, y] = next.pop()!,
        key = `${x},${y}`
      if (reached.has(key) || !fits(house, x, y)) continue
      reached.add(key)
      next.push([x + 4, y], [x - 4, y], [x, y + 4], [x, y - 4])
    }
    const points = [...reached].map((key) => key.split(',').map(Number))
    // Out through the door, and well into every room.
    expect(points.some(([, y]) => y > house.h + 6)).toBe(true)
    for (const room of house.rooms)
      expect(
        points.some(([x, y]) => x > room.x && x < room.x + room.w && y < 45),
        room.kind,
      ).toBe(true)
  }
})
