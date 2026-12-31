import { expect, test } from 'vitest'

import { Fields, type Job, worked, type Working } from './fields'

const map = (land: string, edge = 9) => ({
  cover: () => land,
  edge: () => edge,
})

/** Drives a machine 60 units to the east through (100, 100). */
function pass(fields: Fields, job: Job, wide = 20, from = 70, angle = 0) {
  const machine: Working = {
    at: { x: from, y: 100, angle, speed: 0 },
    job,
    along: 0,
    wide,
  }
  fields.update([])
  for (let i = 0; i <= 20; i++) {
    fields.update([machine])
    machine.at.x += 3
  }
  return machine
}

test('a plough turns stubble into furrows, as wide as it is', () => {
  const fields = new Fields(map('wheat'))
  pass(fields, 'plough')
  expect(fields.at(100, 100).soil).toBe('ploughed')
  expect(fields.at(100, 108).soil).toBe('ploughed')
  expect(fields.at(100, 114).soil).toBe('none')
})

test('a field goes from ripe corn to new seed', () => {
  const fields = new Fields(map('wheat'))
  pass(fields, 'sow')
  expect(fields.at(100, 100).soil).toBe('none')
  pass(fields, 'reap')
  expect(fields.at(100, 100)).toEqual({ soil: 'stubble', cover: 'straw' })
  expect(fields.at(100, 108)).toEqual({ soil: 'stubble', cover: 'none' })
  pass(fields, 'bale')
  expect(fields.at(100, 100)).toEqual({ soil: 'stubble', cover: 'none' })
  pass(fields, 'plough')
  pass(fields, 'harrow')
  pass(fields, 'sow')
  expect(fields.at(100, 100).soil).toBe('sown')
})

test('grass is mown, raked together and picked up', () => {
  const fields = new Fields(map('meadow'))
  pass(fields, 'mow', 80)
  expect(fields.at(100, 125)).toEqual({ soil: 'mown', cover: 'laid' })
  pass(fields, 'rake', 70)
  expect(fields.at(100, 125).cover).toBe('none')
  expect(fields.at(100, 100).cover).toBe('swath')
  pass(fields, 'gather', 24)
  expect(fields.at(100, 100)).toEqual({ soil: 'mown', cover: 'none' })
})

test('machines do nothing where they do not belong', () => {
  const plain = { soil: 'none', cover: 'none' } as const
  expect(worked('plough', plain, 'grass', 0)).toBeNull()
  expect(worked('mow', plain, 'wheat', 0)).toBeNull()
  expect(worked('reap', plain, 'beet', 0)).toBeNull()
  expect(worked('lift', plain, 'beet', 0)).not.toBeNull()
  expect(worked('plough', plain, 'forest', 0)).toBeNull()

  // A road through the field stays as it is, and so does the ground backwards.
  const road = new Fields(map('wheat', 1))
  pass(road, 'plough')
  expect(road.tiles.size).toBe(0)
  const back = new Fields(map('wheat'))
  pass(back, 'plough', 20, 70, Math.PI)
  expect(back.tiles.size).toBe(0)
})

test('enough straw makes a bale, and a vehicle rolls it away', () => {
  const fields = new Fields(map('wheat'))
  for (const from of [70, 130, 190, 250, 310]) pass(fields, 'reap', 20, from)
  for (const from of [70, 130, 190, 250, 310]) pass(fields, 'bale', 20, from)
  // Every pass was another machine here; one that goes on fills up.
  expect(fields.bales).toHaveLength(0)
  const long = new Fields(map('wheat')),
    at = { x: 70, y: 100, angle: 0, speed: 0 }
  for (const job of ['reap', 'bale'] as const) {
    at.x = 70
    long.update([])
    for (let i = 0; i < 150; i++) {
      long.update([{ at, job, along: 0, wide: 20 }])
      at.x += 3
    }
  }
  expect(long.bales).toHaveLength(1)
  const [bale] = long.bales,
    { y } = bale
  long.push({ x: bale.x, y: y - 10, angle: 0, speed: 0 }, 40, 20)
  expect(bale.y).toBeGreaterThan(y)
})

test('nothing is left out in a curve', () => {
  const fields = new Fields(map('meadow')),
    at = { x: 0, y: 0, angle: 0, speed: 0 }
  // Around (500, 400) with a radius of 60, in coarse steps.
  for (let i = 0; i <= 12; i++) {
    const turn = i * 0.13
    Object.assign(at, {
      x: 500 + Math.sin(turn) * 60,
      y: 400 - Math.cos(turn) * 60,
      angle: turn,
    })
    fields.update([{ at, job: 'mow', along: 0, wide: 80 }])
  }
  for (let turn = 0.2; turn < 1.4; turn += 0.02)
    expect(
      fields.at(500 + Math.sin(turn) * 97, 400 - Math.cos(turn) * 97).soil,
    ).toBe('mown')
})
