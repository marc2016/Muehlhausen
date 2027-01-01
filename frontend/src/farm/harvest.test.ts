import { expect, test, vi } from 'vitest'

import { M } from '../map/map'
import { KINDS, type KindName } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import type { Bale, Done } from './fields'
import { FARMS, Harvest } from './harvest'

const vehicle = (kind: KindName, x: number, y: number): Vehicle => ({
  kind,
  x,
  y,
  angle: 0,
  speed: 0,
  size: KINDS[kind].size,
  colour: 0,
})

function farm(...vehicles: Vehicle[]) {
  const bales: Bale[] = [],
    fleet = {
      vehicles,
      driven: vehicles[0] as Vehicle | null,
      moved: (v: Vehicle) => v === fleet.driven,
    },
    send = vi.fn(() => true),
    earn = vi.fn((tenths: number) => tenths),
    say = vi.fn(),
    lead = vi.fn(),
    harvest = new Harvest({
      fields: { bales },
      fleet,
      send,
      earn,
      say,
      lead,
      sound: () => {},
    }),
    own = (v: unknown) => v === fleet.driven || v === fleet.driven?.tows
  return {
    bales,
    fleet,
    send,
    earn,
    say,
    lead,
    harvest,
    reap: (picked: number, at = vehicles[0]) =>
      harvest.update(
        0.1,
        [{ at, job: 'reap', count: picked, picked, crop: 'grain' } as Done],
        own,
      ),
    wait(seconds: number) {
      for (let i = 0; i < seconds * 10; i++) harvest.update(0.1, [], own)
    },
  }
}

test('a harvester fills up, and then the tipper beside it', () => {
  const combine = vehicle('combine', 500, 500),
    tipper = vehicle('tipper', 500, 900),
    { reap, wait, harvest, say, lead, earn, send } = farm(combine, tipper)
  reap(12_000)
  expect(harvest.level(combine)).toBeCloseTo(0.5)
  expect(harvest.done('reap')).toBe(12_000)
  reap(13_000)
  reap(1000)
  expect(harvest.level(combine)).toBe(1)
  expect(say).toHaveBeenCalledTimes(1)
  expect(lead.mock.calls[0][1]).toBe(tipper)
  wait(1)
  expect(tipper.harvest).toBeUndefined()
  tipper.y = 540
  wait(1)
  expect(harvest.streams).toHaveLength(1)
  wait(5)
  expect(harvest.streams).toHaveLength(0)
  expect(harvest.level(combine)).toBe(0)
  expect(tipper.harvest).toEqual({ step: 4, crop: 'grain' })
  expect(earn.mock.calls.reduce((sum, [n]) => sum + n, 0)).toBe(10)
  const told = (v: number) =>
    (send.mock.calls as unknown as number[][])
      .filter(([one]) => one === v)
      .reduce((sum, [, , by]) => sum + by, 0)
  expect(told(0)).toBeCloseTo(0)
  expect(told(1)).toBeCloseTo(1)
})

test('different crops are not mixed', () => {
  const combine = vehicle('combine', 500, 500),
    tipper = vehicle('tipper', 500, 540),
    { reap, wait, harvest } = farm(combine, tipper)
  harvest.hear({ loads: [{ vehicle: 1, what: 2, amount: 0.5 }] })
  expect(tipper.harvest).toEqual({ step: 2, crop: 'beets' })
  reap(12_000)
  wait(2)
  expect(harvest.level(combine)).toBeCloseTo(0.5)
  expect(harvest.level(tipper)).toBe(0.5)
  // Once it is empty it takes the grain, and late news of the beets does no harm.
  harvest.hear({ loads: [{ vehicle: 1, what: 2, amount: 0 }] })
  wait(1)
  harvest.hear({ loads: [{ vehicle: 1, what: 2, amount: 0 }] })
  wait(3)
  expect(harvest.level(tipper)).toBeCloseTo(0.5)
  expect(tipper.harvest?.crop).toBe('grain')
})

test('a full trailer is unloaded at a farm', () => {
  const [, x, y] = FARMS[2],
    tractor = vehicle('tractor', 100, 100),
    tipper = vehicle('tipper', 50, 100),
    { harvest, wait, earn, lead } = farm(tractor, tipper)
  tractor.tows = tipper
  harvest.hear({ loads: [{ vehicle: 1, what: 0, amount: 1 }] })
  wait(0.1)
  expect(lead).toHaveBeenCalledTimes(1)
  expect(harvest.deliverable).toBeUndefined()
  Object.assign(tractor, { x: x * M, y: y * M, speed: 90 })
  expect(harvest.deliverable).toBeUndefined()
  tractor.speed = 0
  expect(harvest.deliverable?.farm).toBe(FARMS[2][0])
  harvest.deliver()
  expect(earn).toHaveBeenCalledExactlyOnceWith(10)
  expect(harvest.deliverable).toBeUndefined()
  expect(tipper.harvest?.step).toBe(0)
})

test('a flat trailer takes three bales', () => {
  const tractor = vehicle('tractor', 500, 500),
    flat = vehicle('bales', 440, 500),
    { harvest, wait, bales } = farm(tractor, flat)
  tractor.tows = flat
  for (let i = 0; i < 4; i++)
    bales.push({ x: 440, y: 510, angle: 0, crop: 'straw' })
  bales.push({ x: 900, y: 510, angle: 0, crop: 'straw' })
  wait(1)
  expect(bales).toHaveLength(2)
  expect(flat.harvest).toEqual({ step: 3, crop: 'straw' })
  expect(harvest.done('fetch')).toBe(3)
})
