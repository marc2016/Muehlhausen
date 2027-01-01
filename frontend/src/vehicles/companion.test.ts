import { expect, test } from 'vitest'

import { secondTones, withCompanion } from './companion'
import { type Kind, KINDS } from './kinds'
import { MATERIALS, type Model } from './model'

/** How much of each material can be seen in a model. */
function count({ length, width, height, at }: Model) {
  const found = new Map<string, number>()
  for (let x = -length / 2 + 0.25; x < length / 2; x += 0.5)
    for (let y = -width / 2 + 0.25; y < width / 2; y += 0.5)
      for (let z = 0.25; z < height; z += 0.5) {
        const name = at(x, y, z)
        if (name) found.set(name, (found.get(name) ?? 0) + 1)
      }
  return found
}

const roomy = (Object.entries(KINDS) as [string, Kind][]).filter(
  // In a wheelbarrow only the companion sits; see barrows.test.ts.
  ([, { open, single, size, pushed }]) =>
    !open && !single && !size.eye && !pushed,
)

test.each(roomy)('two people are seen in: %s', (_, { driven }) => {
  const model = withCompanion(driven[0]),
    both = count(model)
  // Somebody on a bench of their own is a figure, whose limbs are hidden.
  if (model.guest && !both.has('skin2')) return
  for (const part of ['skin', 'skin2'])
    expect(both.get(part)).toBeGreaterThan(5)
  const [one, two] = [both.get('skin')!, both.get('skin2')!]
  expect(Math.max(one, two) / Math.min(one, two)).toBeLessThan(1.6)
  // Every material has a colour.
  const tones = { ...MATERIALS, ...secondTones({}), ...KINDS.car.colours[0] }
  for (const name of both.keys())
    if (name.endsWith('2')) expect(tones).toHaveProperty(name)
})
