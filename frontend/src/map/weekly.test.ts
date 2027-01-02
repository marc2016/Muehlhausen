import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { grey } from './png'
import { marketOn, standingAt } from './weekly'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: none,
    walks: none,
    heights: none,
  }),
  FRIDAY = new Date('2026-07-10T10:00Z'),
  nothing = () => false,
  all = () => standingAt(FRIDAY, map.marketStalls, new Set(), () => true),
  /** The names of what is drawn at the market place. */
  drawn = () =>
    map
      .view(-2540 * M, 1700 * M, 40 * M, 30 * M)
      .map(({ id }) => (id as { t?: [string] }).t?.[0])
      .filter((kind) => kind?.startsWith('stall_')).length

test('the market is there on Tuesdays and Fridays from seven to two', () => {
  const on = (at: string) => marketOn(new Date(`${at}Z`))
  // From Monday to Sunday
  expect(
    [6, 7, 8, 9, 10, 11, 12].map((day) =>
      on(`2026-07-${`${day}`.padStart(2, '0')}T10:00`),
    ),
  ).toEqual([false, true, false, false, true, false, false])
  expect(
    ['06:59', '07:00', '13:59', '14:00'].map((at) => on(`2026-07-10T${at}`)),
  ).toEqual([false, true, true, false])
  // Good Friday, and Christmas on a Friday
  expect(on('2027-03-26T10:00')).toBe(false)
  expect(on('2026-12-25T10:00')).toBe(false)
})

test('the stalls are drawn and in the way only while they are there', () => {
  const [stall] = map.marketStalls,
    shut = () => map.blocked(stall.x, stall.y - 4)
  expect(map.marketStalls).toHaveLength(5)
  expect([drawn(), shut()]).toEqual([0, false])
  expect(map.setMarket(all())).toHaveLength(5)
  expect([drawn(), shut()]).toEqual([5, true])
  // Nothing changes, so nothing has to be drawn again.
  expect(map.setMarket(all())).toEqual([])
  expect(map.setMarket(new Set())).toHaveLength(5)
  expect([drawn(), shut()]).toEqual([0, false])
})

test.each([
  ['sommer', false],
  ['winter', true],
  ['winter', false],
] as const)(
  'there is room for every stall: %s, advent %s',
  (season, advent) => {
    map.setSeason(season, advent)
    for (const stall of map.marketStalls)
      expect([stall.at, map.roomFor(stall, [], nothing)]).toEqual([
        stall.at,
        true,
      ])
    map.setSeason('sommer', false)
  },
)

test('a stall waits for whoever is in its place, and then stays', () => {
  const [first] = map.marketStalls,
    man = { x: first.x, y: first.y - 4 },
    next = (before: ReadonlySet<string>, those: { x: number; y: number }[]) =>
      standingAt(FRIDAY, map.marketStalls, before, (stall) =>
        map.roomFor(stall, those, nothing),
      )
  const some = next(new Set(), [man])
  expect([some.size, some.has(first.at)]).toEqual([4, false])
  const whole = next(some, [])
  expect(whole.size).toBe(5)
  expect(next(whole, [man]).size).toBe(5)
  expect(
    map.roomFor(first, [], (x, y) => x === first.x && y > first.y - 5),
  ).toBe(false)
})
