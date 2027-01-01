import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import type { Vehicle } from '../vehicles/parked'
import { BRUSH } from '../vehicles/sweeper'
import { Gullies, type Gully, SLOT, WORK } from './gullies'
import { GameMap, M, type World } from './map'
import { png } from './png'
import { Service, SWEEPING } from './service'
import { Trains } from './trains'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(
    { ...world, buildings: [], things: [], barriers: [], goals: [] },
    {
      land: none,
      edges: png('public/map/edges.png'),
      walks: none,
      heights: none,
    },
    'winter',
  ),
  closings = new Trains(map).closings(),
  winter = new Service(map, closings),
  NOW = 1798724000

function village(parked: { x: number; y: number }[] = []) {
  const freed: number[] = [],
    hurried: number[] = [],
    sweepers = new Service(map, closings, SWEEPING, winter.round),
    gullies = new Gullies(map, sweepers, parked, {
      freed: () => freed,
      free: ({ id }) => freed.push(id),
      hurry: () => hurried.push(1),
    }),
    at = (now: number, own: Vehicle | null = null, others: Vehicle[] = []) => {
      sweepers.update(now, null)
      gullies.update(now, own, others)
    }
  at(NOW)
  return { gullies, freed, hurried, at }
}

/** A sweeper with its right brush on a gully, or somewhere before it. */
const sweeper = ({ x, y }: { x: number; y: number }, before = 0) =>
  ({ x: x - BRUSH.at - before, y: y - BRUSH.side, angle: 0 }) as Vehicle

test('some gullies are blocked at any time, the same ones in every game', () => {
  const { gullies, at } = village(),
    other = village()
  let round = 0
  const seen = new Map<number, Gully>()
  for (let t = 0; t < 86400; t += 600) {
    at(NOW + t)
    other.at(NOW + t)
    const blocked = gullies.blocked()
    expect(blocked).toEqual(other.gullies.blocked())
    expect(blocked.length).toBeGreaterThan(0)
    expect(blocked.length).toBeLessThan(25)
    for (const gully of blocked) seen.set(gully.id, gully)
  }
  for (const { x, y } of seen.values())
    if (world.manholes!.some(([a, b]) => a * M === x && b * M === y)) round++
  // Most are at the kerb.
  expect(round).toBeGreaterThan(0)
  expect(round).toBeLessThan(seen.size / 3)
})

test('a blocked gully is a task until somebody has freed it', () => {
  const { gullies, at } = village(),
    [first] = gullies.blocked(),
    id = gullies.next(first)!.id,
    open = () => gullies.tasks().map((task) => task.id)
  expect(open()).toHaveLength(gullies.blocked().length)
  expect(gullies.tasks()[0]).toMatchObject({
    id,
    title: 'Gully frei machen',
    at: { x: first.x, y: first.y },
  })
  for (let t = 0; t < WORK + 0.5; t += 0.1) at(NOW + t, null, [sweeper(first)])
  expect(open()).not.toContain(id)
})

test('the sweeper on its round frees every gully in the end', () => {
  const { gullies, at } = village(),
    [first] = gullies.blocked()
  let last = 0
  for (let t = 0; t < 3900; t += 5) {
    at(NOW + t)
    if (gullies.blocked().some(({ id }) => id === first.id)) last = t
  }
  expect(last).toBeLessThan(2 * 1920)
  expect(gullies.at(first.x, first.y)).toBe(false)
})

test('a player frees a gully by driving over it slowly', () => {
  const { gullies, freed, hurried, at } = village(),
    job = gullies.next(gullies.blocked()[0])!,
    [first] = gullies.blocked()
  expect(job).toMatchObject({ id: `gully-${first.id}`, at: { x: first.x } })
  expect(job.state()).toBe('open')
  // Past it at once
  at(NOW + 0.1, sweeper(first))
  at(NOW + 0.2, sweeper(first, 200))
  expect(hurried).toHaveLength(1)
  let t = 0.2
  for (; t < WORK + 0.5; t += 0.05) at(NOW + t, sweeper(first))
  expect(freed).toEqual([first.id])
  expect(job.state()).toBe('done')
  expect(gullies.next(first)!.id).not.toBe(job.id)
  // The water needs a moment to run off.
  expect(gullies.at(first.x, first.y)).toBe(true)
  at(NOW + t + 10)
  expect(gullies.at(first.x, first.y)).toBe(false)
  expect(hurried).toHaveLength(1)
})

test('what another player frees is gone, too, but not counted', () => {
  const { gullies, freed, at } = village(),
    [first] = gullies.blocked(),
    job = gullies.next(first)!
  for (let t = 0; t < 2; t += 0.05) at(NOW + t, null, [sweeper(first)])
  expect(job.state()).toBe('gone')
  expect(freed).toEqual([])
})

test('no gully is blocked below a parked car', () => {
  const [first] = village().gullies.blocked(),
    { gullies } = village([first])
  expect(gullies.blocked().map(({ x, y }) => [x, y])).not.toContainEqual([
    first.x,
    first.y,
  ])
})

test('a new gully gets blocked in every slot', () => {
  const { gullies, at } = village(),
    ids = () => gullies.blocked().map(({ id }) => id)
  const start = Math.ceil(NOW / SLOT) * SLOT
  at(start + 1)
  expect(ids()).toContain(start / SLOT)
  at(start + SLOT + 1)
  expect(ids()).toContain(start / SLOT + 1)
})

test('the sweepers never meet those who clear the snow on their lane', () => {
  const sweepers = new Service(map, closings, SWEEPING, winter.round)
  for (let t = 0; t < 3840; t += 7) {
    winter.update(NOW + t, null)
    sweepers.update(NOW + t, null)
    for (const at of [0, 500, 1700])
      expect(Math.abs(winter.age(at) - sweepers.age(at))).toBeGreaterThan(400)
  }
})

test('a gully that somebody was called for is free', () => {
  const { gullies, freed, at } = village(),
    [first] = gullies.blocked(),
    job = gullies.next(first)!
  expect(gullies.nearest(first)?.id).toBe(first.id)
  gullies.clear(first.id)
  at(NOW + 1)
  expect(gullies.isBlocked(first.id)).toBe(false)
  // Nothing that the driver of a sweeper would be paid for
  expect(job.state()).toBe('gone')
  expect(freed).toEqual([])
})
