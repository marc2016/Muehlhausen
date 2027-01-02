import type { Drive } from './drive'
import { GARBAGE_TONES } from './garbage'
import { cabin, wheels } from './lorry'
import type { Model, Tones } from './model'
import { model } from './parts'

export const CLEANER: Drive = {
  length: 62,
  width: 21,
  speed: 165,
  offroad: 60,
  power: 80,
  radius: 40,
}
/** Where its yellow light is: along and above the middle. */
export const CLEANER_LIGHT: [number, number] = [18, 26]

const { abs, floor, hypot } = Math

/** The sacks on the bed: along, across and how large. */
const SACKS = [
  [-24, -4, 5],
  [-23, 5, 4.6],
  [-14, 0, 5.4],
  [-13, -6, 3.6],
]

/**
 * The truck of the city cleaning: a small cabin, and a bed with a cage of wire, on which
 * lie sacks, green waste and a broom.
 */
const truck = (driven: boolean): Model => {
  const cab = cabin(driven, 12, 29, 24.5, 0)
  return model(72, 25, 36, (x, y, z) => {
    const b = abs(y),
      c = cab(x, y, z) ?? wheels(x, b, z, [21, -17])
    if (c) return c
    if (
      abs(x - CLEANER_LIGHT[0]) < 1.5 &&
      b > 4 &&
      b < 7 &&
      z >= 24.5 &&
      z < 27
    )
      return z < 25 ? 'black' : 'amber'
    if (x > -31 && x < 10.5 && b < 10.4) {
      if (z >= 9 && z < 10.6) return 'black'
      const rear = x < -30,
        rim = b > 9.5 || rear || x > 9.6
      // The sides of the bed
      if (rim && z >= 10.6 && z < 16.5) {
        if (rear && z < 13) return b > 7 ? 'rear' : b < 3 ? 'plate' : 'paint'
        if (z > 12.6 && z < 14.6) return 'band'
        return (x + 62) % 10 < 0.8 ? 'seam' : 'paint'
      }
      // The cage above them
      if (rim && z >= 16.5 && z < 24)
        return z > 23.2 ||
          (x + 62) % 10 < 1 ||
          (rear && b % 5 < 0.8) ||
          abs(z - 20) < 0.5 ||
          floor(x + y + 90) % 5 === 0
          ? 'steel'
          : undefined
      if (!rim) {
        for (const [u, v, r] of SACKS)
          if (hypot(x - u, y - v, (z - 15) * 0.8) < r)
            return z > 18.4 ? 'lid' : 'bin'
        if (x > -6 && x < 7 && z >= 10.6 && z < 15 && b < 8) return 'leaf'
        if (abs(y - 7) < 0.6 && z > 14 && z < 15.2 && x > -28) return 'log'
      }
    }
    return b < 5 && x > -30 && x < 12 && z > 5.5 && z < 9 ? 'black' : undefined
  })
}

export const cleaner = { empty: truck(false), driven: truck(true) }

export const CLEANER_TONES: Record<string, Tones> = {
  ...GARBAGE_TONES,
  leaf: ['#7a9a3c', '#5f7f2f', '#4c6b2a'],
  log: ['#b98a58', '#98683c', '#74492a'],
}
