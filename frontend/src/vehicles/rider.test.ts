import { expect, test } from 'vitest'

import { rgb } from '../map/art'
import { type Kind, KINDS, type KindName } from './kinds'
import { HEADINGS, type Model, paint } from './model'

const EYE = rgb('#2b1a24').join()

/** How many pixels of eyes are seen; one eye has twelve. */
function eyes(kind: KindName, model: Model, heading: number) {
  const { canvas } = paint(model, heading, (KINDS[kind] as Kind).colours[0]),
    { data } = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height)
  let n = 0
  for (let i = 0; i < data.length; i += 4)
    if (data.slice(i, i + 3).join() === EYE) n++
  return n
}

const quarter = HEADINGS / 4,
  riders = (
    ['bicycle', 'skateboard', 'skates', 'iceskates', 'postBike'] as const
  ).flatMap((kind) => {
    const { driven, jump = [] }: Kind = KINDS[kind]
    return [...driven, ...jump].map((model, i) => [kind, i, model] as const)
  })

test.each(riders)('the face on a %s fits its direction (%i)', (kind, _, m) => {
  expect(eyes(kind, m, quarter)).toBe(24)
  expect(eyes(kind, m, 0)).toBe(12)
  expect(eyes(kind, m, quarter * 2)).toBe(12)
  expect(eyes(kind, m, quarter * 3)).toBe(0)
})

test('head and helmet fit into the model of every vehicle', () => {
  for (const kind of Object.values(KINDS) as Kind[])
    for (const { height, figure } of [...kind.driven, ...(kind.jump ?? [])])
      if (figure)
        expect(figure.z / 2 + figure.model.height).toBeLessThanOrEqual(height)
})

test('nobody sits on a vehicle that stands around', () => {
  for (const { empty } of Object.values(KINDS) as Kind[])
    expect(empty.figure).toBeUndefined()
})
