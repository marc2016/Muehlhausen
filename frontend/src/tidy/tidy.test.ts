import { readFileSync } from 'node:fs'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import type { SeasonName } from '../map/art'
import { GameMap, M, type World } from '../map/map'
import { grey, png } from '../map/png'
import { Marks } from '../marks/marks'
import { PAY } from '../play/goods'
import { jointed, wallsOf } from './places'
import { type Kind, KINDS, type Mess, Tidy } from './tidy'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(
    world,
    {
      land: grey('public/map/land.png'),
      edges: png('public/map/edges.png'),
      walks: grey('public/map/walks.png'),
      heights: new Uint8ClampedArray(0),
    },
    'sommer',
  ),
  START = 1798724000

let now: number, stroke: number
beforeEach(() => {
  now = START
  stroke = 0
  vi.stubGlobal('localStorage', undefined)
  vi.spyOn(Date, 'now').mockImplementation(() => now * 1000)
  vi.spyOn(performance, 'now').mockImplementation(() => (stroke += 1000))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function village(season: SeasonName = 'sommer', marks = new Marks()) {
  const paid: [string, number][] = [],
    said: string[] = [],
    tidy = new Tidy({
      map,
      marks,
      parked: [],
      now: () => now,
      season: () => season,
      say: (text) => said.push(text),
      sound: () => {},
      worked: (trade, times) => {
        paid.push([trade, times])
        return PAY.jobs[trade]! * times
      },
    })
  tidy.update(1000)
  const of = (kind: Kind) => tidy.all.filter((mess) => mess.kind === kind),
    /** Works there until nothing is left, and returns how many strokes it took. */
    finish = (mess: Mess) => {
      let strokes = 0
      while (tidy.all.includes(mess) && strokes < 30) {
        // Somewhere around it there is still something in reach.
        const deed = [0, 1, 2, 3, 4, 5, 6, 7, 8]
          .map((i) => ({
            x: mess.x + ((i % 3) - 1) * 16,
            y: mess.y + (Math.floor(i / 3) - 1) * 16,
          }))
          .map((at) => tidy.deed(at))
          .find((one) => one)
        deed!.run()
        strokes++
      }
      return strokes
    }
  return { tidy, marks, of, finish, paid, said }
}

test('there is something of each kind at any time, the same in every game', () => {
  const one = village(),
    other = village()
  expect(one.tidy.all).toEqual(other.tidy.all)
  for (const kind of KINDS) {
    expect(one.of(kind).length, kind).toBeGreaterThan(0)
    expect(one.of(kind).length, kind).toBeLessThan(40)
  }
  // Half of it is in the town.
  expect(one.of('pothole').some(({ x }) => x < -960 * M)).toBe(true)
  expect(one.of('pothole').some(({ x }) => x > -960 * M)).toBe(true)
})

test('holes are in the street, weeds between stones, litter beside the street', () => {
  const { of } = village()
  for (const { x, y } of of('pothole')) {
    expect(map.edge(1, x, y)).toBeLessThan(-5)
    expect(map.onRails(x, y)).toBe(false)
  }
  for (const { x, y } of of('weeds')) expect(jointed(map, x, y)).toBe(true)
  for (const { x, y } of of('litter'))
    expect(map.edge(1, x, y)).toBeGreaterThan(0)
})

test('a hole is filled, tamped and paid once', () => {
  const marks = new Marks(),
    { tidy, of, finish, paid, said } = village('sommer', marks),
    [hole] = of('pothole')
  expect(tidy.deed(hole)!.label).toBe('Auffüllen')
  expect(tidy.bump(hole, 100)).toBe(true)
  expect(tidy.bump(hole, 100)).toBe(false)
  expect(finish(hole)).toBe(3)
  expect(paid).toEqual([['pothole', 1]])
  expect(said).toEqual(['Das Schlagloch ist geflickt! +5 Taler'])
  expect(tidy.bump(hole, 100)).toBe(false)
  now += 5
  tidy.update()
  expect(of('pothole')).not.toContainEqual(hole)
  // Nor does anybody else see it, or this player after loading the game again.
  const later = village('sommer', marks)
  expect(later.of('pothole').map(({ id }) => id)).not.toContain(hole.id)
})

test('weeds spread, and whoever waits has more to do', () => {
  const { tidy, of, finish, paid } = village(),
    tufts = ({ x, y }: Mess) =>
      tidy.items({ x: x - 30, y: y - 30, w: 60, h: 60 }, false).length,
    young = of('weeds').at(-1)!,
    before = tufts(young)
  now += 5 * 3600
  tidy.update(1000)
  const old = of('weeds').find(({ id }) => id === young.id)!
  expect(tufts(old)).toBeGreaterThan(before + 3)
  const most = Math.ceil(tufts(old) / 3),
    strokes = finish(old)
  expect(strokes).toBe(most)
  expect(most).toBeGreaterThan(Math.ceil(before / 3))
  expect(paid).toEqual([['weeds', strokes]])
})

test('nothing grows in winter', () => {
  expect(village('winter').of('weeds')).toEqual([])
  expect(village('kahl').of('weeds')).toEqual([])
})

test('a bin that was emptied gets full again', () => {
  const { tidy, of, finish } = village(),
    [bin] = of('bin')
  expect(finish(bin)).toBe(1)
  let again = false
  for (let t = 0; t < 5 * 3600; t += 300) {
    now += 300
    tidy.update(1000)
    const there = of('bin').find(({ x, y }) => x === bin.x && y === bin.y)
    if (t < 3600) expect(there).toBeUndefined()
    if (there) {
      again = true
      // The mark of the last time is still there.
      finish(there)
      break
    }
  }
  expect(again).toBe(true)
  tidy.update(1000)
  expect(of('bin').some(({ x, y }) => x === bin.x && y === bin.y)).toBe(false)
})

test('loose stones lie on the paving of the town and are set again', () => {
  const { tidy, of, finish, paid } = village(),
    list = of('stones')
  for (const { x, y } of list) {
    expect(x).toBeLessThan(-960 * M)
    expect(['paving', 'cobbles']).toContain(map.cover(x, y))
  }
  expect(tidy.deed(list[0])!.label).toBe('Stein einsetzen')
  expect(finish(list[0])).toBe(4)
  expect(paid).toEqual([['stones', 1]])
})

test('there are enough bare walls in the villages and in the town', () => {
  const walls = wallsOf(map)
  for (const town of [false, true])
    expect(
      walls.filter(({ x }) => x < -960 * M === town).length,
    ).toBeGreaterThan(20)
})

test('a wall is painted over stroke by stroke', () => {
  const { of, finish, paid } = village(),
    [wall] = of('graffiti')
  expect(finish(wall)).toBe(wall.large ? 4 : 2)
  expect(paid).toEqual([['graffiti', 1]])
})

test('each kind is one task that leads to the nearest place', () => {
  const { tidy, of } = village(),
    [hole] = of('pothole'),
    tasks = tidy.tasks(hole)
  expect(tasks.map(({ title }) => title)).toEqual([
    'Schlaglöcher flicken',
    'Müll aufsammeln',
    'Unkraut jäten',
    'Mülleimer leeren',
    'Graffiti überstreichen',
    'Pflastersteine einsetzen',
  ])
  expect(tasks[0].at).toEqual({ x: hole.x, y: hole.y })
  expect(tasks[0].text).toContain(`${of('pothole').length} Schlaglöcher`)
})

test('finding the places does not take long', () => {
  vi.restoreAllMocks()
  const tidy = new Tidy({
      map,
      marks: new Marks(),
      parked: [],
      now: () => START + 1e6,
      season: () => 'sommer',
      say: () => {},
      sound: () => {},
      worked: () => 0,
    }),
    took: number[] = []
  for (let i = 0; i < 80; i++) {
    const t = performance.now()
    tidy.update()
    took.push(performance.now() - t)
  }
  took.sort((a, b) => b - a)
  expect(took[3]).toBeLessThan(60)
})

test('the brushes of a sweeper take litter along if it drives slowly', () => {
  const { tidy, of, paid } = village(),
    mess = of('litter')[0],
    drive = (speed: number) => {
      for (let u = -40; u <= 40; u += 8)
        for (let v = -40; v <= 40; v += 8)
          tidy.sweep({ x: mess.x + u - 19, y: mess.y + v, angle: 0, speed })
    }
  drive(90)
  expect(tidy.state(mess.id)).toBe('open')
  drive(30)
  expect(tidy.state(mess.id)).toBe('done')
  expect(paid).toContainEqual(['litter', 1])
  expect(tidy.state('litter-0')).toBe('gone')
})
