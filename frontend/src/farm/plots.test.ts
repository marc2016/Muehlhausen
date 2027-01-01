import { expect, test, vi } from 'vitest'

import { Fields, type Job } from './fields'
import { Plots, RIPE } from './plots'

const DAY = 86_400_000
const VIEW = { x: 0, y: 0, w: 400, h: 400 }

function farm(land = 'furrow') {
  const map = { cover: () => land, edge: () => 9 },
    fields = new Fields(map),
    clock = { now: 1e12 },
    send = vi.fn(),
    plots = new Plots(fields, map, send, () => clock.now)
  return {
    fields,
    plots,
    clock,
    send,
    soil: () => fields.at(104, 104).soil,
    /** Drives 60 units to the east over (104, 104). */
    work(job: Job, own = true) {
      const at = { x: 70, y: 104, angle: 0, speed: 0 }
      fields.update([])
      let picked = 0
      for (let i = 0; i <= 24; i++) {
        for (const done of fields.update([
          { at, job, along: 0, wide: 40, own },
        ]))
          picked += done.picked
        at.x += 3
      }
      return picked
    },
    wait(time: number) {
      clock.now += time
      plots.update(10, VIEW)
    },
  }
}

test('seed is green after a day, tall after two and ripe after three', () => {
  const { work, wait, soil } = farm()
  work('sow')
  expect(soil()).toBe('sown')
  wait(DAY)
  expect(soil()).toBe('green')
  work('plough')
  expect(soil()).toBe('green')
  wait(DAY)
  expect(soil()).toBe('tall')
  expect(work('reap')).toBe(0)
  wait(DAY)
  expect(soil()).toBe('ripe')
  expect(work('reap')).toBeGreaterThan(300)
  expect(soil()).toBe('stubble')
  // The rest of the crop does not come back on what was reaped.
  wait(DAY)
  expect(soil()).toBe('stubble')
  wait(2.1 * DAY)
  expect(soil()).toBe('none')
})

test('the land decides what grows, and only the right machine gets it', () => {
  for (const [land, ripe, job, wrong] of [
    ['maize', 'corn', 'chop', 'lift'],
    ['beet', 'beets', 'lift', 'reap'],
  ] as const) {
    const { work, wait, soil, fields } = farm(land)
    fields.season = 'winter'
    // What grows on the map by itself is not ripe in winter.
    expect(work(job)).toBe(0)
    work('sow')
    wait(RIPE)
    expect(soil()).toBe(ripe)
    expect(work(wrong)).toBe(0)
    expect(work(job)).toBeGreaterThan(300)
  }
})

test('the server hears of the squares that the own player works', () => {
  const { work, wait, send } = farm()
  work('plough', false)
  wait(0)
  expect(send).not.toHaveBeenCalled()
  work('harrow')
  wait(0)
  const [told] = send.mock.calls[0] as [number[]],
    squares = []
  for (let i = 0; i < told.length; i += 4) squares.push(told.slice(i, i + 4))
  expect(squares).toContainEqual([6, 6, 1, 0])
  expect(new Set(squares.map(String)).size).toBe(squares.length)
})

test('ground that others worked before is filled in, with its crop', () => {
  const { plots, soil, fields, wait, clock } = farm()
  plots.hear({ plots: [6, 6, 2, 8, (2 * DAY) / 1000, 7, 6, 0, 0, 10] })
  // Also where nobody looks yet.
  expect(soil()).toBe('tall')
  expect(fields.at(120, 104).soil).toBe('ploughed')
  expect(fields.at(136, 104).soil).toBe('none')
  expect(plots.ripe({ x: 0, y: 0 }, ['grain'], 1e4)).toBeUndefined()
  wait(DAY)
  expect(soil()).toBe('ripe')
  expect(plots.ripe({ x: 0, y: 0 }, ['grain'], 1e4)).toEqual({ x: 104, y: 104 })
  expect(plots.ripe({ x: 0, y: 0 }, ['beets'], 1e4)).toBeUndefined()
  clock.now += 12 * DAY
  wait(0)
  expect(soil()).toBe('none')
})

test('roads through a field stay free', () => {
  const map = { cover: () => 'wheat', edge: (_: number, x: number) => x - 104 },
    fields = new Fields(map),
    plots = new Plots(fields, map, () => {})
  plots.hear({ plots: [6, 6, 0, 0, 0] })
  plots.update(1, VIEW)
  expect(fields.at(99, 104).soil).toBe('none')
  expect(fields.at(109, 104).soil).toBe('ploughed')
})
