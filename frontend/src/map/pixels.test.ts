import { expect, test } from 'vitest'

import { mk, outline, put, R, raw } from './art'
import { PixelCanvas } from './pixels'
import { LARGE } from './works'

// Without a document, as here and in the worker, the art is drawn on a PixelCanvas.
const at = (
  c: { width: number; data?: Uint8ClampedArray },
  x: number,
  y: number,
) => [
  ...(c as unknown as PixelCanvas).data
    .slice((y * c.width + x) * 4)
    .slice(0, 4),
]

test('boxes cover whole pixels, and shades let through what is below', () => {
  const [c, g] = mk(4, 4)
  expect(c).toBeInstanceOf(PixelCanvas)
  R(g, 0, 0, 2, 2, '#f00')
  R(g, 1, 0, 1, 2, 'rgba(0,0,255,.5)')
  expect(at(c, 0, 0)).toEqual([255, 0, 0, 255])
  expect(at(c, 2, 3)).toEqual([128, 0, 128, 255])
  expect(at(c, 4, 0)).toEqual([0, 0, 0, 0])
})

test('pictures keep their pixels when they are doubled or mirrored', () => {
  const [small, q] = raw(2, 1)
  q.fillStyle = '#00ff00'
  q.fillRect(0, 0, 1, 1)
  q.fillStyle = '#0000ff'
  q.fillRect(1, 0, 1, 1)
  small.w = 2
  small.h = 1
  const [c, g] = mk(4, 1)
  put(g, small, 0, 0)
  g.translate(4, 0)
  g.scale(-1, 1)
  put(g, small, 0, 0)
  expect(
    [0, 1, 2, 3, 4, 5, 6, 7].map((x) => (at(c, x, 0)[1] ? 'g' : 'b')),
  ).toEqual([...'ggbbbbgg'])
})

test('shapes of one path do not get darker where they overlap', () => {
  const [c, g] = raw(8, 8)
  g.globalAlpha = 0.5
  g.fillStyle = '#000000'
  g.beginPath()
  g.rect(0, 0, 5, 8)
  g.rect(3, 0, 5, 8)
  g.fill()
  expect(at(c, 4, 4)).toEqual(at(c, 1, 1))
  expect(at(c, 4, 4)[3]).toBe(128)
})

test('an outline surrounds a picture', () => {
  const [c, g] = mk(2, 2)
  R(g, 0, 0, 2, 2, '#ffffff')
  const framed = outline(c, '#102030')
  expect(at(framed, 1, 3)).toEqual([16, 32, 48, 255])
  expect(at(framed, 2, 2)).toEqual([255, 255, 255, 255])
  expect(at(framed, 0, 3)).toEqual([0, 0, 0, 0])
})

test.each(Object.keys(LARGE))('a helper can draw %s', (kind) => {
  // A command that the PixelCanvas lacks stops the helper, and the ground is
  // drawn by the game itself from then on.
  for (const season of ['sommer', 'winter'] as const) {
    const { c } = LARGE[kind](season, 0)
    expect(c.width).toBeGreaterThan(0)
  }
})
