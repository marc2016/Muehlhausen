import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'

import { Crafts } from '../crafts/crews'
import { Lane } from '../map/deliveries'
import { GameMap, type World } from '../map/map'
import { fits, height, type Walker } from '../map/player'
import { png } from '../map/png'
import { round } from '../map/round'
import type { Vehicle } from '../vehicles/parked'
import type { Job } from './jobs'
import type { Village } from './places'
import {
  brokenFence,
  burstPipe,
  darkLamp,
  looseTiles,
  repairs,
} from './repairs'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  }),
  crafts = new Crafts(map, new Lane(map, round(map), 10.4, 14), () => 0.5)

const FROM = { x: 7000, y: 5500 }
let man: Walker, van: { kind: string; x: number; y: number }, said: string[]
let village: Village
beforeEach(() => {
  let seed = 7
  man = { ...FROM, side: 0, step: 0 }
  van = { kind: 'van', ...FROM }
  said = []
  crafts.own.clear()
  village = {
    map,
    man,
    doors: [],
    vehicles: [van as unknown as Vehicle],
    walking: () => true,
    free: (x, y) => !map.blocked(x, y),
    sound: () => {},
    say: (text) => said.push(text),
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  }
})

const go = ({ at }: Job) => {
  Object.assign(man, at)
  Object.assign(van, { x: at.x + 60, y: at.y })
}
/** Presses the button until nothing is left to do. */
function finish(job: Job) {
  const labels: string[] = []
  for (let i = 0; i < 20 && job.state() === 'open'; i++) {
    const deed = job.deed!()
    if (deed) {
      labels.push(deed.label)
      deed.run()
    }
    for (let t = 0; t < 1; t += 0.1) job.update!(0.1)
  }
  return labels
}

test.each([
  ['fence', brokenFence, ['Latte annageln'], 4],
  ['lamp', darkLamp, ['Leiter anstellen', 'Lampe reparieren'], 4],
  ['tiles', looseTiles, ['Leiter anstellen', 'Ziegel legen'], 5],
  ['pipe', burstPipe, ['Wasser abdrehen', 'Rohr abdichten'], 4],
] as const)('a %s is mended step by step', (_, make, labels, strokes) => {
  const job = make(village, FROM, () => crafts)!
  expect(job.deed!()).toBeUndefined()
  go(job)
  expect(fits(map, man.x, man.y)).toBe(true)
  const pressed = finish(job)
  expect(pressed).toHaveLength(strokes)
  expect([...new Set(pressed)]).toEqual(labels)
  expect(job.state()).toBe('done')
  job.end!()
  expect(crafts.own.size).toBe(0)
  expect(height(man)).toBe(0)
})

test('without the van nearby there are no tools', () => {
  const job = burstPipe(village, FROM, () => crafts)!
  go(job)
  van.x += 2000
  job.deed!()!.run()
  expect(job.deed!()!.label).toBe('Wasser abdrehen')
  expect(said[0]).toContain('Handwerkerwagen')
})

test('the player stands on the roof and comes down when walking away', () => {
  const job = looseTiles(village, FROM, () => crafts)!
  go(job)
  job.deed!()!.run()
  expect(height(man)).toBe(0)
  job.update!(1)
  job.deed!()!.run()
  expect(height(man)).toBeGreaterThan(20)
  man.x += 4
  job.update!(0.1)
  expect(height(man)).toBe(0)
})

test('a burst pipe is in the way of cars until the job is over or cancelled', () => {
  const job = burstPipe(village, FROM, () => crafts)!,
    before = crafts.holes(0).length
  job.update!(0.1)
  expect(crafts.holes(0)).toHaveLength(before + 1)
  job.end!()
  expect(crafts.holes(0)).toHaveLength(before)
})

test('the jobs of the craftspeople take turns', () => {
  const trade = repairs(village, () => crafts),
    titles = Array.from({ length: 4 }, () => trade.next(FROM)?.title)
  expect(new Set(titles).size).toBe(4)
})
