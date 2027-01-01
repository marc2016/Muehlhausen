import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { fits } from '../map/player'
import { png } from '../map/png'
import { School } from './building'
import { PUPILS, SIZE, stays } from './people'
import { momentOf, sum, taskOf } from './talk'
import {
  CLASSES,
  has,
  holidays,
  news,
  nowAt,
  pupilAt,
  schoolDay,
  shut,
  subjectOf,
  teacherAt,
} from './times'

const at = (time: string) => new Date(`${time}Z`)

describe('the times of the school', () => {
  test('no school at weekends, on public holidays and in the holidays', () => {
    for (const [day, school] of [
      ['2027-01-01', false],
      ['2027-01-06', false],
      ['2027-01-07', true],
      ['2027-01-09', false],
      ['2027-01-10', false],
      ['2027-03-26', false],
      ['2027-05-06', false],
      ['2027-06-10', true],
      ['2027-07-19', false],
    ] as const)
      expect([day, schoolDay(at(`${day}T09:00`))]).toEqual([day, school])
    expect(holidays(at('2027-08-31T09:00'))).toBe(true)
    expect(holidays(at('2027-09-01T09:00'))).toBe(false)
  })

  test('lessons and breaks follow the bell', () => {
    for (const [time, phase, lesson] of [
      ['07:44', 'closed', 0],
      ['07:45', 'open', 0],
      ['08:00', 'lesson', 0],
      ['08:45', 'lesson', 1],
      ['09:30', 'breakfast', 2],
      ['09:40', 'break', 2],
      ['10:00', 'lesson', 2],
      ['11:30', 'break', 4],
      ['11:45', 'lesson', 4],
      ['13:14', 'lesson', 5],
      ['13:15', 'homework', -1],
      ['14:00', 'play', -1],
      ['16:00', 'closed', -1],
    ] as const)
      expect(nowAt(at(`2027-01-07T${time}`))).toMatchObject({ phase, lesson })
  })

  test('it says what is on', () => {
    const say = (time: string) => news(nowAt(at(time)), at(time))
    expect(say('2027-01-07T08:10')).toBe('1. Stunde bis 8:45 Uhr.')
    expect(say('2027-01-07T11:31')).toBe('Hofpause bis 11:45 Uhr.')
    expect(say('2027-01-04T10:00')).toContain('Schulferien')
    expect(say('2027-01-09T10:00')).toBe('Heute ist keine Schule.')
  })

  test('only one class has sport at a time, and only the older ones English', () => {
    for (let day = 0; day < 5; day++)
      for (let lesson = 0; lesson < 6; lesson++) {
        const all = CLASSES.map((_, group) => subjectOf(group, day, lesson))
        expect(all.filter((s) => s === 'Sport').length).toBeLessThan(2)
        expect(all.slice(0, 3)).not.toContain('Englisch')
      }
  })
})

test('pupils are in class, outside or at home, and the breaks are inside in the rain', () => {
  const break1 = nowAt(at('2027-01-07T09:45')),
    noon = nowAt(at('2027-01-07T12:50')),
    night = nowAt(at('2027-01-07T20:00'))
  for (let group = 0; group < CLASSES.length; group++) {
    expect(pupilAt(group, false, break1)).toBe('yard')
    expect(pupilAt(group, true, break1, true)).toBe('class')
    expect(pupilAt(group, true, night)).toBe('home')
    if (!has(group, noon)) {
      expect(pupilAt(group, false, noon)).toBe('home')
      expect(pupilAt(group, true, noon)).toBe('care')
    }
  }
  // Somebody watches the yard.
  expect(
    CLASSES.filter((_, g) => teacherAt(g, break1) === 'yard'),
  ).toHaveLength(2)
  expect(PUPILS).toHaveLength(CLASSES.length * SIZE)
  expect(PUPILS.every(({ child }) => child)).toBe(true)
})

