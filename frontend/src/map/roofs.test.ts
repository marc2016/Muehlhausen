import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { type Roof, roofOf } from './houses'
import type { Building, World } from './map'
import { roofPlan } from './roofs'

const house: Building = {
  x: 10,
  y: 10,
  w: 12,
  h: 10,
  form: 'haus',
  wall: 'weiss',
  roof: 'rot',
  shape: 'gabled',
  ridge: 'side',
  floors: 2,
}

test('leaves the roof of a house of usual depth as it is', () => {
  expect(roofPlan(106, 60, false, false, 1)).toMatchObject({
    kind: 'slope',
    front: 60,
    rest: 0,
  })
  expect(roofPlan(106, 90, true, false, 1)).toMatchObject({
    front: 90,
    rest: 0,
  })
})

test('builds up a deep roof from parts that fill its whole depth', () => {
  expect(roofPlan(106, 110, false, false, 1).kind).toBe('ridge')
  expect(roofPlan(306, 383, false, false, 1).kind).toBe('crown')
  const narrow = roofPlan(74, 200, false, false, 1)
  expect(narrow.front + narrow.back + narrow.rest).toBe(200)
  const gable = roofPlan(130, 400, true, false, 1)
  expect(gable.front + gable.rest).toBe(400)
  expect(roofPlan(306, 383, false, true, 1).kind).toBe('slope')
})

test('no slope on the map is stretched', () => {
  const { buildings } = JSON.parse(
      readFileSync('public/map/world.json', 'utf8'),
    ) as World,
    long = buildings.filter((b, i) => {
      const roof = b.ridge === 'side' && b.shape !== 'flat' && roofOf(b, i)
      return b.form === 'haus' && roof && roof.h > 84
    })
  expect(buildings.length).toBeGreaterThan(1000)
  expect(long).toEqual([])
})

test('keeps the chimney at the ridge of the front slope', () => {
  const at = (h: number) => roofOf({ ...house, w: 30, h }, 1) as Roof,
    deep = at(50)
  expect(deep.low - deep.chimney!.y).toBeLessThan(80)
  expect(deep.chimney!.y).toBeLessThan(deep.low - deep.h)
  // The lower edge stays where the wall begins.
  expect((10 + 50) * 8 - deep.low).toBe((10 + 10) * 8 - at(10).low)
})
