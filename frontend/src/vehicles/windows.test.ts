import { expect, test } from 'vitest'

import { type Look, P, rgb } from '../map/art'
import { secondTones, withCompanion } from './companion'
import { type Kind, KINDS, type KindName } from './kinds'
import { HEADINGS, paint } from './model'
import { clothes } from './rider'

const quarter = HEADINGS / 4,
  DOWN = quarter,
  UP = quarter * 3,
  /** Everybody is behind glass in these. */
  closed = (Object.entries(KINDS) as [KindName, Kind][]).filter(
    ([, { driven, open }]) => {
      const { length, width, height, figure, at } = driven[0]
      if (figure || open) return false
      for (let x = -length / 2; x < length / 2; x += 0.5)
        for (let y = -width / 2; y < width / 2; y += 0.5)
          for (let z = 0.25; z < height; z += 0.5)
            if (at(x, y, z) === 'hair' || at(x, y, z) === 'helmet') return true
      return false
    },
  )

/** How many pixels of a vehicle with somebody in it have one of these colours. */
function seen(
  kind: Kind,
  heading: number,
  look: Look,
  colours: string[],
  guest?: Look,
  snow = 0,
) {
  const tones = {
      ...kind.colours[0],
      ...kind.blue?.at(-1),
      ...clothes(look).tones,
      ...(guest && secondTones(clothes(guest).tones)),
    },
    model = guest ? withCompanion(kind.driven[0]) : kind.driven[0],
    { canvas, faces } = paint(
      model,
      heading,
      tones,
      undefined,
      look,
      snow,
      guest,
    ),
    { data } = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height),
    wanted = new Set(colours.map((one) => rgb(one).join()))
  let n = 0
  for (let i = 0; i < data.length; i += 4)
    if (wanted.has(`${data[i]},${data[i + 1]},${data[i + 2]}`)) n++
  return { n, faces }
}

const EYE = '#2b1a24',
  HAIR = '#12f4a7',
  look: Look = { ...P.du, hair: HAIR, hl: HAIR, hat: undefined },
  other: Look = { ...look, hair: '#f412a7', hl: '#f412a7' }

test('most vehicles have windows', () => {
  expect(closed.length).toBeGreaterThan(25)
})

test.each(closed)('the face is seen from the front in: %s', (_, kind) => {
  const { n, faces } = seen(kind, DOWN, look, [EYE])
  // Both eyes; each has nine pixels, and a window may hide some.
  expect(n).toBeGreaterThanOrEqual(12)
  expect(faces).toHaveLength(1)
})

test.each(closed)('nobody is seen in an empty one: %s', (_, kind) => {
  expect(
    paint(kind.empty, DOWN, { ...kind.colours[0], ...kind.blue?.at(-1) }).faces,
  ).toEqual([])
})

test.each(['car', 'estate', 'tractor'] as const)(
  'from behind the hair is seen in a %s, and no eyes',
  (kind) => {
    expect(seen(KINDS[kind], UP, look, [HAIR]).n).toBeGreaterThan(40)
    expect(seen(KINDS[kind], UP, look, [EYE]).n).toBe(0)
  },
)

test.each(['car', 'tractor', 'lorry', 'bus'] as const)(
  'two people are seen from the front in a %s',
  (kind) => {
    const { n, faces } = seen(KINDS[kind], DOWN, look, [EYE], other)
    expect(n).toBeGreaterThanOrEqual(18)
    expect(faces).toHaveLength(2)
  },
)

test('a light in the cabin is where the face is', () => {
  const { faces } = seen(KINDS.car, DOWN, look, [])
  // The driver sits on the left, which is the right when the car comes down.
  expect(faces![0][0]).toBeGreaterThan(1)
  expect(faces![0][1]).toBeLessThan(0)
})

test('people in a boat are drawn as they are', () => {
  for (const kind of (Object.values(KINDS) as Kind[]).filter((k) => k.boat))
    expect(seen(kind, DOWN, look, []).faces).toEqual([])
})
