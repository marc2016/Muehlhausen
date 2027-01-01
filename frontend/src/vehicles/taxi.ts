import { build, type Shape } from './body'
import { ESTATE, sized, VAN } from './cars'
import type { Model, Tones } from './model'
import { model } from './parts'
import { word } from './rescue'

const { abs } = Math

/**
 * The yellow sign on the roof, less than half as wide as the car. The word is read
 * from the front and the back; a pixel of its letters is one of the picture.
 */
const sign = (x: number, y: number, z: number, at: number, roof: number) => {
  const d = abs(x - at)
  if (d > 1.5 || abs(y) > 4.75 || z < roof || z >= roof + 4) return undefined
  if (z < roof + 0.5) return 'black'
  if (d > 1 && word('TAXI', y, at - x, z, 0, roof + 1)) return 'black'
  return 'sign'
}

const taxi = (
  shape: Shape,
  at: number,
  driven: boolean,
  more?: (x: number, y: number, z: number, what: string) => string,
): Model => {
  const car = build(shape, driven)
  return model(car.length, car.width, Math.ceil(shape.roof + 5), (x, y, z) => {
    const what = sign(x, y, z, at, shape.roof) ?? car.at(x, y, z)
    return what && what !== 'sign' && more ? more(x, y, z, what) : what
  })
}

const PLAIN = (shape: Shape): Shape => ({ ...shape, extra: undefined })

const MINIBUS: Shape = {
  ...PLAIN(VAN),
  blind: undefined,
  posts: [6, -6, -16],
  doors: [16, 6, -7],
}

export const TAXI_SIZE = sized(ESTATE, { speed: 205 })
export const TAXI_VAN_SIZE = sized(VAN, { speed: 180, radius: 38 })

/** An estate car with the word on its doors. */
export const taxiCar = (driven: boolean) =>
  taxi(PLAIN(ESTATE), -2, driven, (x, y, z, what) =>
    (what === 'paint' || what === 'seam') &&
    abs(y) > 9 &&
    word('TAXI', x, y, z, -2, 4.6, 1, 1)
      ? 'black'
      : what,
  )
/** A van with windows all around, for many people. */
export const taxiVan = (driven: boolean) =>
  taxi(MINIBUS, 3, driven, (x, y, z, what) =>
    (what === 'paint' || what === 'seam') &&
    abs(y) > 9 &&
    word('TAXI', x, y, z, -1, 5, 1, 1.1)
      ? 'black'
      : what,
  )
/** The colour that taxis in Germany have: light ivory. */
export const IVORY: Record<string, Tones> = {
  paint: ['#fdf3d4', '#ecdcb0', '#b9a57a'],
  seam: ['#b9a57a', '#b9a57a', '#a08c64'],
  sign: ['#ffe45c', '#ffd21f', '#e0a810'],
}
