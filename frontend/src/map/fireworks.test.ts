import { expect, test } from 'vitest'

import { Fireworks } from './fireworks'

const VIEW = { x: 100, y: 200, w: 640, h: 400 }

function sparks(fireworks: Fireworks) {
  const out: { x: number; y: number; alpha: number }[] = []
  fireworks.draw((x, y, _size, _colour, alpha) => out.push({ x, y, alpha }))
  return out
}

test('sends rockets up over the view and burns out again', () => {
  const fireworks = new Fireworks()
  for (let i = 0; i < 300; i++) fireworks.update(1 / 60, VIEW, 4)
  const seen = sparks(fireworks)
  expect(seen.length).toBeGreaterThan(50)
  for (const { x, y, alpha } of seen) {
    expect(x).toBeGreaterThan(VIEW.x - 60)
    expect(x).toBeLessThan(VIEW.x + VIEW.w + 60)
    expect(y).toBeGreaterThan(VIEW.y - 60)
    expect(alpha).toBeGreaterThanOrEqual(0)
    expect(alpha).toBeLessThanOrEqual(1)
  }

  for (let i = 0; i < 200; i++) fireworks.update(1 / 60, VIEW, 0)
  expect(sparks(fireworks)).toEqual([])
})

test('stays dark without rockets', () => {
  const fireworks = new Fireworks()
  for (let i = 0; i < 600; i++) fireworks.update(1 / 60, VIEW, 0)
  expect(sparks(fireworks)).toEqual([])
})

test('a rocket of a player rises from the hand and lights up what is around', () => {
  const heard: string[] = [],
    fireworks = new Fireworks(Math.random, (what) => heard.push(what))
  fireworks.launch(300, 400, VIEW)
  fireworks.update(0.01, VIEW, 0)
  expect(sparks(fireworks)[0].y).toBeCloseTo(400, -1)
  expect(fireworks.lamps()).toHaveLength(1)
  for (let i = 0; i < 60; i++) fireworks.update(1 / 60, VIEW, 0)
  expect(heard).toEqual(['rocket', 'bang'])
  expect(fireworks.lamps()[0].y).toBeLessThan(400 - 100)
  for (let i = 0; i < 200; i++) fireworks.update(1 / 60, VIEW, 0)
  expect(fireworks.lamps()).toEqual([])
  expect(sparks(fireworks)).toEqual([])
})
