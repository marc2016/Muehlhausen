import { expect, test } from 'vitest'

import { type Kind, KINDS } from './kinds'
import { paint, painting } from './model'

const pixels = ({ canvas }: { canvas: HTMLCanvasElement }) =>
  canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data

test('a picture drawn in parts is the one drawn at once', () => {
  const kind: Kind = KINDS.tractor,
    whole = paint(kind.empty, 5, kind.colours[0]),
    job = painting(kind.empty, 5, kind.colours[0])
  let calls = 0,
    picture = job(0)
  // No time at all: some rows are drawn each time all the same.
  while (!picture && ++calls < 1000) picture = job(0)
  expect(calls).toBeGreaterThan(2)
  expect(picture).toMatchObject({
    dx: whole.dx,
    dy: whole.dy,
    rise: whole.rise,
  })
  expect(pixels(picture!)).toEqual(pixels(whole))
})
