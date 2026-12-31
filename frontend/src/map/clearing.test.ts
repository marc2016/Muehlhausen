import { expect, test } from 'vitest'

import type { Fleet } from '../vehicles/fleet'
import { KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { Clearing } from './clearing'

const plough = (): Vehicle => ({
  kind: 'gritter',
  size: KINDS.gritter.size,
  x: 300,
  y: 300,
  angle: 0,
  speed: 60,
  colour: 0,
})

test('a plough clears where its blade was, and only forwards', () => {
  const v = plough(),
    clearing = new Clearing(1e9),
    fleet = { clearing: () => [v] } as unknown as Fleet
  let now = 1e9
  const drive = (by: number) => {
    v.x += by
    clearing.update(fleet, (now += 0.1))
  }
  drive(0)
  for (let i = 0; i < 40; i++) drive(5)
  // The blade is 37 units ahead of the middle.
  expect(clearing.age(530, 300)).toBeLessThan(1)
  expect(clearing.age(400, 300)).toBeGreaterThan(1)
  expect(clearing.age(400, 300)).toBeLessThan(5)
  expect(clearing.age(400, 340)).toBe(Infinity)
  expect(clearing.age(560, 300)).toBe(Infinity)
  now += 50
  for (let i = 0; i < 40; i++) drive(-5)
  expect(clearing.age(400, 300)).toBeGreaterThan(50)
})
