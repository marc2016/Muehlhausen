import { describe, expect, it } from 'vitest'

import { fits } from './player'
import { Pub } from './pub'

/** Every whole unit that can be walked to from a point. */
function walked(pub: Pub, x: number, y: number) {
  const seen = new Set<string>(),
    todo = [[x, y]]
  while (todo.length) {
    const [a, b] = todo.pop()!,
      key = `${a},${b}`
    if (seen.has(key) || !fits(pub, a, b)) continue
    seen.add(key)
    todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1])
  }
  return [...seen].map((key) => key.split(',').map(Number))
}

describe('Pub', () => {
  const ground = new Pub(0),
    cellar = new Pub(-1)

  it('lets the player walk from the door to the bar and to the stairs', () => {
    const points = walked(ground, ground.door!, ground.h - 4)
    expect(points.some(([x, y]) => ground.reach(x, y) === 'bar')).toBe(true)
    expect(points.some(([x, y]) => ground.onStairs(x, y - 3))).toBe(true)
    // Nobody gets behind the bar.
    expect(points.some(([x, y]) => x > 100 && x < 190 && y < 40)).toBe(false)
  })

  it('lets the player walk from the stairs to both lanes and back', () => {
    const points = walked(cellar, cellar.stairs, cellar.landing)
    for (const alley of cellar.alleys)
      expect(
        points.some(
          ([x, y]) => cellar.reach(x, y) && cellar.alleyAt(x) === alley,
        ),
      ).toBe(true)
    expect(points.some(([x, y]) => cellar.onStairs(x, y - 3))).toBe(true)
  })

  it('is a restaurant in Uelzen, without stairs', () => {
    const greek = new Pub(0, true),
      points = walked(greek, greek.door!, greek.h - 4)
    expect(points.some(([x, y]) => greek.reach(x, y) === 'bar')).toBe(true)
    expect(points.some(([x, y]) => greek.onStairs(x, y - 3))).toBe(false)
    expect(points.some(([x, y]) => x > 100 && x < 190 && y < 40)).toBe(false)
  })

  it('has a way out on the ground floor only', () => {
    expect(ground.blocked(ground.door!, ground.h + 2)).toBe(false)
    expect(cellar.door).toBeNull()
    expect(cellar.blocked(100, cellar.h + 2)).toBe(true)
  })
})
