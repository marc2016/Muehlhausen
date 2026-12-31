import { expect, test } from 'vitest'

import { Rain, shower, Splashes, steady, TILE } from './rain'

const view = { x: 100, y: 50, w: 320, h: 200 }

/** How many pixels of a picture of the rain have a drop. */
const wet = (data: Uint8ClampedArray) =>
  data.reduce((sum, value, i) => sum + (i % 4 === 3 && value ? 1 : 0), 0)

test('the rain stays in the village when the view moves, and falls', () => {
  const rain = new Rain()
  rain.update(0, view, 1, 0.2)
  const [{ x, y }] = rain.layers
  // The picture is laid out from the corner of the view, so it begins 60 pixels later.
  rain.update(0, { ...view, x: view.x + 30 }, 1, 0.2)
  expect(wrapped(rain.layers[0].x - x)).toBeCloseTo(60)
  expect(rain.layers[0].y).toBeCloseTo(y)
  rain.update(0.05, { ...view, x: view.x + 30 }, 1, 0)
  // It falls, so the picture begins further up; the near drops fall faster.
  expect(wrapped(rain.layers[0].y - y)).toBeCloseTo(TILE - 28.2)
  expect(wrapped(rain.layers[1].y - y)).toBeCloseTo(TILE - 34.8)
})

const wrapped = (n: number) => ((n % TILE) + TILE) % TILE

test('harder rain has more and longer drops, and wind slants them', () => {
  expect(wet(shower(0, 0.2, true))).toBe(0)
  const light = shower(0.25, 0.2, true),
    hard = shower(1, 0.2, true)
  expect(wet(hard)).toBeGreaterThan(4 * wet(light))
  // Without wind each drop is in one column; with wind it takes several.
  const columns = (data: Uint8ClampedArray) => {
    const used = new Set<number>()
    data.forEach((value, i) => {
      if (i % 4 === 3 && value) used.add((i / 4) % TILE)
    })
    return used.size
  }
  expect(columns(shower(0.25, 0.5, true))).toBeGreaterThan(
    columns(shower(0.25, 0, true)),
  )
  expect(steady(0.51, 0.31)).toEqual(steady(0.6, 0.29))
})

test('water sprays up from a puddle and falls back', () => {
  const splashes = new Splashes(),
    count = () => {
      let n = 0
      splashes.drawSpray(0.5, () => n++)
      return n
    }
  splashes.burst(10, 10, 1)
  splashes.update(0.05, view)
  const many = count()
  expect(many).toBeGreaterThan(10)
  for (let i = 0; i < 30; i++) splashes.update(0.05, view)
  expect(count()).toBe(0)
})
