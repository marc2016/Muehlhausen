import { expect, test } from 'vitest'

import type { Lying } from '../map/snow'
import type { Weather } from '../map/weather'
import { SnowCaps } from './snowcaps'

const HOUR = 3_600_000

/** A clock that a test sets by hand: in it snow falls as hard as `snow` says. */
function sky(
  lying: (at: number) => Lying | null,
  falls: (at: number) => number,
) {
  const clock = {
    now: 100 * HOUR,
    real: () => clock.now,
    snowOf: lying,
    weatherOf: (at: number) => ({ snow: falls(at), rain: 0 }) as Weather,
  }
  return clock
}
const car = (x: number) => ({ x, y: 0 })

test('the longer it snows, the more lies on a parked car', () => {
  const clock = sky(
      () => 'liegt',
      () => 1,
    ),
    caps = new SnowCaps(clock),
    parked = car(0),
    moved = car(500),
    all = [parked, moved]
  caps.update(all)
  expect(caps.level(parked)).toBe(4)

  // It falls off on the way, not at once.
  moved.x += 50
  caps.update(all)
  expect(caps.level(moved)).toBeGreaterThan(0)
  expect(caps.level(moved)).toBeLessThan(4)
  moved.x += 200
  caps.update(all)
  expect(caps.level(moved)).toBe(0)
  expect(caps.level(parked)).toBe(4)

  const seen = []
  for (let i = 0; i < 70; i++) {
    clock.now += 10_000
    caps.update(all)
    seen.push(caps.level(moved))
  }
  expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4])
})

test('snow that lies stays when no more falls', () => {
  const clock = sky(
      () => 'liegt',
      () => 0,
    ),
    caps = new SnowCaps(clock),
    parked = car(0)
  for (let i = 0; i < 5; i++, clock.now += HOUR) caps.update([parked])
  expect(caps.level(parked)).toBe(4)
})

test('it melts in the thaw and is gone without snow', () => {
  const turn = 101 * HOUR,
    clock = sky(
      (at) => (at < turn ? 'liegt' : at < turn + 24 * HOUR ? 'taut' : 'keiner'),
      () => 0,
    ),
    caps = new SnowCaps(clock),
    parked = car(0)
  caps.update([parked])
  clock.now = turn + 600_000
  caps.update([parked])
  expect([1, 2, 3]).toContain(caps.level(parked))
  clock.now = turn + 1_300_000
  caps.update([parked])
  expect(caps.level(parked)).toBe(0)
  clock.now = turn + 30 * HOUR
  caps.update([parked])
  expect(caps.level(parked)).toBe(0)
})

test('a game that begins in the thaw or in summer shows no snow', () => {
  for (const lying of ['taut', 'keiner', null] as const) {
    const caps = new SnowCaps(
        sky(
          () => lying,
          () => 1,
        ),
      ),
      parked = car(0)
    caps.update([parked])
    expect(caps.level(parked)).toBe(0)
  }
})
