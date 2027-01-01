import { expect, test } from 'vitest'

import {
  lookFrom,
  PARTS,
  randomAvatar,
  readAvatar,
  USUAL,
} from '../avatar/avatar'
import { tipOf } from '../gear/look'
import { clothes } from '../vehicles/rider'
import { type Look, P, person, SHORTER, TALL } from './art'
import { CHILDREN, childDressed } from './children'

const child: Look = { ...P.du, child: true }

test('a child is smaller than a grown-up, whatever it wears', () => {
  for (const wears of [{}, { hat: '#ff0000', headgear: 'beanie' }] as const)
    for (const side of [0, 1, 2, 3])
      for (const step of [0, 1, 2, 3]) {
        const small = person({ ...child, ...wears }, side, step),
          large = person({ ...P.du, ...wears }, side, step)
        expect(large.h - small.h).toBe(SHORTER)
        expect(small.w).toBe(large.w)
      }
})

test('every figure has the same height in every step, also when it sits', () => {
  // The outline adds a unit on every side.
  for (const side of [0, 1, 2, 3])
    for (const step of [0, 1, 2, 3])
      expect(person(P.du, side, step).h).toBe(TALL + 2)
  expect(person(P.du, 0, 0, true).h).toBe(TALL + 2)
  expect(person(P.du, 0, 0, false, true).h).toBeGreaterThan(TALL + 2)
})

test('the avatar can be a child, which has no beard', () => {
  const beard = PARTS.beard.list.findIndex(([name]) => name === 'Vollbart'),
    avatar = readAvatar({ age: 1, beard, beardColour: 3 })!
  expect(lookFrom(avatar)).toEqual(child)
  // It is there again for the grown-up.
  expect(lookFrom({ ...avatar, age: 0 }).beard).toBe(true)
  expect(readAvatar({ skin: 1 })!.age).toBe(USUAL.age)
})

test('chance does not change how old the figure is', () => {
  for (let i = 0; i < 20; i++) {
    expect(randomAvatar(1).age).toBe(1)
    expect(randomAvatar().age).toBe(0)
  }
})

test('children hold things lower and are drawn on wheels as children', () => {
  expect(tipOf('lantern', 0, true)[1]).toBe(tipOf('lantern', 0)[1] + SHORTER)
  expect(clothes(child).key).not.toBe(clothes(P.du).key)
})

test('the children of the village dress for the season and the rain', () => {
  for (const who of CHILDREN.keys()) {
    const winter = childDressed(who, 'winter')
    expect(winter).toMatchObject({ child: true, top: 'puffer' })
    expect(childDressed(who, 'winter')).toBe(winter)
    expect(childDressed(who, 'sommer').top).toBe('tshirt')
    expect(childDressed(who, 'herbst', true).top).toBe('rain')
  }
})
