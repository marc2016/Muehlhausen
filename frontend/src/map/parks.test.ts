import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { freeSeat, seatAt, standUp } from './bench'
import { donkeyFountain, rimSeats } from './donkeyFountain'
import { plantsOn } from './flora'
import { FLOWS, fountain } from './fountain'
import { CHUNK, GameMap, M, type World } from './map'
import type { PixelCanvas } from './pixels'
import { fits } from './player'
import { grey, png } from './png'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: new Uint8ClampedArray(0),
  }),
  seen = (c: unknown) => (c as PixelCanvas).data.join()

test('the water of the fountain moves, and in winter it is frozen', () => {
  const pictures = (season: 'sommer' | 'winter') =>
    new Set(
      Array.from({ length: FLOWS }, (_, beat) =>
        seen(fountain(season, beat).c),
      ),
    ).size
  expect(pictures('sommer')).toBe(FLOWS)
  expect(pictures('winter')).toBe(1)
})

test('nobody walks through the fountain', () => {
  const [, x, y] = world.things.find(([kind]) => kind === 'plaza_fountain')!
  expect(fits(map, x * M, (y - 2) * M)).toBe(false)
  expect(fits(map, x * M, (y + 1.5) * M)).toBe(true)
})

test('one gets up in front of every bench that faces a side', () => {
  const sides = map.seats.filter((seat) => seat.looks)
  expect(sides.some((seat) => seat.looks === 'right')).toBe(true)
  for (const seat of sides) {
    const up = standUp(map, seat)
    expect(Math.sign(up.x - seat.x), `${seat.x / M}, ${seat.y / M}`).toBe(
      seat.looks === 'right' ? 1 : -1,
    )
    expect(Math.abs(up.x - seat.x)).toBeLessThanOrEqual(2 * M)
  }
})

test('flowers grow in the beds of the parks', () => {
  for (const [ax, ay, bx, by] of world.beds!) {
    const x = ((ax + bx) / 2) * M,
      y = ((ay + by) / 2) * M
    expect(map.beds.bed(x, y)).toBe('border')
    const around = [-1, 0, 1].flatMap((v) =>
      [-1, 0, 1].flatMap((u) =>
        plantsOn(map, Math.floor(x / CHUNK) + u, Math.floor(y / CHUNK) + v),
      ),
    )
    expect(around.some((p) => map.beds.bed(p.x, p.y))).toBe(true)
  }
})

test('the water at the donkey moves, and in winter it is frozen', () => {
  const pictures = (season: 'sommer' | 'winter') =>
    new Set(
      Array.from({ length: FLOWS }, (_, beat) =>
        seen(donkeyFountain(season, beat).c),
      ),
    ).size
  expect(pictures('sommer')).toBe(FLOWS)
  expect(pictures('winter')).toBe(1)
})

test('one can sit on the rim of the donkey fountain and get up again', () => {
  const [, x, y] = world.things.find(([kind]) => kind === 'donkey_fountain')!,
    rim = rimSeats(x * M, y * M)
  expect(rim).toHaveLength(6)
  // Nobody gets through the basin.
  for (let aside = -4; aside <= 4; aside++)
    expect(fits(map, (x + aside) * M, (y - 2) * M)).toBe(false)
  for (const seat of rim) {
    expect(seatAt(map.seats, seat.x, seat.y)).toBeDefined()
    // Nobody who only walks by comes to sit.
    expect(fits(map, seat.x, seat.y)).toBe(false)
    const up = standUp(map, seat)
    expect(fits(map, up.x, up.y)).toBe(true)
    expect(Math.hypot(up.x - seat.x, up.y - seat.y)).toBeLessThan(20)
    // From there one sits down in the same place, or beside it if it is taken.
    expect(freeSeat(map.seats, up, [])).toBeDefined()
    expect(freeSeat(map.seats, up, [seat])).not.toEqual(seat)
  }
})
