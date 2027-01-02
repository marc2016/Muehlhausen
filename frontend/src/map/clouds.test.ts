import { expect, test, vi } from 'vitest'

vi.mock('phaser', () => ({ Textures: { FilterMode: {} } }))

import { cloudiness, KINDS, paintClouds, TILE, tileAt } from './clouds'
import { whole } from './scout'

const SUN = { grey: 0, rain: 0 },
  CLOUDS = { grey: 0.35, rain: 0 }

test('a sunny summer day has a few clouds, a cloudy one many', () => {
  expect(cloudiness('sommer', SUN, 50)).toEqual({ few: 1, many: 0 })
  expect(cloudiness('sommer', CLOUDS, 50)).toEqual({ few: 0, many: 1 })
})

test('no shadows of clouds at night, in the rain or in other seasons', () => {
  const none = { few: 0, many: 0 }
  expect(cloudiness('sommer', SUN, -5)).toEqual(none)
  expect(cloudiness('sommer', { grey: 0.95, rain: 0.7 }, 50)).toEqual(none)
  expect(cloudiness('sommer', { grey: 0.5, rain: 0.3 }, 50)).toEqual(none)
  for (const season of ['fruehling', 'herbst', 'winter', 'kahl'] as const)
    expect(cloudiness(season, SUN, 50)).toEqual(none)
})

test('the pictures cover as much as they should and repeat without a seam', () => {
  for (const kind of Object.values(KINDS)) {
    const dark = whole(paintClouds(kind))
    let sum = 0,
      seam = 0
    for (const a of dark) sum += a / 255
    for (let i = 0; i < TILE; i++)
      seam = Math.max(
        seam,
        Math.abs(dark[i * TILE] - dark[i * TILE + TILE - 1]),
        Math.abs(dark[i] - dark[(TILE - 1) * TILE + i]),
      )
    expect(Math.abs(sum / dark.length - kind.cover)).toBeLessThan(0.04)
    expect(seam).toBeLessThan(40)
  }
})

test('they lie on the map and drift to the east', () => {
  const [x, y] = tileAt(1000, 1000, 5000)
  // Somebody who walks on gets further in the picture.
  expect(tileAt(1008, 1000, 5000)[0]).toBeCloseTo(x + 1)
  // A second later the same cloud is further east and north.
  const [u, v] = tileAt(1000 + 28, 1000 - 8.8, 6000)
  expect(u).toBeCloseTo(x)
  expect(v).toBeCloseTo(y)
})
