import { CAR, CAR_MODELS } from './car'
import type { Drive } from './drive'
import type { Model } from './model'
import { model, wheel } from './parts'

const { abs, hypot, max } = Math

export const POLICE: Drive = {
  ...CAR,
  speed: CAR.speed * 1.15,
  power: CAR.power * 1.2,
}
export const DOCTOR: Drive = { ...POLICE, length: 46 }
export const POLICE_VAN: Drive = {
  ...CAR,
  length: 54,
  width: 20,
  speed: CAR.speed * 0.98,
  radius: 32,
}
export const AMBULANCE: Drive = {
  ...POLICE_VAN,
  length: 60,
  width: 21,
  speed: CAR.speed * 0.94,
  radius: 36,
}

/** Letters of three by five pixels, row by row. */
const LETTERS: Record<string, string> = {
  A: '010101111101101',
  D: '110101101101110',
  E: '111100110100111',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  L: '100100100100111',
  N: '110101101101101',
  O: '111101101101111',
  P: '111101111100100',
  R: '110101110101101',
  T: '111010010010010',
  U: '101101101101111',
  X: '101101010101101',
  Z: '111001010100111',
}

/**
 * Is a point of the side of a vehicle part of a word? The word is around
 * `middle`, its foot at `foot`, and can be read from outside on both sides. The
 * pixels of the letters are `wide` by `high` units.
 */
export function word(
  text: string,
  x: number,
  y: number,
  z: number,
  middle: number,
  foot: number,
  wide = 0.5,
  high = 0.5,
) {
  const long = text.length * 4 - 1,
    along = (y > 0 ? x - middle : middle - x) / wide + long / 2,
    row = 4 - Math.floor((z - foot) / high),
    column = Math.floor(along)
  if (row < 0 || row > 4 || column < 0 || column >= long) return false
  if (column % 4 === 3) return false
  return LETTERS[text[column >> 2]][row * 3 + (column % 4)] === '1'
}

/** Two blue lights on the roof, with a dark part between them. */
const lights = (
  x: number,
  y: number,
  z: number,
  at: number,
  roof: number,
  half: number,
) => {
  const b = abs(y)
  if (abs(x - at) > 1.8 || b > half || z < roof || z >= roof + 2.2)
    return undefined
  if (z < roof + 0.5 || b < 1.6) return 'black'
  return y < 0 ? 'blueLeft' : 'blueRight'
}

/** A car like the others in the village, in the colours of the police. */
export const policeCar = (driven: boolean) => {
  const car = driven ? CAR_MODELS.driven : CAR_MODELS.empty
  return model(44, 21, 21, (x, y, z) => {
    const light = lights(x, y, z, -2, 17.5, 7)
    if (light) return light
    const what = car.at(x, y, z)
    if (what !== 'paint' && what !== 'seam') return what
    const b = abs(y)
    if (z > 4.6 && z < 9.6 && (b > 9.3 || abs(x) > 20.4)) {
      if (z < 5.4) return 'neon'
      return b > 9.3 && word('POLIZEI', x, y, z, -2.2, 6.4) ? 'white' : 'band'
    }
    // A band over the bonnet
    return z > 9.5 && x > 11 && b < 5 && b > 3.4 ? 'band' : what
  })
}

/** A higher car for the emergency doctor. */
export const doctorCar = (driven: boolean) => {
  const car = driven ? CAR_MODELS.driven : CAR_MODELS.empty
  return model(48, 23, 25, (x, y, z) => {
    const light = lights(x, y, z, -1, 20.6, 7.5)
    if (light) return light
    const b = abs(y)
    // Rails on the roof
    if (b > 6.6 && b < 7.8 && x > -16 && x < -4 && z > 20.4 && z < 21.6)
      return 'black'
    const what = car.at(x / 1.08, y / 1.06, z / 1.18)
    if (what !== 'paint' && what !== 'seam') return what
    if (z > 5.2 && z < 11 && (b > 9.8 || abs(x) > 22)) {
      if (b > 9.8 && word('NOTARZT', x, y, z, -2.4, 7)) return 'white'
      return z < 6 || z > 10.2 ? 'white' : 'band'
    }
    return what
  })
}

interface Van {
  long: number
  high: number
  /** Where the cabin ends and the box begins; the box may be wider. */
  box: number
  text: string
  /** Has the box windows like a bus? */
  windows: boolean
}

