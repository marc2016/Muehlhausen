import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { drive, type Ground, type Motion, type Towed } from '../vehicles/drive'
import { KINDS } from '../vehicles/kinds'
import { TRAILER } from '../vehicles/trailer'
import { Gates } from './gates'
import { M, type World } from './map'

const world = JSON.parse(
  readFileSync(new URL('../../public/map/world.json', import.meta.url), 'utf8'),
) as World

/** All gates of the map, closed or open. */
function gates(closed: boolean) {
  const all = new Gates({ world, season: 'sommer' })
  all.update(100, () => closed)
  return all
}
const ground = (all: Gates): Ground => ({
  blocked: () => false,
  road: () => true,
  bars: (from, to) => all.stops(from, to),
})
const count = world.gates!.length

/** A vehicle so many units outside the middle of an arm, or inside, facing the track. */
function before(all: Gates, n: number, far: number) {
  const { x, y, way, long, middle } = all.list[n],
    side = way === 2 ? Math.sign(middle[0] - x) : Math.sign(middle[1] - y),
    at: Motion =
      way === 2
        ? {
            x: x - side * far,
            y: y + long / 2,
            angle: side > 0 ? 0 : Math.PI,
            speed: 0,
          }
        : {
            x: x + (way * long) / 2,
            y: y - side * far,
            angle: (side * Math.PI) / 2,
            speed: 0,
          },
    /** How far it is beyond the arm. */
    past = () => (way === 2 ? (at.x - x) * side : (at.y - y) * side)
  return { at, past }
}

test.each(['car', 'bus', 'bicycle', 'skateboard'] as const)(
  'a closed gate stops a %s, an open one does not',
  (kind) => {
    const { size } = KINDS[kind]
    for (const closed of [true, false])
      for (let n = 0; n < count; n++) {
        const all = gates(closed),
          { at, past } = before(all, n, 20 * M),
          [dx, dy] = [Math.cos(at.angle), Math.sin(at.angle)]
        // Also where the game stutters
        for (let i = 0; i < 60; i++) drive(ground(all), at, size, dx, dy, 0.1)
        if (closed) {
          expect(past()).toBeLessThan(0)
          expect(past()).toBeGreaterThan(-size.length / 2 - 3 * M)
        } else expect(past()).toBeGreaterThan(0)
      }
  },
)

test('whoever is between closed gates gets off the track', () => {
  for (let n = 0; n < count; n++) {
    const all = gates(true),
      { at, past } = before(all, n, -5 * M),
      [dx, dy] = [-Math.cos(at.angle), -Math.sin(at.angle)]
    at.angle += Math.PI
    for (let i = 0; i < 120; i++)
      drive(ground(all), at, KINDS.car.size, dx, dy, 1 / 30)
    expect(past()).toBeLessThan(-5 * M)
  }
})

test('an arm that comes down on a vehicle does not hold it', () => {
  for (const way of [1, -1]) {
    const all = gates(true),
      { at, past } = before(all, 0, 0),
      [dx, dy] = [Math.cos(at.angle) * way, Math.sin(at.angle) * way]
    for (let i = 0; i < 90; i++)
      drive(ground(all), at, KINDS.car.size, dx, dy, 1 / 30)
    expect(past() * way).toBeGreaterThan(3 * M)
  }
})

test('a trailer does not get through backwards, and follows its tractor out', () => {
  const all = gates(true),
    { size } = KINDS.tractor,
    trailer = TRAILER,
    hitched = (at: Motion): Towed => ({
      at: {
        ...at,
        x: at.x + Math.cos(at.angle) * (size.hitch! - trailer.eye!),
        y: at.y + Math.sin(at.angle) * (size.hitch! - trailer.eye!),
      },
      size: trailer,
    })
  const back = before(all, 0, 25 * M)
  back.at.angle += Math.PI
  const rear = hitched(back.at)
  for (let i = 0; i < 400; i++)
    drive(ground(all), back.at, size, 0, 0, 1 / 30, rear, { gas: -1, turn: 0 })
  expect(rear.at.y - all.list[0].y).toBeLessThan(0)
  expect(back.past()).toBeGreaterThan(-25 * M)

  // The tractor is already past the arm, its trailer still under it.
  const out = before(all, 0, -4 * M),
    behind = hitched(out.at)
  for (let i = 0; i < 60; i++)
    drive(ground(all), out.at, size, 0, 0, 1 / 30, behind, { gas: 1, turn: 0 })
  expect(out.past()).toBeGreaterThan(10 * M)
})
