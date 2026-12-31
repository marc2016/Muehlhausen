import { expect, test } from 'vitest'

import type { Canvas } from '../map/art'
import { Album, MOST } from './album'

const picture = () => ({
  canvas: { width: 256, height: 256 } as Canvas,
  dx: 0,
  dy: 0,
})

test('ten vehicles that turn all the way round stay within the limit', () => {
  const album = new Album()
  for (let vehicle = 0; vehicle < 10; vehicle++)
    for (let heading = 0; heading < 32; heading++) {
      album.next()
      album.get(`${vehicle},${heading}`, picture)
      expect(album.bytes).toBeLessThanOrEqual(MOST)
    }
})

test('what is seen in every frame is never drawn again', () => {
  const album = new Album()
  let drawn = 0
  const parked = () => (drawn++, picture())
  for (let frame = 0; frame < 300; frame++) {
    album.next()
    album.get('parked', parked)
    album.get(`${frame}`, picture)
  }
  expect(drawn).toBe(1)
})

test('all that is in view stays, even if it is more than the limit', () => {
  const album = new Album()
  let drawn = 0
  for (let frame = 0; frame < 3; frame++) {
    album.next()
    for (let i = 0; i < 100; i++) album.get(`${i}`, () => (drawn++, picture()))
  }
  expect(drawn).toBe(100)
})