/** A van with a short bonnet: a bus of the police or, with a box, an ambulance. */
const van = ({ long, high, box, text, windows }: Van, driven: boolean): Model =>
  model(long + 4, 25, high + 4, (x, y, z) => {
    const b = abs(y),
      end = long / 2,
      front = end - 9
    for (const at of [front, -end + 11]) {
      const w = wheel(x, b, z, at, 4.6, 7, 10.4)
      if (w) return w === 'rim' ? 'chrome' : w
      if (hypot(x - at, z - 4.6) < 5.5 && b > 7) return undefined
    }
    const light =
      lights(x, y, z, windows ? box - 4 : box - 1.8, high, 8) ??
      lights(x, y, z, -end + 3, high, 8)
    if (light) return light
    // Mirrors
    if (x > end - 13 && x < end - 11 && b > 9.5 && b < 12 && z > 11 && z < 15.5)
      return 'black'
    if (z < 2.5 || abs(x) > end) return undefined
    if (x < box) {
      const half = windows ? 9.9 : 10.4
      if (b > half || z >= high) return undefined
      if (max(0, -x - end + 1.5) ** 2 + max(0, b - half + 1.5) ** 2 > 2)
        return undefined
      if (z < 4) return 'black'
      const rear = x < -end + 0.8
      if (rear) {
        if (b > 7 && z > 5 && z < 8.5) return 'rear'
        if (b < 2.8 && z > 4.5 && z < 6.5) return 'plate'
        if (b < 0.4) return 'seam'
        if (b > 1.5 && b < 7 && z > 13 && z < 19)
          return z > 17 ? 'glint' : 'glass'
        return stripes(x, y, z, '')
      }
      if (b < half - 0.6) return z > high - 0.8 ? 'paint' : 'black'
      if (windows && z > 12 && z < 18.5 && x > -end + 4) {
        if (abs(((x + 60) % 11) - 5.5) > 4.9) return 'paint'
        return z > 16.5 ? 'glint' : 'glass'
      }
      if (!windows && x > box - 11 && x < box - 5 && z > 14 && z < 19)
        return z > 17 ? 'glint' : 'glass'
      if (!windows && z > high - 2 && z < high - 1) return 'band'
      if (abs(x - box + 13) < 0.35 && z > 5) return 'seam'
      return stripes(x, y, z, text)
    }
    // The cabin: a slanted windscreen and a short bonnet
    const slope = end - 0.5 - max(0, z - 9.5) * (z < 12 ? 2 : 0.62)
    if (b > 9.6 || z >= 20.5 || x > slope) return undefined
    if (z < 4) return 'black'
    const ahead = x > slope - 1.3
    if (ahead && z < 10) {
      if (b > 6 && z > 6.5 && z < 9) return 'lamp'
      if (b < 2.8 && z > 4.5 && z < 6.3) return 'plate'
      if (b < 5.5 && z > 6.6 && z < 9)
        return ((z * 2) | 0) % 2 ? 'black' : 'seam'
      return 'paint'
    }
    if (z > 11.5 && z < 19) {
      if (ahead) {
        if (b > 8.8) return 'black'
        if (driven && y < -2 && y > -7 && z < 17.5)
          return z < 13.4 ? 'shirt' : z > 16 ? 'hair' : 'skin'
        return z > 16.8 ? 'glint' : 'glass'
      }
      if (b > 9) {
        if (x < box + 1.2 || x > slope - 2.4) return 'paint'
        if (driven && y < 0 && x < slope - 3.5 && z < 17.5)
          return z < 13.4 ? 'shirt' : z > 16 || x < box + 2.5 ? 'hair' : 'skin'
        return z > 16.8 ? 'glint' : 'glass'
      }
    }
    if (b > 9) {
      if (abs(x - box - 0.4) < 0.4) return 'seam'
      if (z > 9.8 && z < 10.6 && abs(x - box - 3) < 1) return 'chrome'
      return stripes(x, y, z, '')
    }
    return 'paint'
  })

function stripes(x: number, y: number, z: number, text: string) {
  if (z < 5 || z > 11) return 'paint'
  if (text && word(text, x, y, z, -3, 6.9)) return 'white'
  return z < 5.9 ? 'neon' : z > 10.2 ? 'paint' : 'band'
}

export const policeVan = (driven: boolean) =>
  van({ long: 54, high: 21.5, box: 11, text: 'POLIZEI', windows: true }, driven)
export const ambulance = (driven: boolean) =>
  van({ long: 60, high: 25, box: 12, text: 'RETTUNG', windows: false }, driven)
