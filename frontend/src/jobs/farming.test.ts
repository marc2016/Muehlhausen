import { expect, test } from 'vitest'

import type { Bale, Soil } from '../farm/fields'
import type { GameMap } from '../map/map'
import type { SeasonName } from '../map/art'
import type { KindName } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { farming } from './farming'
import type { Village } from './places'

function farm(kind: KindName, land: string, season: SeasonName = 'sommer') {
  let seed = 3
  const vehicle = (kind: KindName, x: number) =>
      ({ kind, x, y: 4000, angle: 0, speed: 0 }) as Vehicle,
    driven = vehicle(kind, 4000),
    tools = (['plough', 'drill', 'mower', 'bales'] as const).map((one, i) =>
      vehicle(one, 5000 + i * 100),
    ),
    done: Partial<Record<string, number>> = {},
    state = { soil: 'none' as Soil, season },
    bales: Bale[] = [],
    map = {
      left: 0,
      right: 1000 / 8,
      W: 1000,
      H: 1000,
      cover: () => land,
    } as unknown as GameMap,
    trade = farming(
      {
        map,
        man: driven,
        vehicles: [driven, ...tools],
        random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      } as unknown as Village,
      {
        fields: {
          at: () => ({ soil: state.soil, cover: 'none' }),
          open: () => true,
          bales,
        },
        plots: { ripe: () => undefined },
        harvest: { done: (job) => done[job] ?? 0 },
        season: () => state.season,
        driven: () => driven,
        idle: () => true,
      },
    )
  return { driven, tools, done, state, bales, next: () => trade.next(driven) }
}

test('a job leads to the plough first and then to the field', () => {
  const { next, driven, tools, done } = farm('tractor', 'furrow', 'winter')
  let job = next()!
  while (job.title !== 'Acker pflügen') job = next()!
  expect(job.at).toEqual({ x: 5000, y: 4000 })
  expect(job.text).toContain('Pflug')
  driven.tows = tools[0]
  job.update!(0.1)
  expect(job.at).not.toEqual({ x: 5000, y: 4000 })
  done.plough = 6000
  expect(job.text).toContain('50 %')
  expect(job.state()).toBe('open')
  done.plough = 12_000
  expect(job.state()).toBe('done')
  // What hangs behind the tractor comes first.
  expect(next()!.title).toBe('Acker pflügen')
})

test('only what is there now is offered', () => {
  const meadow = farm('tractor', 'meadow', 'winter')
  expect(meadow.next()).toBeNull()
  meadow.state.season = 'sommer'
  expect(meadow.next()!.title).toBe('Wiese mähen')
  // Nobody ploughs ripe corn.
  expect(farm('tractor', 'wheat').next()).toBeNull()
  const combine = farm('combine', 'wheat', 'winter')
  expect(combine.next()).toBeNull()
  combine.state.season = 'sommer'
  expect(combine.next()!.title).toBe('Getreide dreschen')
  expect(farm('combine', 'beet').next()).toBeNull()
  expect(farm('beet', 'beet').next()!.title).toBe('Rüben roden')
})

test('bales are fetched as long as there are some', () => {
  const { next, bales, driven, tools, done } = farm('tractor', 'wheat')
  bales.push({ x: 4500, y: 4100, angle: 0, crop: 'straw' })
  driven.tows = tools[3]
  const job = next()!
  expect(job.at).toEqual({ x: 4500, y: 4100 })
  bales.pop()
  expect(job.state()).toBe('gone')
  done.fetch = 1
  expect(job.state()).toBe('done')
})
