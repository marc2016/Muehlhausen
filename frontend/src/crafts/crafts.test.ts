import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'

import { Lane } from '../map/deliveries'
import { GameMap, type World } from '../map/map'
import { png } from '../map/png'
import { round } from '../map/round'
import { BURSTS, Crafts, type Crew, LASTS } from './crews'
import { colourOf, type Kind } from './sites'

const ALL: Kind[] = [
  'roof',
  'sweep',
  'paint',
  'joiner',
  'bush',
  'lawn',
  'lamp',
  'pipe',
  'litter',
  'weeds',
]

let map: GameMap, crafts: Crafts
beforeAll(() => {
  const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  })
  crafts = new Crafts(map, new Lane(map, round(map), 10.4, 14), () => 0.5)
})

/** The first stop with this kind of work, and when somebody is at the door. */
function work(kind: Kind) {
  const crew = crafts.crews.find((c) =>
      c.routines.some(({ site }) => site.kind === kind),
    )!,
    i = crew.routines.findIndex(({ site }) => site.kind === kind),
    routine = crew.routines[i]
  // Some rounds later, so that there is a time before.
  return {
    crew,
    routine,
    at: 5 * crew.table.period + crew.table.legs[i].hands,
  }
}
const around = {
  taken: () => false,
  closed: () => false,
  players: [],
  walkers: [],
}
/** Shows a crew at a time, as if the player stood next to the work. */
function show(crew: Crew, time: number, { x, y }: { x: number; y: number }) {
  const view = { x: x - 300, y: y - 300, w: 600, h: 600 }
  crew.update(2, time, true, view, around)
  crew.update(0.05, time + 0.05, true, view, around)
  return crew.sights(time + 0.05, view)
}

test('every kind of work is done somewhere in the village', () => {
  const kinds = crafts.crews.flatMap(({ routines }) =>
    routines.map(({ site }) => site.kind),
  )
  for (const kind of ALL) expect(kinds, kind).toContain(kind)
})

test('whoever works at a place is there and busy', () => {
  for (const kind of ALL) {
    const { crew, routine, at } = work(kind)
    show(crew, at + LASTS / 2, routine.site.stop.to)
    expect(crew.worker.gone, kind).toBe(false)
    expect(crew.worker.busy, kind).toBe(true)
  }
})

test('a roofer and a chimney sweep work high up, with a ladder at the house', () => {
  for (const kind of ['roof', 'sweep'] as const) {
    const { crew, routine, at } = work(kind)
    show(crew, at + LASTS / 2, routine.site.stop.to)
    expect(crew.worker.up, kind).toBeGreaterThan(20)
    expect(routine.site.ladder, kind).toBeDefined()
  }
})

test('a chimney sweep can be greeted from the street, nobody else can', () => {
  const sweep = work('sweep')
  show(sweep.crew, sweep.at + LASTS / 2, sweep.routine.site.stop.to)
  expect(crafts.sweepNear(sweep.crew.worker)).toBe(sweep.crew.worker)
  const { x, y } = sweep.crew.worker
  expect(crafts.sweepNear({ x: x + 400, y })).toBeUndefined()
  const roof = work('roof')
  show(roof.crew, roof.at + LASTS / 2, roof.routine.site.stop.to)
  expect(crafts.sweepNear(roof.crew.worker)).toBeUndefined()
})

test('a house has its new colour once it is painted, and keeps it', () => {
  const { crew, routine, at } = work('paint'),
    house = routine.site.stop.house!,
    colour = (time: number) => {
      const walls = new Map<number, string>()
      crew.walls(time, walls)
      return walls.get(house)
    }
  crew.away = true
  crew.away = false
  expect(colour(at - 60)).toBe(colourOf(house, 4))
  expect(colour(at + LASTS)).toBe(colourOf(house, 5))
  expect(colour(at + LASTS + 3600)).toBe(colourOf(house, 5))
  expect(colourOf(house, 4)).not.toBe(colourOf(house, 5))
})

test('the map draws houses again only when a colour has changed', () => {
  const { routine } = work('paint'),
    house = routine.site.stop.house!
  expect(map.repainted(new Map([[house, 'rosa']]))).toBe(true)
  expect(map.repainted(new Map([[house, 'rosa']]))).toBe(false)
  expect(map.repainted(new Map())).toBe(true)
})

test('a street lamp flickers before the repair and not after it', () => {
  const { crew, routine, at } = work('lamp'),
    broken = (time: number) => [...crew.broken(time)].includes(routine.site.at)
  crew.away = true
  crew.away = false
  expect(broken(at - 600)).toBe(true)
  expect(broken(at + LASTS + 60)).toBe(false)
})

test('a burst pipe is in the way of cars until it is mended', () => {
  const { crew, routine, at } = work('pipe'),
    { site } = routine,
    hole = (time: number) => {
      show(crew, time, site.stop.to)
      return crew
        .holes(time)
        .some(({ x, y }) => x === site.at.x && y === site.at.y)
    }
  expect(hole(at - BURSTS - 30)).toBe(false)
  expect(hole(at - 60)).toBe(true)
  expect(hole(at + LASTS / 2)).toBe(true)
  expect(hole(at + LASTS + 10)).toBe(false)
})

test('on holidays only the emergency service and the city cleaning come', () => {
  const open = (day: Crew['day'], hour: number) =>
    crafts.crews
      .filter((crew) => ((crew.day = day), crew.opens(hour)))
      .map(({ name }) => name)
  expect(open('work', 10)).toHaveLength(5)
  expect(open('saturday', 10)).toHaveLength(5)
  expect(open('saturday', 14)).toEqual(['craft3', 'craft4'])
  expect(open('free', 10)).toEqual(['craft3', 'craft4'])
  expect(open('work', 23)).toEqual([])
})
