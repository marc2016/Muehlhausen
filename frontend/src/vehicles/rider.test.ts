import { expect, test } from 'vitest'

import { type Look, P, rgb } from '../map/art'
import { type Kind, KINDS, type KindName } from './kinds'
import { HEADINGS, type Model, paint } from './model'
import { clothes } from './rider'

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
    [
      'bicycle',
      'skateboard',
      'skates',
      'iceskates',
      'postBike',
      'sled',
    ] as const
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

/** How many pixels of a rider have the colour. */
function pixelsOf(colour: string, look: Look, heading: number) {
  const { colours, driven }: Kind = KINDS.bicycle,
    tones = { ...colours[0], ...clothes(look).tones },
    { canvas } = paint(driven[0], heading, tones, undefined, look),
    { data } = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height),
    wanted = rgb(colour).join()
  let n = 0
  for (let i = 0; i < data.length; i += 4)
    if (data.slice(i, i + 3).join() === wanted) n++
  return n
}

test('a beard is seen on a bicycle, but not from behind', () => {
  const beardHair = '#12f4a7',
    look: Look = { ...P.du, whiskers: 'long', beardHair }
  for (const heading of [0, quarter / 2, quarter, quarter * 2])
    expect(pixelsOf(beardHair, look, heading)).toBeGreaterThan(40)
  expect(pixelsOf(beardHair, look, quarter * 3)).toBe(0)
  expect(clothes(look).key).not.toBe(clothes(P.du).key)
})
