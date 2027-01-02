import { expect, test } from 'vitest'

import { KINDS } from './kinds'
import { HEADINGS, paint } from './model'
import { lead, meant, NEAR, seenAt } from './squash'

const DOWN = Math.PI / 2,
  at = (angle: number) => ({ x: 100, y: 200, angle, speed: 0 })

test('to the side everything stays where it is', () => {
  expect(lead(100, 0)).toBe(0)
  expect(seenAt(at(0), 100, 50, 0)).toEqual([150, 200])
  expect(meant(at(0), 100, 207)).toBe(207)
})

test('down the screen a long vehicle is short, with its front near its place', () => {
  const [, front] = seenAt(at(DOWN), 200, 100, 0),
    [, rear] = seenAt(at(DOWN), 200, -100, 0)
  expect(front - rear).toBeCloseTo(200 * NEAR)
  expect(front).toBeGreaterThan(285)
  expect(front).toBeLessThanOrEqual(300)
  expect(meant(at(DOWN), 200, rear)).toBeCloseTo(100)
})

test('a short vehicle turns around its middle', () => {
  expect(lead(28, 1)).toBe(0)
  expect(lead(28, -1)).toBe(-0)
})

test('a picture is drawn from where its vehicle is', () => {
  const { empty, colours } = KINDS.bus,
    down = paint(empty, HEADINGS / 4, colours[0], 'body'),
    side = paint(empty, 0, colours[0], 'body')
  // The wheels at the front touch the ground near the real front.
  expect(down.canvas.height / 2 - down.dy).toBeGreaterThan(
    empty.length / 2 - 16,
  )
  expect(side.lead).toBe(0)
  expect(down.canvas.width).toBeLessThan(side.canvas.width / 2)
})
