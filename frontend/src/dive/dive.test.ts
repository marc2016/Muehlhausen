import { expect, test } from 'vitest'

import { AFLOAT, AIR, breathe, newSub, steer, type Sub } from './sub'
import {
  DEEP,
  FINDS,
  GATE,
  KEY,
  lock,
  PLACES,
  plain,
  partOf,
  room,
  SECRETS,
  secretAt,
  START,
  VENTS,
  water,
  WIDE,
} from './world'

/** All places that a submarine reaches from the start, on a grid. */
const STEP = 12
function reached() {
  const seen = new Set<number>(),
    wide = Math.ceil(WIDE / STEP),
    at = (x: number, y: number) =>
      Math.round(y / STEP) * wide + Math.round(x / STEP),
    list = [[Math.round(START.x / STEP), Math.round(START.y / STEP)]]
  while (list.length) {
    const [i, j] = list.pop()!
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      const x = a * STEP,
        y = b * STEP
      if (y < START.y || seen.has(at(x, y)) || water(x, y) < 34) continue
      seen.add(at(x, y))
      list.push([a, b])
    }
  }
  return {
    size: seen.size,
    near: (x: number, y: number, far: number) => {
      for (const n of seen)
        if (
          Math.hypot((n % wide) * STEP - x, Math.floor(n / wide) * STEP - y) <
          far
        )
          return true
      return false
    },
  }
}

test('everything can be reached from the lake, once there is the key', () => {
  lock(true)
  const before = reached()
  PLACES.forEach(({ x, y }, n) =>
    expect(before.near(x, y, 80), FINDS[n].name).toBe(x < GATE.x || y < 1800),
  )
  expect(FINDS[KEY].name).toBe('Rostiger Schlüssel')
  lock(false)
  const all = reached()
  lock(true)
  // Far more than the lake.
  expect(all.size * STEP * STEP).toBeGreaterThan(3e6)
  PLACES.forEach(({ x, y }, n) =>
    expect(all.near(x, y, 80), FINDS[n].name).toBe(true),
  )
  VENTS.forEach(({ x, y }) =>
    expect(all.near(x, y, 80), `air at ${x}`).toBe(true),
  )
})

test('the world is closed all around', () => {
  for (let x = 0; x <= WIDE; x += 40) expect(room(x, DEEP - 20)).toBeLessThan(0)
  for (let y = 120; y < DEEP; y += 40) {
    expect(room(20, y)).toBeLessThan(0)
    expect(room(WIDE - 20, y)).toBeLessThan(0)
  }
})

test('there is air on the way to every find', () => {
  for (const { x, y } of PLACES)
    expect(
      Math.min(...VENTS.map((v) => Math.hypot(v.x - x, v.y - y))),
    ).toBeLessThan(1100)
})

test('it stays out of the rock however one steers', () => {
  const sub = newSub()
  let n = 0
  const next = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648
  for (let turn = 0; turn < 150; turn++) {
    const a = next() * Math.PI * 2
    for (let i = 0; i < 60; i++) steer(sub, Math.cos(a), Math.sin(a), 1 / 60)
    expect(room(sub.x, sub.y)).toBeGreaterThan(8)
    expect(sub.y).toBeGreaterThanOrEqual(AFLOAT)
  }
})

test('air is used below and comes back in bubbles', () => {
  const sub: Sub = { ...newSub(), y: 900 }
  breathe(sub, AIR / 2, false)
  expect(sub.air).toBeCloseTo(0.5)
  breathe(sub, 10, true)
  expect(sub.air).toBe(1)
  breathe(sub, AIR * 2, false)
  expect(sub.air).toBe(0)
  sub.y = AFLOAT
  breathe(sub, 10, false)
  expect(sub.air).toBe(1)
})

test('secret chambers look like solid rock from outside', () => {
  SECRETS.forEach(({ room: { x, y } }, n) => {
    expect(room(x, y)).toBeGreaterThan(40)
    expect(room(x, y, plain(partOf(x, y, 1, 1)))).toBeLessThan(0)
    expect(secretAt(x, y)).toBe(n)
  })
  PLACES.forEach(({ x, y }, n) =>
    expect(secretAt(x, y - 20) >= 0, FINDS[n].name).toBe(!!FINDS[n].secret),
  )
})

test('everything lies where it was put, and not in a shaft below', () => {
  PLACES.forEach(({ x, y }, n) => {
    expect(y - FINDS[n].y, FINDS[n].name).toBeLessThan(260)
    expect(x).toBe(FINDS[n].x)
  })
  VENTS.forEach((v, n) => expect(v.y, `air ${n}`).toBeLessThan(2130))
})
