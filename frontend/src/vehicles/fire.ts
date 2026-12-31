import type { Drive } from './drive'
import type { Model, Tones } from './model'

export const FIRE: Drive = {
  length: 60,
  width: 20,
  speed: 185,
  offroad: 90,
  power: 95,
  radius: 38,
}

const LIT: Tones = ['#b4e2ff', '#7cc4ff', '#3f8cf0'],
  DIM: Tones = ['#4a78d0', '#2f56a8', '#223f80']

/** The two blue lights flash in turn; both are dim when they are off. */
export const FLASHES: Record<string, Tones>[] = [
  { blueLeft: LIT, blueRight: DIM },
  { blueLeft: DIM, blueRight: LIT },
  { blueLeft: DIM, blueRight: DIM },
]
export const BEACONS = [
  [21, -6],
  [21, 6],
]
/** The height of the blue lights above the ground. */
export const BEACON_HEIGHT = 24

/** A fire engine with shutters on its sides and a ladder on the roof. */
export const fireEngine = (driven: boolean): Model => ({
  length: 64,
  width: 24,
  height: 28,
  at(x, y, z) {
    const a = Math.abs(x),
      b = Math.abs(y)
    // Wheels
    for (const at of [19, -15]) {
      const r = Math.hypot(x - at, z - 5)
      if (r < 5 && b > 6 && b < 10.4)
        return r < 2.5 && b > 9.8 ? 'chrome' : 'tyre'
      if (r < 6 && b > 6) return undefined
    }
    // Blue lights on the cabin
    for (const [ahead, side] of BEACONS)
      if (Math.hypot(x - ahead, y - side) < 2.2 && z >= 22.5 && z < 25.5)
        return z < 23 ? 'black' : side < 0 ? 'blueLeft' : 'blueRight'
    // The ladder lies on the roof of the box.
    if (z >= 24 && z < 25.5 && x > -29 && x < 11 && y > -7 && y < 0) {
      if (y < -6 || y > -1) return 'chrome'
      return (x + 100) % 4 < 1 ? 'chrome' : undefined
    }
    if (z >= 23 && z < 25 && x > -26 && x < 6 && y > 3 && y < 7) return 'black'
    // Mirrors
    if (x > 27 && x < 29 && b > 9.5 && b < 11.8 && z > 13 && z < 18)
      return 'black'
    if (a > 30 || b > 10 || z < 3) return undefined
    if (z < 5) return b > 9 || a > 28.5 ? 'white' : 'black'
    if (x > 9) return cabin(x, y, z, driven)
    if (x > 8) return z < 21 && b < 9 ? 'black' : undefined
    // The box with the pump and the hoses
    if (z >= 23) return undefined
    if (x < -29.2) {
      if (b > 7 && z > 6 && z < 9) return 'rear'
      if (b < 2.8 && z > 5 && z < 7) return 'plate'
      if (b < 6.5 && z > 8 && z < 20)
        return ((z * 2) | 0) % 3 ? 'chrome' : 'seam'
      return 'paint'
    }
    if (b > 9.4 && z > 8 && z < 20) {
      const part = (x + 29) % 12.3
      if (x > -28 && part > 1 && part < 11.6)
        return ((z * 2) | 0) % 3 ? 'chrome' : 'shade'
    }
    if (b > 9.4 && z > 6 && z < 7.4) return 'white'
    return z > 22.4 && b > 9 ? 'white' : 'paint'
  },
})

function cabin(x: number, y: number, z: number, driven: boolean) {
  const b = Math.abs(y),
    // The windscreen leans back a little.
    end = 30 - Math.max(0, z - 12) * 0.2
  if (z >= 22.5 || x > end) return undefined
  if (x > end - 0.8) {
    if (b > 5.5 && b < 9 && z > 6 && z < 8.5) return 'lamp'
    if (b < 2.8 && z > 5 && z < 6.8) return 'plate'
    if (b < 5 && z > 7.4 && z < 10.5)
      return ((z * 2) | 0) % 2 ? 'black' : 'seam'
    if (z > 12 && z < 20) {
      if (b > 9) return 'black'
      if (driven && y < -2 && y > -7 && z < 18.5)
        return z < 14 ? 'shirt' : z > 16.8 ? 'hair' : 'skin'
      return z > 17.8 ? 'glint' : 'glass'
    }
    return z > 10.8 && z <= 12 ? 'white' : 'paint'
  }
  if (b > 9.4) {
    // Two doors on each side, for the driver and for the crew
    if (z > 12 && z < 20) {
      if (Math.abs(x - 19) < 0.8 || x < 11 || x > end - 1.6) return 'paint'
      if (driven && y < 0 && x > 21 && x < 26 && z < 18.5)
        return z < 14 ? 'shirt' : z > 16.8 || x < 22.5 ? 'hair' : 'skin'
      return z > 17.8 ? 'glint' : 'glass'
    }
    if (Math.abs(x - 19) < 0.4) return 'seam'
    if (z > 10 && z < 10.8 && (Math.abs(x - 21) < 1 || Math.abs(x - 12) < 1))
      return 'chrome'
    if (z > 6 && z < 7.4) return 'white'
  }
  return 'paint'
}
