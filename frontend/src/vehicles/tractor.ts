import type { Drive } from './drive'
import type { Model } from './model'

export const TRACTOR: Drive = {
  length: 38,
  width: 22,
  speed: 120,
  offroad: 105,
  power: 70,
  radius: 30,
  hitch: -21,
}

/** A tractor with high rear wheels, a narrow bonnet and a glass cabin. */
export const tractor = (driven: boolean): Model => ({
  length: 44,
  width: 24,
  height: 28,
  at(x, y, z) {
    const b = Math.abs(y)
    const rear = Math.hypot(x + 8, z - 9),
      front = Math.hypot(x - 13, z - 5.5)
    if (rear < 9 && b > 5.5 && b < 11)
      return rear < 5 && b > 10.3 ? 'rim' : tread(x + 8, z - 9, rear, 9)
    if (front < 5.5 && b > 5 && b < 9.5)
      return front < 3 && b > 8.9 ? 'rim' : tread(x - 13, z - 5.5, front, 5.5)
    // Mudguards over the rear wheels
    if (b > 5 && b < 10.5 && rear < 10.6 && rear > 9.4 && z > 11) return 'paint'
    // Axles, frame and the drawbar for the trailer
    if (b < 6 && (rear < 2 || front < 1.8)) return 'black'
    if (b < 2.8 && x > -16 && x < 17 && z > 4 && z < 9) return 'black'
    if (b < 1 && x < -15 && x > -21.5 && z > 5 && z < 6.5) return 'chrome'
    // Bonnet
    if (x > 1 && x < 19 && z >= 8.5 && z < 16.5 - Math.max(0, x - 14) * 0.35) {
      if (b < 4.6) {
        if (x > 18 && z > 10 && z < 12.5 && b > 2) return 'lamp'
        if (x > 18.2) return 'black'
        if (b > 4 && x > 7 && x < 16 && z > 10 && z < 14 && ((x * 2) | 0) % 3)
          return 'black'
        return b < 0.5 && z > 15 ? 'seam' : 'paint'
      }
    }
    // Exhaust
    if (Math.hypot(x - 5, y - 4) < 1 && z > 14 && z < 24) return 'chrome'
    // Cabin
    const t = (z - 11) / 13
    if (t < 0) return b < 5.5 && x > -14 && x < 2 && z > 7 ? 'paint' : undefined
    const front2 = 2 - t * 1.5,
      back = -14 + t * 1.5,
      side = 7.5 - t * 0.6
    if (z > 24 && z < 27 && x > -14 && x < 2.5 && b < 8) return 'paint'
    if (t > 1 || x > front2 || x < back || b > side) return undefined
    if (z < 13) return 'paint'
    const edge = x > front2 - 1 || x < back + 1
    if (edge && b > side - 1) return 'black'
    if (driven && z < 22) {
      const head = z > 15.5
      if (edge && b < 3)
        return !head ? 'shirt' : z > 19 || x < -6 ? 'hair' : 'skin'
      if (!edge && x > -9 && x < -3.5)
        return !head ? 'shirt' : z > 19 || x < -7 ? 'hair' : 'skin'
    }
    return z > 20 ? 'glint' : 'glass'
  },
})

/** The profile of a large tyre. */
function tread(x: number, z: number, r: number, radius: number) {
  const turn = ((Math.atan2(z, x) / Math.PI) * radius * 1.4 + 100) % 2
  return r > radius - 1.1 && turn < 1 ? 'mud' : 'tyre'
}
