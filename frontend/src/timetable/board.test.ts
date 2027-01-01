import { expect, test } from 'vitest'

import { departures, goalOf, soon } from './board'
import type { Service } from './lines'

const service = (
  name: string,
  goal: string,
  stops: string[],
  ...at: number[]
) =>
  ({
    name,
    goal,
    seconds: at,
    here: at[0] === 0,
    after: stops.map((stop, i) => ({ name: stop, seconds: i * 60 })),
  }) as Service

test('the soonest bus of all lines comes first', () => {
  const one = service('1', 'zum Bahnhof', ['Bahnhof'], 100, 400),
    two = service('2', 'nach Uelzen', ['Mitte'], 0, 300)
  expect(
    departures([one, two]).map(({ service, seconds, here }) => [
      service.name,
      seconds,
      here,
    ]),
  ).toEqual([
    ['2', 0, true],
    ['1', 100, false],
    ['2', 300, false],
    ['1', 400, false],
  ])
  expect([20, 70, 170].map(soon)).toEqual([
    'kommt gleich',
    'kommt in etwa 1 Minute',
    'kommt in etwa 3 Minuten',
  ])
})

test('directions with the same goal are told apart by a stop', () => {
  const tell = (...all: Service[]) => all.map((one) => goalOf(one, all, 'Hier'))
  expect(
    tell(
      service('1', 'zum Bahnhof', ['A', 'B', 'Bahnhof']),
      service('1', 'zum Bahnhof', ['A', 'Hier', 'C', 'Bahnhof']),
      service('2', 'zum Bahnhof', ['D']),
    ),
  ).toEqual(['zum Bahnhof über B', 'zum Bahnhof über C', 'zum Bahnhof'])
  // Where they part only after the goal, that stop is not on the way there.
  expect(
    tell(
      service('1', 'zum Denkmal', ['Denkmal', 'A', 'Denkmal']),
      service('1', 'zum Denkmal', ['Denkmal', 'Denkmal', 'B']),
    ),
  ).toEqual(['zum Denkmal, dann A', 'zum Denkmal, dann B'])
})
