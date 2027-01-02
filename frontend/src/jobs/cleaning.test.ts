import { expect, test } from 'vitest'

import { M } from '../map/map'
import { type Kind, KINDS, type Mess } from '../tidy/tidy'
import { cleaning, sweeping } from './cleaning'

const mess = (kind: Kind, metres: number): Mess => ({
  id: `${kind}-${metres}`,
  kind,
  x: metres * M,
  y: 0,
  since: 0,
  until: 1,
  salt: 0,
})
const around =
  (all: Mess[], over: Record<string, 'done' | 'gone'> = {}) =>
  () =>
    ({
      all,
      state: (id: string) => over[id] ?? 'open',
      about: (kind: Kind) => ({
        title: kind,
        how: '',
        one: '',
        many: '',
        done: '',
      }),
    }) as const
const HERE = { x: 0, y: 0 }

test('the jobs of the city cleaning take turns, each at the nearest place', () => {
  const all = KINDS.flatMap((kind) => [mess(kind, 300), mess(kind, 50)]),
    trade = cleaning(around(all), () => 0)
  const jobs = KINDS.map(() => trade.next(HERE)!)
  expect(jobs.map(({ title }) => title)).toEqual([...KINDS])
  expect(jobs.every(({ at }) => at.x === 50 * M)).toBe(true)
  expect(new Set(jobs.map(({ id }) => id)).size).toBe(KINDS.length)
})

test('whoever is far from everything is led to the nearest place', () => {
  const trade = cleaning(around([mess('bin', 3000), mess('litter', 2000)]))
  expect(trade.next(HERE)!.title).toBe('litter')
  expect(cleaning(around([])).next(HERE)).toBeNull()
})

test('a job ends with the place', () => {
  const over: Record<string, 'done' | 'gone'> = {},
    job = cleaning(around([mess('bin', 50)], over)).next(HERE)!
  expect(job.state()).toBe('open')
  over['bin-50'] = 'done'
  expect(job.state()).toBe('done')
})

test('a narrow sweeper is only sent to what it can sweep up', () => {
  const trade = sweeping(around([mess('graffiti', 20), mess('weeds', 90)]))
  expect(trade.next(HERE)!.title).toBe('weeds')
  expect(sweeping(around([mess('bin', 20)])).next(HERE)).toBeNull()
})
