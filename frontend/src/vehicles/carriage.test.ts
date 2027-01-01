import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { P } from '../map/art'
import { type GameMap, M, type World } from '../map/map'
import type { TextureStore } from '../map/textures'
import { GAITS, teamHorse } from './carriage'
import { secondTones, withCompanion } from './companion'
import { Fleet } from './fleet'
import { type Kind, type KindName, KINDS } from './kinds'
import { paint } from './model'

const KINDS_OF_CARRIAGES = ['landau', 'prairie', 'gig'] as const,
  map = {
    furnished: () => false,
    blocked: () => false,
    edge: () => 0,
    ice: () => false,
    openWater: () => false,
    world: { width: 2000, height: 2000 },
  } as unknown as GameMap,
  world = { things: [], buildings: [] } as unknown as World,
  village = () => new Fleet({} as Scene, {} as TextureStore, map, world),
  find = (fleet: Fleet, kind: KindName) =>
    fleet.vehicles.find((v) => v.kind === kind)!

test.each(KINDS_OF_CARRIAGES)('the player drives: %s', (kind) => {
  const fleet = village(),
    v = find(fleet, kind),
    { x, y } = v,
    man = { x, y } as Parameters<Fleet['leave']>[0]
  expect(fleet.near(v)).toBe(v)
  fleet.enter(v)
  for (let t = 0; t < 4; t += 0.05) fleet.drive(1, 0, 0.05)
  expect(Math.hypot(v.x - x, v.y - y)).toBeGreaterThan(15 * M)
  // Nobody hitches a trailer to it.
  expect(fleet.coupling).toBeNull()
  fleet.stop()
  for (let t = 0; t < 2 && fleet.driven; t += 0.05) {
    fleet.drive(0, 0, 0.05)
    fleet.leave(man)
  }
  expect(fleet.driven).toBeNull()
})

test.each(KINDS_OF_CARRIAGES)('horses and carriage fit into: %s', (kind) => {
  const { size, team, empty }: Kind = KINDS[kind],
    { horses, body, coats } = team!,
    horse = teamHorse(0, 0)
  for (const [along, across] of horses) {
    expect(along + horse.length / 2).toBeLessThan(size.length / 2 + 7)
    expect(Math.abs(across) + 4).toBeLessThan(size.width / 2)
  }
  expect(body - empty.length / 2).toBeGreaterThan(-size.length / 2 - 6)
  for (const one of coats) expect(one).toHaveLength(horses.length)
  expect(coats).toHaveLength((KINDS[kind] as Kind).colours.length)
})

test('a horse looks different with each step', () => {
  const pictures = Array.from({ length: GAITS + 1 }, (_, stride) => {
    const { length, height, at } = teamHorse(0, stride)
    let seen = ''
    for (let x = -length / 2; x < length / 2; x++)
      for (let z = 0.25; z < height; z++) seen += at(x, 2.5, z) ?? '.'
    return seen
  })
  expect(new Set(pictures).size).toBe(GAITS + 1)
})

test('an open carriage has runners while snow lies', () => {
  const { team, empty }: Kind = KINDS.landau,
    lowest = (at: typeof empty.at) => {
      let n = 0
      for (let x = -38; x < 38; x += 0.5) if (at(x, 10, 0.75)) n++
      return n
    }
  // A runner touches the ground all along, and wheels only below their axles.
  expect(lowest(team!.sled!.empty.at)).toBeGreaterThan(80)
  expect(lowest(empty.at)).toBeLessThan(10)
  expect((KINDS.gig as Kind).team!.sled).toBeUndefined()
})

test('the one who rides along is a second person in their own clothes', () => {
  const { driven, colours }: Kind = KINDS.prairie,
    model = withCompanion(driven[0]),
    alone = driven[0].figure!
  expect(model.guest).toBeDefined()
  // They sit beside each other, where the driver alone sits in the middle.
  expect(alone.y).toBe(0)
  expect(model.figure!.y).toBe(-model.guest!.y!)
  expect(() =>
    paint(
      model,
      4,
      { ...colours[0], ...secondTones({}) },
      undefined,
      P.du,
      0,
      P.du,
    ),
  ).not.toThrow()
})
