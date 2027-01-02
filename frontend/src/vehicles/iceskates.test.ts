import { expect, test } from 'vitest'

import { type Look, P, person } from '../map/art'
import { BOOTS } from '../map/poses'
import { leap, skater } from './iceskates'
import { HEADINGS } from './model'

const data = (c: HTMLCanvasElement) => [
    ...c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data,
  ],
  quarter = HEADINGS / 4

test('whoever skates is the figure on foot in white boots', () => {
  const look: Look = { ...P.du, hat: '#3f7fc0', boots: '#5a3420' },
    white: Look = { ...look, shoe: BOOTS, boots: undefined }
  // To the right, to the viewer, to the left and away
  for (const [i, side] of [2, 0, 1, 3].entries())
    expect(data(skater(look, i * quarter, 0))).toEqual(
      data(person(white, side, 0)),
    )
})

test('the steps go on with the way, and each picture is drawn once', () => {
  const at = (way: number) => skater(P.du, 0, way)
  expect(data(at(30))).not.toEqual(data(at(0)))
  expect(at(5)).toBe(at(0))
  expect(at(4 * 28)).toBe(at(0))
})

test('a jump begins and ends on the ice', () => {
  expect([leap(0), leap(0.5), leap(1)]).toEqual([0, 8, 0])
})
