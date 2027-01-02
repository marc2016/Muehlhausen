import { expect, test } from 'vitest'

import { IceWalk } from './icewalk'
import { type Obstacles, SPEED, type Walker } from './player'

const free: Obstacles = { blocked: () => false }

/** Somebody who walks with this frame rate; ice lies where `icy` says so. */
function someone(
  icy: (x: number) => boolean = () => true,
  rate = 60,
  map = free,
) {
  const man: Walker = { x: 0, y: 0, side: 0, step: 0 },
    steps = new IceWalk()
  return {
    man,
    steps,
    go(dx: number, dy: number, seconds: number, pace = 1) {
      for (let i = 0; i < Math.round(seconds * rate); i++)
        steps.walk(map, icy(man.x), man, dx, dy, 1 / rate, pace)
    },
  }
}

test('on ice somebody glides on a little after stopping, with still legs', () => {
  const { man, go } = someone()
  go(1, 0, 2)
  const { x } = man
  go(0, 0, 0.1)
  expect(man.x).toBeGreaterThan(x + 3)
  expect(man.step).toBe(0)
  go(0, 0, 2)
  const far = man.x - x
  expect(far).toBeGreaterThan(16)
  expect(far).toBeLessThan(30)
  go(0, 0, 1)
  expect(man.x - x).toBe(far)
})

test('sprinting glides further than walking', () => {
  const far = (pace: number) => {
    const { man, go } = someone()
    go(1, 0, 2, pace)
    const { x } = man
    go(0, 0, 2)
    return man.x - x
  }
  expect(far(1.7)).toBeGreaterThan(far(1) * 1.5)
})

test('somebody who turns on ice drifts on in the old direction, but soon goes the new one', () => {
  const { man, go } = someone()
  go(1, 0, 2)
  const { x } = man
  go(-1, 0, 0.1)
  expect(man.side).toBe(1)
  expect(man.x).toBeGreaterThan(x)
  go(-1, 0, 1)
  expect(man.x).toBeLessThan(x)
})

test('nobody gets faster on ice than elsewhere', () => {
  const { man, go } = someone()
  go(1, 1, 3)
  const { x, y } = man
  go(1, 1, 1)
  expect(Math.hypot(man.x - x, man.y - y)).toBeCloseTo(SPEED, 1)
})

test('without ice somebody stops at once', () => {
  const { man, go } = someone(() => false)
  go(1, 0, 1)
  expect(man.x).toBeCloseTo(SPEED)
  const { x } = man
  go(0, 0, 1)
  expect(man.x).toBe(x)
})

test('whoever runs onto the ice glides, and stops where it ends', () => {
  const on = someone((x) => x > 70)
  on.go(1, 0, 1)
  on.go(0, 0, 1)
  expect(on.man.x).toBeGreaterThan(SPEED + 15)
  const off = someone((x) => x < 80)
  off.steps.walk(free, false, off.man, 1, 0, 1)
  off.go(0, 0, 1)
  expect(off.man.x).toBeGreaterThan(80)
  expect(off.man.x).toBeLessThan(82)
})

test('something in the way ends the gliding', () => {
  const { man, go } = someone(() => true, 60, { blocked: (x) => x > 60 })
  go(1, 0, 2)
  expect(man.x).toBeLessThanOrEqual(55)
  const { x } = man
  go(0, 1, 0.5)
  expect(man.x).toBeCloseTo(x, 0)
  expect(man.y).toBeGreaterThan(10)
})

test('whoever is put elsewhere or sits down does not glide', () => {
  const moved = someone()
  moved.go(1, 0, 1)
  moved.man.x = 500
  moved.go(0, 0, 1)
  expect(moved.man.x).toBe(500)
  const sat = someone()
  sat.go(1, 0, 1)
  const { x } = sat.man
  sat.steps.stop()
  sat.go(0, 0, 1)
  expect(sat.man.x).toBe(x)
})

test('the frame rate does not change how far somebody glides', () => {
  const far = (rate: number) => {
    const { man, go } = someone(() => true, rate)
    go(1, 0, 1)
    go(0, 0, 0.5)
    return man.x
  }
  expect(far(120)).toBeCloseTo(far(30), 5)
})

test('a slow frame that the game cuts into small steps changes nothing', () => {
  const man: Walker = { x: 0, y: 0, side: 0, step: 0 },
    steps = new IceWalk(),
    // As the game does it: what is left at the end can be almost nothing.
    frame = (dx: number, delta: number) => {
      for (let left = delta; left > 0; left -= 1 / 60)
        steps.walk(free, true, man, dx, 0, Math.min(left, 1 / 60))
    }
  for (let i = 0; i < 20; i++) frame(1, 0.1)
  // Two seconds, without what the slow start takes.
  expect(man.x).toBeCloseTo(SPEED * (2 - 0.3), 0)
  const { x } = man
  for (let i = 0; i < 20; i++) frame(0, 0.1)
  expect(man.x - x).toBeGreaterThan(20)
})
