import { expect, test } from 'vitest'

import { Rain, Splashes } from './rain'

const view = { x: 100, y: 50, w: 320, h: 200 }

const drawn = (rain: Rain, at = view, strength = 1, grain = 1) => {
  const all: [number, number][] = []
  rain.draw(at, grain, strength, 0.2, 0.5, (x, y) => all.push([x, y]))
  return all
}

test('drops fall, do not move along with the player and are more in harder rain', () => {
  const rain = new Rain(() => 0.5)
  rain.update(0, view, 1, 0.2)
  const [[x, y]] = drawn(rain),
    moved = { ...view, x: view.x + 30 }
  rain.update(0, moved, 1, 0.2)
  expect(drawn(rain, moved)[0][0]).toBeCloseTo(x)
  rain.update(0.05, moved, 1, 0.2)
  expect(drawn(rain, moved)[0][1]).toBeGreaterThan(y)
  expect(drawn(rain, view, 0)).toHaveLength(0)
  expect(drawn(rain, view, 0.3).length).toBeLessThan(drawn(rain).length)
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
