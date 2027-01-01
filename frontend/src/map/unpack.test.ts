import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { IMAGES } from './files'
import { png } from './png'
import { unpack } from './unpack'

test.each(IMAGES)(
  'every number of %s is read as it is in the file',
  async (name) => {
    const file = `public/map/${name}.png`,
      { buffer } = Uint8Array.from(readFileSync(file)),
      all = await unpack(buffer),
      wanted = png(file),
      // Of a grey picture there is one number for each pixel, the test's reader gives four.
      step = wanted.length / all.length
    expect(step).toBe(name === 'land' || name === 'walks' ? 4 : 1)
    let wrong = 0
    for (let i = 0; i < all.length; i++)
      if (all[i] !== wanted[i * step]) wrong++
    expect(wrong).toBe(0)
  },
  // Millions of numbers, and the machine may have other work.
  30_000,
)
