import type { Drive } from './drive'
import type { Model } from './model'
import { near, rider } from './rider'

export const BICYCLE: Drive = {
  length: 28,
  width: 8,
  speed: 165,
  offroad: 85,
  power: 90,
  radius: 14,
  light: true,
}

const frame = (x: number, y: number, z: number) => {
  const b = Math.abs(y)
  for (const at of [-8.5, 8.5]) {
    const r = Math.hypot(x - at, z - 6)
    if (b < 0.8 && r > 4.6 && r < 6) return 'tyre'
    if (b < 0.5 && r < 1) return 'chrome'
    // Spokes, which let the ground through
    if (
      b < 0.3 &&
      r < 4.6 &&
      ((Math.atan2(z - 6, x - at) * 4 + 20) | 0) % 3 === 0
    )
      return 'chrome'
  }
  if (b < 0.8) {
    const tubes: [number, number, number, number][] = [
      [-8.5, 6, -1, 5.5],
      [-8.5, 6, -3, 11.5],
      [-1, 5.5, -3.5, 13],
      [-1, 5.5, 6.3, 12],
      [-3, 11.5, 6, 13],
      [8.5, 6, 6, 14.5],
    ]
    if (tubes.some((t) => near(x, z, ...t, 0.8))) return 'paint'
  }
  if (b < 1.6 && x > -6 && x < -1.5 && z > 13 && z < 14.4) return 'black'
  if (b < 4.8 && Math.abs(x - 5.6) < 0.8 && z > 14.4 && z < 15.6)
    return b > 3 ? 'black' : 'chrome'
  if (b < 0.9 && Math.abs(x - 7.6) < 0.8 && Math.abs(z - 13) < 1) return 'lamp'
  if (b < 0.9 && x < -12 && x > -14.6 && Math.abs(z - 10) < 0.8) return 'rear'
  return undefined
}

const size = { length: 32, width: 14, height: 36 }

export const bicycle: Model = { ...size, height: 18, at: frame }

/** One picture for each quarter turn of the pedals. */
export const riding: Model[] = [0, 1, 2, 3].map((quarter) => {
  const turn = (quarter * Math.PI) / 2,
    foot = (side: number): [number, number] => [
      2.5 + Math.cos(turn + side) * 2.6,
      3.2 - Math.sin(turn + side) * 2.6,
    ]
  return {
    ...size,
    at: (x, y, z) =>
      rider(x, y, z, {
        x: -3.2,
        z: 14.4,
        feet: [foot(0), foot(Math.PI)],
        hands: [5.4, 15.8],
      }) ?? frame(x, y, z),
  }
})
