import type { Scene } from 'phaser'
import { expect, test, vi } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { TextureStore } from '../map/textures'
import { DRIVER } from './delivery'
import { Fleet } from './fleet'
import { Loans, type Regular, type Returning } from './loans'
import { AWAY } from './parked'

const FAR = { x: 9000, y: 9000, w: 100, h: 100 }
const HERE = { x: 0, y: 0, w: 1000, h: 1000 }

function start(returning?: Returning) {
  const world = { streets: {}, buildings: [], things: [] } as unknown as World,
    map = {
      left: 0,
      right: 200,
      W: 200,
      H: 200,
      world,
      furnished: () => false,
      blocked: () => false,
      ice: () => false,
      edge: () => 1,
    } as unknown as GameMap,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    a = { x: 0, y: 500, lively: true, next: [] as never[] },
    b = { x: 1000, y: 500, lively: true, next: [a] as never[] },
    alight = vi.fn(),
    loans = new Loans(fleet, [a, b], alight, () => 0, returning),
    van = {
      name: 'van',
      here: true,
      x: 500,
      y: 500,
      angle: 0,
      speed: 90,
      size: { length: 56, width: 22 },
      look: DRIVER,
      walker: null as { x: number; y: number } | null,
      away: false,
      hold: vi.fn(() => {
        van.speed = 0
      }),
    },
    man = { x: 500, y: 525 },
    run = (seconds: number, view = HERE, who: typeof man | null = man) => {
      for (let t = 0; t < seconds; t += 0.1)
        loans.update([van as Regular], 0.1, who, view)
    }
  return { fleet, loans, van, man, alight, run }
}

test('the driver stops, gets out in work clothes and lends the van', () => {
  const { fleet, loans, van, man, alight, run } = start(),
    own = fleet.regulars.get('van')!
  expect(loans.near([van], man)).toBe(van)
  loans.ask(van)
  run(0.5)
  expect(van.hold).toHaveBeenCalled()
  expect(alight).not.toHaveBeenCalled()
  run(1.2)
  expect(alight).toHaveBeenCalledTimes(1)
  expect(alight.mock.calls[0][0]).toBe(DRIVER)
  expect(van.away).toBe(true)
  expect([own.x, own.y]).toEqual([500, 500])
  run(1)
  expect(loans.handed()).toBe(own)
  expect(loans.handed()).toBeNull()
})

test('who is at a door answers from there', () => {
  const { loans, van, alight, run } = start()
  van.walker = { x: 460, y: 440 }
  loans.ask(van)
  run(2)
  expect(alight.mock.calls[0][1]).toEqual({ x: 460, y: 440 })
})

test('nobody gets out for someone who walks away', () => {
  const { loans, van, alight, run } = start()
  loans.ask(van)
  run(3, HERE, { x: 900, y: 900 })
  expect(alight).not.toHaveBeenCalled()
  expect(van.away).toBe(false)
})

test('a van that was left goes back to its round, but not in view', () => {
  const { fleet, loans, van, run } = start(),
    own = fleet.regulars.get('van')!
  loans.ask(van)
  run(3)
  fleet.enter(loans.handed()!)
  run(100, FAR, null)
  expect(own.x).toBe(500)
  fleet.abandon()
  // There is time to come back to it.
  run(290, FAR)
  expect(own.x).toBe(500)
  run(100)
  expect(own.x).toBe(500)
  run(1, FAR)
  expect(own.x).toBe(AWAY)
  expect(van.away).toBe(false)
})

test('in view its driver comes back on foot and drives on', () => {
  const helper = { person: 0, state: 'walks' as string, release: vi.fn() },
    fetch = vi.fn(() => helper),
    drive = vi.fn(() => true),
    { fleet, loans, van, run } = start({ fetch, drive } as never),
    own = fleet.regulars.get('van')!
  loans.ask(van)
  run(3)
  fleet.enter(loans.handed()!)
  fleet.abandon()
  run(290)
  expect(fetch).not.toHaveBeenCalled()
  run(15)
  expect(fetch).toHaveBeenCalledTimes(1)
  helper.state = 'there'
  run(0.1)
  expect(drive).toHaveBeenCalledWith(helper, own, DRIVER)
  expect(own.x).toBe(500)
  // Its place on the round is in view, so it does not appear there yet.
  fleet.dismiss(own)
  run(1)
  expect(van.away).toBe(true)
  run(1, FAR)
  expect(van.away).toBe(false)
})
