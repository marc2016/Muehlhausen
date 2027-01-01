import { expect, test } from 'vitest'

import type { PixelCanvas } from '../map/pixels'
import { PEOPLE } from '../map/passers'
import type { Side } from '../map/player'
import { pose } from '../map/poses'
import { PIXELS } from '../play/goods'
import { carrying } from './look'

/** How many pixels of the yellow of a beer are to be seen. */
function beer(side: Side, child: boolean) {
  const look = { ...PEOPLE[0], child },
    c = carrying(pose(look, side, 0), look, side, 0, 'lager', false),
    { data } = c as unknown as PixelCanvas
  let count = 0
  for (let i = 0; i < data.length; i += 4)
    if (data[i] === 0xff && data[i + 1] === 0xd2 && data[i + 2] === 0x4a)
      count++
  return count
}

test('a beer in the hand is large enough to recognise', () => {
  const drawn = PIXELS.lager.join('').split('y').length - 1
  for (const side of [0, 1, 2] as const) {
    // Less than that, and details of its picture would be missing.
    expect(beer(side, false)).toBeGreaterThan(drawn)
    expect(beer(side, true)).toBe(beer(side, false))
  }
})