describe('the rooms', () => {
  const school = new School()
  /** All points that one reaches from the front door, four units apart. */
  const reached = new Set<string>()
  const todo = [[school.door, school.h - 1]]
  const grid = ([x, y]: number[]) => `${Math.round(x)},${Math.round(y)}`
  while (todo.length) {
    const [x, y] = todo.pop()!
    if (reached.has(grid([x, y])) || y >= school.h || !fits(school, x, y))
      continue
    reached.add(grid([x, y]))
    for (const [u, v] of [
      [3, 0],
      [-3, 0],
      [0, 3],
      [0, -3],
    ])
      todo.push([x + u, y + v])
  }
  const near = (x: number, y: number, far: number) =>
    [...reached].some((key) => {
      const [u, v] = key.split(',').map(Number)
      return Math.hypot(u - x, v - y) < far
    })

  test('every room can be entered', () => {
    for (const room of school.rooms)
      expect([room.name, near(room.door, room.y + 102, 8)]).toEqual([
        room.name,
        true,
      ])
  })

  test('the free seats of every class can be reached', () => {
    for (const room of school.rooms.filter((r) => r.group !== undefined)) {
      const spots = school.spots.get(room)!
      expect(spots).toHaveLength(12)
      for (const { x, y } of spots.slice(SIZE))
        expect([room.name, near(x, y, 18)]).toEqual([room.name, true])
    }
  })

  test('nobody walks through furniture or walls on the way to a place', () => {
    const hit = new Set<string>()
    for (const room of school.rooms)
      for (const spot of school.spots.get(room)!) {
        const way = school.out(room, spot)
        for (let i = 1; i < way.length; i++)
          for (let t = 0; t <= 1; t += 0.02) {
            const x = way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t,
              y = way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t
            if (school.blocked(x, y))
              hit.add(`${room.name} ${spot.x - room.x},${spot.y - room.y}`)
          }
      }
    expect([...hit]).toEqual([])
  })

  test('there is a place for everybody who stays', () => {
    const all = PUPILS.filter((_, id) => stays(id)).length,
      places = school.rooms
        .filter(
          ({ kind, group }) =>
            kind === 'care' || kind === 'library' || group === 0,
        )
        .reduce((sum, room) => sum + school.spots.get(room)!.length, 0)
    expect(all).toBeLessThanOrEqual(places)
  })
})

test('the sums are right and suit the year', () => {
  for (let year = 1; year <= 4; year++)
    for (let n = 0; n < 200; n++) {
      const [task, result] = sum(year, n),
        [a, sign, b] = task.split(' '),
        right = {
          '+': +a + +b,
          '-': +a - +b,
          '·': +a * +b,
          ':': +a / +b,
        }[sign]
      expect([task, result]).toEqual([task, right])
      expect(result).toBeGreaterThan(0)
      if (year === 1) expect(Math.max(+a, +b, result)).toBeLessThanOrEqual(20)
    }
  expect(taskOf('Mathe', 0, 3).solved).toContain('=')
})

test('a question is asked, answered and praised', () => {
  expect([0, 4, 7, 9, 12].map(momentOf)).toEqual([
    'asks',
    'hands',
    'answers',
    'praise',
    'quiet',
  ])
})

test('the school is dark and locked when nobody is there', () => {
  // A Thursday, then a Saturday and two days of the holidays
  for (const [time, closed] of [
    ['2027-01-14T07:44', true],
    ['2027-01-14T07:45', false],
    ['2027-01-14T15:59', false],
    ['2027-01-14T16:00', true],
    ['2027-01-14T20:30', true],
    ['2027-01-16T10:00', true],
    ['2027-01-01T10:00', true],
    ['2027-07-20T10:00', true],
  ] as const)
    expect(shut(at(time)), time).toBe(closed)
  const world: World = JSON.parse(
      readFileSync('public/map/world.json', 'utf8'),
    ),
    school = world.buildings.find((b) => b.look === 'school' && b.door)!,
    lights = (time: string) => {
      const none = new Uint8ClampedArray(0),
        map = new GameMap(
          world,
          {
            land: none,
            edges: png('public/map/edges.png'),
            walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
            heights: none,
          },
          'winter',
        )
      map.setNight(true, true, +at(time))
      return map
        .lamps(school.x * M, school.y * M, school.w * M, school.h * M + 1, true)
        .filter(({ size }) => size === 24)
    }
  expect(lights('2027-01-14T07:50').length).toBeGreaterThan(0)
  expect(lights('2027-01-14T19:30')).toHaveLength(0)
})
