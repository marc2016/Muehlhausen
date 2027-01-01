import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { World } from './map'
import { SIGNS, textWidth, unknownLetters } from './signs'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

test('there is a letter for everything that stands on signs', () => {
  const words = world.things
    .filter(([kind]) => kind === 'street_sign' || kind === 'direction_sign')
    .flatMap(([, , , names]) => names as string[])
  expect(words.length).toBeGreaterThan(100)
  expect(unknownLetters(words.join('').replace(/[<>]/g, ''))).toEqual([])
  expect(unknownLetters('STOP ZONE Umleitung Kreisstadt')).toEqual([])
})

test('a longer word is wider', () => {
  expect(textWidth('Unna')).toBeGreaterThan(textWidth('Un'))
  // Narrow letters take less room than wide ones.
  expect(textWidth('ill')).toBeLessThan(textWidth('mmm'))
})

test('every traffic sign of the street photos can be drawn', () => {
  for (const kind of ['limit70', 'right_first', 'no_stopping', 'bus_stop'])
    expect(SIGNS[kind]).toBeTypeOf('function')
})
