import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { GameMap, M } from '../map/map'
import { fits } from '../map/player'
import type { TextureStore } from '../map/textures'
import { type Ground, hasRoom, rim } from '../vehicles/drive'
import { Fleet } from '../vehicles/fleet'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import { inFrame, layOut, sorted } from './lot'
import { trackMap } from './map'

const names = Object.keys(KINDS) as KindName[],
  ground = () => {
    const lot = layOut(),
      map = trackMap(lot),
      all = lot.rows.flatMap(({ places }) => places.map((p) => p.vehicle)),
      fleet = new Fleet(
        {} as Scene,
        {} as TextureStore,
        map,
        lot.world,
        all.slice(),
      )
    return { lot, map, all, fleet }
  }

test('every kind of vehicle has a name and stands there once', () => {
  const places = layOut().rows.flatMap(({ places }) => places)
  expect(places.map(({ vehicle }) => vehicle.kind).sort()).toEqual(
    [...names].sort(),
  )
  expect(places.every(({ name }) => name)).toBe(true)
})

test('a kind without a row gets a place, too', () => {
  const rows = sorted(
    [...names, 'hovercraft' as KindName].filter((k) => k in KINDS),
  )
  expect(rows.some(([title]) => title === 'Neu dabei')).toBe(false)
  const real = KINDS as Record<string, Kind>
  real.hovercraft = KINDS.car
  real.raft = KINDS.rowboat
  try {
    const fresh = layOut(sorted()),
      kinds = (title: string) =>
        fresh.rows
          .find((row) => row.title === title)
          ?.places.map(({ vehicle }) => vehicle.kind)
    expect(kinds('Neu dabei')).toEqual(['hovercraft'])
    expect(kinds('Boote')).toContain('raft')
  } finally {
    delete real.hovercraft
    delete real.raft
  }
})

test('each has room, and nobody stands in the way of another', () => {
  const { map, all, fleet, lot } = ground()
  for (const v of all) {
    const others = fleet.vehicles
        .filter((one) => one !== v)
        .flatMap((one) => rim(one, one.size)),
      free: Ground = (KINDS[v.kind] as Kind).boat
        ? {
            blocked: (x, y) => !map.openWater(x, y, true),
            road: () => true,
          }
        : { blocked: (x, y) => map.blocked(x, y), road: () => true }
    expect(hasRoom(free, v, v.size), v.kind).toBe(true)
    for (const [x, y] of others)
      expect(
        Math.hypot(x - v.x, y - v.y) <
          Math.min(v.size.length, v.size.width) / 2,
        v.kind,
      ).toBe(false)
  }
  expect(map.W).toBe(lot.world.width)
})

test('one can get to each of them, into it and out again', () => {
  const { all, fleet } = ground()
  for (const v of all) {
    const at = fleet.beside(v)
    expect(at, v.kind).not.toBeNull()
    expect(fits(fleet.afoot, at!.x, at!.y), v.kind).toBe(true)
    if (v.size.eye) continue
    expect(fleet.near(at!)?.kind, v.kind).toBe(v.kind)
    const man = { ...at!, side: 0 as const, step: 0 }
    fleet.enter(v)
    fleet.stop()
    fleet.drive(0, 0, 0.1)
    expect(fleet.leave(man), v.kind).toBe(true)
  }
})

test('what has wheels drives off to the lane', () => {
  for (const { kind } of ground().all) {
    const { all, fleet } = ground(),
      v = all.find((one) => one.kind === kind)!,
      k: Kind = KINDS[kind]
    if (v.size.eye || k.boat || k.flies || kind === 'iceskates') continue
    const { x, y } = v
    fleet.enter(v)
    // The sled goes down by itself.
    const [u, w] = kind === 'sled' ? [0, 1] : [1, 1]
    for (let t = 0; t < 2; t += 1 / 60) fleet.drive(u, w, 1 / 60)
    expect(Math.hypot(v.x - x, v.y - y), kind).toBeGreaterThan(3 * M)
  }
})

test('skates stay on the rink, and it is there in summer', () => {
  const { all, fleet, lot, map } = ground(),
    v = all.find(({ kind }) => kind === 'iceskates')!
  expect(map.season).toBe('sommer')
  fleet.enter(v)
  for (let t = 0; t < 8; t += 1 / 60) fleet.drive(-1, 0, 1 / 60)
  expect(inFrame(lot.rink, v.x, v.y)).toBe(true)
})

test('each visit puts everything back', () => {
  const first = layOut(),
    { vehicle } = first.rows[0].places[0],
    { x } = vehicle
  vehicle.x += 500
  expect(layOut().rows[0].places[0].vehicle.x).toBe(x)
  expect(first.world).toBeInstanceOf(Object)
  expect(new GameMap(first.world, first.images).blocked(0, -9)).toBe(true)
})
