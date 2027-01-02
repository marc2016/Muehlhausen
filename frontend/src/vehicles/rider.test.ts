import { expect, test } from 'vitest'

import { type Look, P, rgb, TALL } from '../map/art'
import { type Kind, KINDS, type KindName } from './kinds'
import { HEADINGS, type Model, paint } from './model'
import { clothes } from './rider'

const EYE = rgb('#2b1a24').join()

/** How many pixels of eyes are seen; one eye has nine, as on foot. */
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
    ['bicycle', 'skateboard', 'skates', 'postBike', 'sled'] as const
  ).flatMap((kind) => {
    const { driven, jump = [] }: Kind = KINDS[kind]
    return [...driven, ...jump].map((model, i) => [kind, i, model] as const)
  })

test.each(riders)('the face on a %s fits its direction (%i)', (kind, _, m) => {
  expect(eyes(kind, m, quarter)).toBe(18)
  expect(eyes(kind, m, 0)).toBe(10)
  expect(eyes(kind, m, quarter * 2)).toBe(10)
  expect(eyes(kind, m, quarter * 3)).toBe(0)
})

/** How high a picture is from its first to its last row, in units. */
function high({ canvas }: ReturnType<typeof paint>) {
  const { width, height } = canvas,
    { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height),
    rows = Array.from({ length: height }, (_, y) => y).filter((y) =>
      data
        .subarray(y * width * 4, (y + 1) * width * 4)
        .some((v, i) => i % 4 === 3 && v > 200),
    )
  return (rows.at(-1)! - rows[0] + 1) / 2
}

test.each([
  ['skates', 2],
  ['skateboard', 4],
] as const)('on %s nobody has longer legs than on foot', (kind, wheels) => {
  const { driven, colours }: Kind = KINDS[kind],
    // The helmet, the edge around the figure and what is seen of the depth
    more = 3.5
  for (const model of driven)
    for (let heading = 0; heading < HEADINGS; heading++)
      expect(
        high(paint(model, heading, colours[0], 'body')),
      ).toBeLessThanOrEqual(TALL + wheels + more)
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
