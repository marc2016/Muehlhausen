import type { Look } from '../map/art'
import { bicycle, BICYCLE, riding } from './bicycle'
import type { Drive } from './drive'
import type { Model, Tones } from './model'
import { model, wheel } from './parts'
import { word } from './rescue'
import { clothes } from './rider'

const { abs, hypot, max } = Math

/** What is written on the parcel van. */
export const BRAND = 'DHL'

export const PARCEL_VAN: Drive = {
  length: 56,
  width: 22,
  speed: 170,
  offroad: 75,
  power: 95,
  radius: 38,
}
export const POST_BIKE: Drive = {
  ...BICYCLE,
  length: BICYCLE.length + 6,
  width: 11,
}

/** Brings the parcels: yellow cap, red shirt. */
export const DRIVER: Look = {
  skin: '#e8b08a',
  hair: '#4a2c1c',
  hl: '#6e4630',
  shirt: '#d40511',
  pants: '#3a3f4a',
  shoe: '#2a2420',
  hat: '#ffcc00',
}
/** Brings the letters: navy blue with a yellow scarf. */
export const POSTMAN: Look = {
  skin: '#f2c39c',
  hair: '#b9b4ac',
  hl: '#dcd8d0',
  shirt: '#2f4a7c',
  pants: '#2c3446',
  shoe: '#2a2420',
  scarf: '#ffcc00',
  hat: '#ffcc00',
  beard: true,
}

const YELLOW: Tones = ['#ffe14d', '#ffcc00', '#d9a400'],
  RED: Tones = ['#f0303a', '#d40511', '#a0040d']

export const VAN_TONES: Record<string, Tones> = {
  paint: YELLOW,
  brand: RED,
  seam: ['#e0b000', '#c99700', '#a87c00'],
  ...clothes(DRIVER).tones,
  hair: YELLOW,
}
export const BIKE_TONES: Record<string, Tones> = {
  paint: YELLOW,
  seam: ['#e0b000', '#c99700', '#a87c00'],
  horn: ['#3a3a40', '#1f1d26', '#141318'],
  ...clothes(POSTMAN).tones,
  // The cap covers the hair.
  hair: YELLOW,
  locks: YELLOW,
}

/** A high box behind a cabin with a short bonnet. */
const van = (driven: boolean): Model =>
  model(60, 27, 30, (x, y, z) => {
    const b = abs(y),
      end = 28,
      box = 11,
      high = 27
    for (const at of [end - 9, -end + 12]) {
      const w = wheel(x, b, z, at, 4.6, 7.4, 10.8)
      if (w) return w === 'rim' ? 'chrome' : w
      if (hypot(x - at, z - 4.6) < 5.5 && b > 7.4) return undefined
    }
    if (x > end - 12 && x < end - 10 && b > 9.6 && b < 12.4 && z > 11 && z < 16)
      return 'black'
    if (z < 2.5 || abs(x) > end) return undefined
    if (x < box) {
      const half = 11
      if (b > half || z >= high) return undefined
      if (max(0, -x - end + 1.5) ** 2 + max(0, b - half + 1.5) ** 2 > 2)
        return undefined
      if (z < 4) return 'black'
      if (x < -end + 0.8) {
        if (b > 8.4 && z > 5 && z < 9) return 'rear'
        if (b < 2.8 && z > 4.6 && z < 6.4) return 'plate'
        if (word(BRAND, y, 1, z, 0, 13, 1.1, 1.3)) return 'brand'
        // Two doors with their handles
        if (b < 0.35) return 'seam'
        if (b < 1.6 && z > 9.5 && z < 10.6) return 'chrome'
        return 'paint'
      }
      if (b > half - 0.6) {
        if (word(BRAND, x, y, z, -8.5, 11.5, 2.4, 2)) return 'brand'
        // Red stripes to both sides of the letters
        const row = z - 11.5
        if (abs(x + 8.5) > 14.5 && x > -end + 1.5 && x < box - 1 && row > 0)
          return row < 7 && row % 2.4 < 1.2 ? 'brand' : 'paint'
        if (z > high - 1) return 'seam'
      }
      return 'paint'
    }
    const slope = end - 0.5 - max(0, z - 10) * (z < 12.5 ? 2 : 0.55)
    if (b > 10 || z >= 21.5 || x > slope) return undefined
    if (z < 4) return 'black'
    const ahead = x > slope - 1.3
    if (ahead && z < 10.5) {
      if (b > 6.2 && z > 6.5 && z < 9.2) return 'lamp'
      if (b < 2.8 && z > 4.6 && z < 6.4) return 'plate'
      return b < 5.6 && z > 7 && z < 9 ? 'brand' : 'paint'
    }
    if (z > 12 && z < 19.8) {
      if (ahead) {
        if (b > 9.2) return 'black'
        if (driven && y < -2 && y > -7.4 && z < 18.4)
          return z < 14 ? 'shirt' : z > 16.8 ? 'hair' : 'skin'
        return z > 17.6 ? 'glint' : 'glass'
      }
      if (b > 9.4) {
        if (x < box + 1.2 || x > slope - 2.4) return 'paint'
        if (driven && y < 0 && x < slope - 3.5 && z < 18.4)
          return z < 14 ? 'shirt' : z > 16.8 ? 'hair' : 'skin'
        return z > 17.6 ? 'glint' : 'glass'
      }
    }
    if (b > 9.4) {
      if (abs(x - box - 0.4) < 0.4) return 'seam'
      if (z > 10.2 && z < 11 && abs(x - box - 3) < 1) return 'chrome'
    }
    return 'paint'
  })

export const parcelVan = { empty: van(false), driven: van(true) }

/** A bicycle with a yellow box in front and bags at the back. */
const loaded = (of: Model): Model => ({
  figure: of.figure,
  ...model(40, 16, 36, (x, y, z) => {
    const b = abs(y)
    if (x > 9.5 && x < 17 && b < 5 && z > 11 && z < 18.5) {
      if (z > 17.4 && b < 4.2 && x > 10.3 && x < 16.2)
        // Letters look out of it.
        return ((y + 9) * 1.3) % 2 < 1.3 ? 'white' : 'seam'
      // A post horn, no bigger than a few pixels
      if (b > 4.4 && hypot(x - 13.2, z - 14.4) < 1.7) return 'horn'
      return z < 12 ? 'seam' : 'paint'
    }
    if (x > -14 && x < -6 && b > 1.6 && b < 5.4 && z > 5 && z < 12.4) {
      if (z > 11.2) return 'seam'
      return b > 4.8 && hypot(x + 10, z - 8.4) < 1.7 ? 'horn' : 'paint'
    }
    if (x > -14 && x < -6 && b < 2 && z > 12 && z < 13) return 'black'
    return of.at(x, y, z)
  }),
})

export const postBike = { empty: loaded(bicycle), driven: riding.map(loaded) }
