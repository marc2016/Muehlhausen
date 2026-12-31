import { expect, test } from 'vitest'

import type { Roof } from './houses'
import { roofOf } from './houses'
import type { Building } from './map'
import { type Manner, mannerOf, Santa } from './santa'

const VIEW = { x: 1000, y: 1000, w: 640, h: 400 }
const chimney = { x: 1340, y: 1190 }
const ROOFS: Record<Manner, Roof> = {
  land: { x: 1300, y: 1230, low: 1260, w: 140, h: 60, chimney },
  rope: { x: 1330, y: 1210, low: 1240, w: 80, h: 60, chimney },
  beam: { x: 1330, y: 1210, low: 1240, w: 0, h: 0, chimney: null },
}

/** Flies one visit to its end and tells what happened on the way. */
function visit(roofs: Roof[], chance: number) {
  const heard: string[] = [],
    phases = new Set<string>(),
    santa = new Santa(
      () => chance,
      (what) => heard.push(what),
    )
  let manner: Manner | undefined,
    nearest = Infinity,
    seconds = 0
  const step = () => santa.update(1 / 30, VIEW, true, () => roofs)
  while (!santa.doing && seconds < 60) {
    step()
    seconds += 1 / 30
  }
  while (santa.doing && seconds < 200) {
    manner = santa.doing.manner
    phases.add(santa.doing.phase)
    const { man } = santa.place
    if (man) nearest = Math.min(nearest, Math.hypot(man.x - 1330, man.y - 1200))
    step()
    seconds += 1 / 30
  }
  return { santa, heard, phases, manner, nearest, seconds }
}

test('only comes in the Christmas season', () => {
  const santa = new Santa()
  for (let i = 0; i < 6000; i++)
    santa.update(0.1, VIEW, false, () => [ROOFS.land])
  expect(santa.doing).toBeNull()
})

test('crosses the view and is gone again', () => {
  const { santa, heard, phases, seconds } = visit([], 0.4)
  expect([...phases]).toEqual(['pass'])
  expect(heard).toContain('hoho')
  expect(heard).toContain('jingle')
  expect(santa.doing).toBeNull()
  expect(seconds).toBeLessThan(60)
})

test.each(['land', 'rope', 'beam'] as const)(
  'delivers a present: %s',
  (manner) => {
    const seen = visit([ROOFS[manner]], 0.4)
    expect(mannerOf(ROOFS[manner])).toBe(manner)
    expect(seen.manner).toBe(manner)
    expect([...seen.phases]).toEqual([
      'come',
      'wait',
      'out',
      'give',
      'back',
      'ready',
      'leave',
    ])
    expect(seen.nearest).toBeLessThan(30)
    expect(seen.heard.filter((what) => what === 'thanks')).toHaveLength(1)
    expect(seen.heard.includes('beam')).toBe(manner === 'beam')
    expect(seen.santa.doing).toBeNull()
  },
)

test('is gone when the player goes far away', () => {
  const santa = new Santa(() => 0.4)
  for (let i = 0; i < 1000; i++)
    santa.update(1 / 30, VIEW, true, () => [ROOFS.land])
  expect(santa.doing?.manner).toBe('land')
  santa.update(1 / 30, { ...VIEW, x: 9000 }, true, () => [])
  expect(santa.doing).toBeNull()
})

test('knows which roofs have a chimney and carry the sleigh', () => {
  const home: Building = {
    x: 10,
    y: 10,
    w: 17,
    h: 10,
    form: 'haus',
    wall: 'weiss',
    roof: 'rot',
    shape: 'gabled',
    ridge: 'side',
    floors: 1,
  }
  const manner = (changes: Partial<Building>) =>
    mannerOf(roofOf({ ...home, ...changes }, 1)!)
  expect(manner({})).toBe('land')
  expect(manner({ w: 9 })).toBe('rope')
  expect(manner({ ridge: 'front' })).toBe('rope')
  expect(manner({ shape: 'flat' })).toBe('beam')
  expect(manner({ form: 'garage', w: 4 })).toBe('beam')
  expect(roofOf({ ...home, wing: 1 }, 1)).toBeNull()
})
