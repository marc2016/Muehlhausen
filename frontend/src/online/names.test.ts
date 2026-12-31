import { expect, test } from 'vitest'

import { stack } from './names'

const at = (x: number, y: number, wide = 60) => ({ x, y, wide })

test('names apart from each other stay above their players', () => {
  expect(stack([at(100, 100), at(200, 100), at(100, 130)])).toEqual([
    100, 100, 130,
  ])
})

test('names of players in one place stand in rows', () => {
  expect(stack([at(100, 100), at(100, 100), at(110, 95)])).toEqual([
    100, 86, 72,
  ])
})

test('a name that moves up does not cover a third one there', () => {
  expect(stack([at(100, 100), at(100, 87), at(120, 98)])).toEqual([100, 86, 72])
})

test('a player who leaves the picture and comes back needs no new tag', async () => {
  // A page of the simplest kind, which counts what would make it lay itself out.
  let made = 0,
    asked = 0
  const element = () => {
    made++
    return {
      style: {} as Record<string, string>,
      className: '',
      textContent: '',
      append() {},
      remove() {},
      get offsetWidth() {
        asked++
        return 40
      },
    }
  }
  Object.assign(globalThis, {
    document: { createElement: element },
    devicePixelRatio: 2,
  })
  const { Names } = await import('./names')
  const layer = element(),
    names = new Names(layer as unknown as HTMLElement),
    anna = { id: 7, name: 'Anna', x: 100, y: 100 }
  names.show([anna])
  const before = [made, asked]
  for (let i = 0; i < 20; i++) {
    names.show([])
    names.show([{ ...anna, x: 100 + i }])
  }
  expect([made, asked]).toEqual(before)
  // Another player of the same name is measured from memory.
  names.show([anna, { ...anna, id: 8 }])
  expect([made, asked]).toEqual([before[0] + 1, before[1]])
})
