import type { Model, Tones } from './model'
import { model } from './parts'

const { abs, hypot, max } = Math

/** Two bogies with small wheels, and the buffers at both ends. */
const under = (x: number, b: number, z: number, half: number) => {
  for (const at of [half - 20, half - 9, -half + 9, -half + 20]) {
    const r = hypot(x - at, z - 3.6)
    if (r < 3.6 && b > 5 && b < 7.4) return r < 1.4 ? 'chrome' : 'tyre'
  }
  if (abs(abs(x) - half + 14.5) < 10 && b > 7 && b < 8.4 && z > 2.6 && z < 5)
    return 'black'
  if (
    abs(x) > half &&
    abs(x) < half + 2.4 &&
    abs(b - 6) < 1.4 &&
    z > 6 &&
    z < 8.6
  )
    return 'black'
  return abs(x) < half - 1 && b < 6 && z > 4.6 && z < 7 ? 'black' : undefined
}

/** A coach of the regional train; at one end it may have a driver's cab. */
export const coach = (end: -1 | 0 | 1): Model =>
  model(128, 26, 34, (x, y, z) => {
    const b = abs(y),
      half = 61,
      ahead = end ? x * end : 0,
      low = under(x, b, z, half - (end ? 3 : 0))
    if (low) return low
    if (z < 5 || z > 31 || b > 11.4) return undefined
    const tip = end ? half + 1 - max(0, z - 13) * 0.55 : half
    if (abs(x) > half + 1 || (end && ahead > tip) || (!end && abs(x) > half))
      return undefined
    if (end && ahead > half - 4 && b > 11.4 - (ahead - half + 4) * 0.7)
      return undefined
    // Roof with boxes for air
    if (z > 28) {
      if (b > 10.4 - (z - 28) * 0.6) return undefined
      if (z > 30)
        return b < 6 && (abs(x) < 14 || abs(abs(x) - 36) < 8)
          ? 'roof'
          : undefined
      return 'roof'
    }
    if (end && ahead > tip - 1.6) {
      if (z > 15 && z < 25)
        return b > 9.4 ? 'black' : z > 22 ? 'glint' : 'glass'
      if (z > 25 && z < 27.6 && b < 6)
        return ((y * 2 + 60) | 0) % 4 ? 'reel' : 'black'
      if (b > 6 && b < 9 && z > 9.5 && z < 12) return 'lamp'
      return z < 8 ? 'black' : 'paint'
    }
    if (b < 10.6) return 'black'
    if (z < 7) return 'black'
    const door = abs(abs(x) - 24) < 5.4
    if (door) {
      const from = abs(abs(x) - 24)
      if (from > 4.8 || from < 0.4 || z > 25) return 'black'
      return z > 14 && z < 23 && from > 1.2 && from < 4
        ? z > 20.5
          ? 'glint'
          : 'glass'
        : 'white'
    }
    if (z > 14.5 && z < 23.5 && abs(x) < (end && ahead > 0 ? 50 : 57)) {
      if ((x + 200) % 11 < 1) return 'black'
      return z > 21 ? 'glint' : 'glass'
    }
    return z > 24.6 && z < 26.4
      ? 'white'
      : z > 8.5 && z < 10
        ? 'white'
        : 'paint'
  })

/** An electric engine with a cab at both ends and its pantograph up. */
export const engine: Model = model(112, 26, 44, (x, y, z) => {
  const b = abs(y),
    a = abs(x),
    half = 52,
    low = under(x, b, z, half)
  if (low) return low
  // The pantograph touches the wire.
  const p = x - 26
  if (z >= 30 && z < 42) {
    if (z > 40.6 && abs(p) < 1.2 && b < 9) return 'black'
    const knee = z < 36 ? -(z - 30) * 1.4 : -8.4 + (z - 36) * 1.7
    if (abs(p - knee) < 0.9 && abs(b - (41 - z) * 0.35) < 0.8) return 'reel'
  }
  if (z < 5 || b > 11.4 || a > half - max(0, z - 15) * 0.5) return undefined
  if (z > 28) return z < 30.4 && b < 9 ? 'roof' : undefined
  if (a > half - max(0, z - 15) * 0.5 - 1.5) {
    if (z > 16.5 && z < 24.5)
      return b > 9.6 ? 'black' : z > 22 ? 'glint' : 'glass'
    if (b > 6 && b < 9 && z > 9 && z < 12) return x > 0 ? 'lamp' : 'rear'
    return z < 8 ? 'black' : z > 12.6 && z < 14.4 ? 'white' : 'paint'
  }
  if (b < 10.6) return 'black'
  if (z < 8) return 'black'
  if (a > 38 && a < 43 && z > 17 && z < 24) return z > 21.5 ? 'glint' : 'glass'
  if (abs(a - 34) < 0.5 || abs(a - 45) < 0.4) return 'seam'
  if (a < 30 && z > 19 && z < 25)
    return (a + 0.5) % 7.5 < 1
      ? 'paint'
      : ((z * 1.6) | 0) % 2
        ? 'black'
        : 'shade'
  return z > 12.6 && z < 14.4 ? 'white' : 'paint'
})

/** An open wagon full of coal, sand or scrap. */
export const hopper = (load: string, dark: string): Model =>
  model(92, 26, 30, (x, y, z) => {
    const b = abs(y),
      a = abs(x),
      half = 42,
      low = under(x, b, z, half)
    if (low) return low
    if (a > half || b > 11 || z < 7) return undefined
    if (z < 21) {
      if (a > half - 1 || b > 10)
        return z > 19.8 || z < 8 || (a + 3) % 9 < 1 ? 'seam' : 'paint'
      if (z < 9) return 'black'
    }
    const top =
      20 + 6 * (1 - (((x + 200) % 28) / 14 - 1) ** 2) * (1 - (y / 11) ** 2)
    if (a < half - 1 && b < 10 && z < top) {
      const lump =
        (((x * 1.5) | 0) * 7 + ((y * 1.5) | 0) * 5 + ((z * 2) | 0) * 3) % 4
      return lump ? load : dark
    }
    return undefined
  })

/** A flat wagon with two containers, or one long one. */
export const flat = (first: string, second: string): Model =>
  model(98, 26, 34, (x, y, z) => {
    const b = abs(y),
      half = 45,
      low = under(x, b, z, half)
    if (low) return low
    if (abs(x) < half && b < 11 && z >= 7 && z < 9) return 'seam'
    if (z < 9 || z >= 29.5 || b > 10.4 || abs(x) > 43 || abs(x) < 1)
      return undefined
    const tone = x > 0 ? first : second,
      in20 = abs(abs(x) - 22)
    if (in20 > 21) return undefined
    if (in20 > 20 || z < 10 || z > 28.4) return tone
    if (b > 9.8 || z > 28)
      return ((abs(x) * 2) | 0) % 4 < 1 && b > 9.8 ? `${tone}Dark` : tone
    return b > 9 || in20 > 20 ? tone : 'black'
  })

/** Logs between posts. */
export const logs: Model = model(92, 26, 30, (x, y, z) => {
  const b = abs(y),
    half = 42,
    low = under(x, b, z, half)
  if (low) return low
  if (abs(x) < half && b < 11 && z >= 7 && z < 9) return 'paint'
  if (
    b > 10 &&
    b < 11.2 &&
    abs(x) < half &&
    z < 25 &&
    z >= 9 &&
    (abs(x) + 6) % 13 < 1.4
  )
    return 'paint'
  if (abs(abs(x) - 21) > 18.5) return undefined
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - (row % 2); i++) {
      const cy = (i - (3 - (row % 2)) / 2) * 5,
        r = hypot(y - cy, z - 11.6 - row * 4.3)
      if (r < 2.6)
        return abs(abs(x) - 21) > 17.8
          ? r < 1.2
            ? 'wood'
            : 'ring'
          : r > 2 && ((x * 0.7 + i * 3 + row) | 0) % 5 === 0
            ? 'barkDark'
            : 'bark'
    }
  return undefined
})

/** A tank wagon. */
export const tank: Model = model(92, 26, 32, (x, y, z) => {
  const b = abs(y),
    a = abs(x),
    half = 42,
    low = under(x, b, z, half)
  if (low) return low
  if (a < half && b < 8 && z >= 7 && z < 9) return 'seam'
  const r = hypot(y, z - 18)
  if (r < 10 - max(0, a - 36) * 1.1 && a < 40)
    return a % 13 < 0.9
      ? 'seam'
      : abs(z - 17) < 1.6 && a < 30
        ? 'band'
        : 'paint'
  if (hypot(x, y) < 3 && z < 30 && z > 20) return 'black'
  if (b < 3 && a < 34 && z >= 28 && z < 28.8)
    return b > 2 ? 'chrome' : undefined
  return undefined
})

/** A steam engine with a tall chimney, a boiler and three driving wheels on each side. */
export const steamer: Model = model(108, 26, 40, (x, y, z) => {
  const b = abs(y)
  // Big red wheels below the boiler, small ones in front and below the cab
  for (const at of [-18, -1, 16]) {
    const r = hypot(x - at, z - 7.6)
    if (r < 7.6 && b > 6 && b < 8.4)
      return r > 6.4
        ? 'chrome'
        : r < 1.8 || abs((x - at) * (z - 7.6)) < 2.6
          ? 'spoke'
          : 'black'
  }
  for (const at of [32, 43, -36]) {
    const r = hypot(x - at, z - 4)
    if (r < 4 && b > 6 && b < 8.4)
      return r > 3 ? 'chrome' : r < 1.4 ? 'spoke' : 'black'
  }
  // The rod that joins the wheels, and the cylinder that drives it
  if (b > 8.4 && b < 9.6 && abs(z - 6) < 1 && x > -19 && x < 30) return 'steel'
  if (x > 29 && x < 42 && hypot(b - 9, z - 8) < 3.4)
    return x > 40.6 ? 'chrome' : 'paint'
  if (x > 49 && x < 51.6 && z > 4.5 && z < 8 && b < 10.6) return 'spoke'
  if (x > 51.6 && x < 54 && abs(b - 6) < 1.4 && z > 5 && z < 7.6) return 'black'
  // Lamps above the buffers, and one in front of the chimney
  if (x > 49 && x < 52 && hypot(b - 7.4, z - 10) < 1.7) return 'lamp'
  if (x > 47 && x < 50 && hypot(y, z - 27.4) < 1.8) return 'lamp'
  if (z > 7 && z < 9 && x > -50 && x < 50 && b < 6) return 'spoke'
  // The plate along the boiler
  if (z >= 13.4 && z < 14.8 && x > -26 && x < 48 && b < 11)
    return b > 10 ? 'spoke' : 'paint'
  // The boiler with its bands, and the smoke box in front
  const r = hypot(y, z - 20)
  if (x > -27 && x < 46 && r < 7.6)
    return x > 45 && r < 5.6
      ? r < 1.6
        ? 'brass'
        : 'black'
      : x > 33
        ? 'black'
        : abs(x - 31.6) < 0.8 || abs(x - 14) < 0.7 || abs(x + 6) < 0.7
          ? 'brass'
          : 'paint'
  // Chimney, steam dome and sand box
  const pipe = hypot(x - 39, y)
  if (z > 26 && z < 38 && pipe < (z > 35 ? 4.2 : 3))
    return z > 37 && pipe < 2.6
      ? 'soot'
      : z > 34.6 && z < 36
        ? 'brass'
        : 'black'
  if (hypot(x - 20, y) < 4.2 - max(0, z - 29) * 0.8 && z > 25 && z < 32)
    return 'brass'
  if (abs(x - 3) < 5 && b < 4 - max(0, z - 28) * 0.8 && z > 25 && z < 30)
    return 'paint'
  if (hypot(x + 20, y) < 1.2 && z > 25 && z < 31) return 'brass'
  // The cab, open at the rear
  if (x > -49 && x < -26 && z > 8 && z < 34) {
    if (z > 31) return b < 12 - (z - 31) * 1.6 ? 'black' : undefined
    if (b > 11.2) return undefined
    if (b > 10) {
      if (x < -42 && z > 18) return z > 29 ? 'paint' : undefined
      return z > 20 && z < 27 && x > -40 && x < -30
        ? z > 25
          ? 'glint'
          : 'glass'
        : z > 15 && z < 16.4
          ? 'brass'
          : 'paint'
    }
    if (x > -27.4) return z > 22 && b > 5 && b < 9 ? 'glass' : 'paint'
    return z < 10 ? 'black' : x > -32 && z < 20 && b < 5 ? 'fire' : undefined
  }
  return undefined
})

/** The tender with coal for the steam engine. */
export const tender: Model = model(62, 26, 32, (x, y, z) => {
  const b = abs(y),
    a = abs(x),
    half = 27
  for (const at of [-16, 0, 16]) {
    const r = hypot(x - at, z - 4.4)
    if (r < 4.4 && b > 6 && b < 8.4)
      return r > 3.4 ? 'chrome' : r < 1.5 ? 'spoke' : 'black'
  }
  if (a < half && b < 8 && z > 6 && z < 9) return 'spoke'
  if (x < 1 - half && x > -half - 2.4 && abs(b - 6) < 1.4 && z > 5.6 && z < 8)
    return 'black'
  if (a > half || b > 11 || z < 9) return undefined
  if (z < 23) {
    if (a > half - 1.2 || b > 9.8)
      return z > 21.8 || (z > 11 && z < 12.2) ? 'brass' : 'paint'
    if (z < 11) return 'black'
  }
  // A heap of coal that falls towards the cab
  const top = 21 + 6 * (1 - ((x + 6) / 24) ** 2) * (1 - (y / 11) ** 2)
  if (b < 9.8 && a < half - 1 && z < top)
    return (((x * 1.5) | 0) * 7 + ((y * 1.5) | 0) * 5 + ((z * 2) | 0) * 3) % 4
      ? 'coal'
      : 'coalDark'
  return undefined
})

/** An old coach with a platform at both ends and a round roof. */
export const oldCoach: Model = model(106, 26, 34, (x, y, z) => {
  const b = abs(y),
    a = abs(x),
    half = 49,
    low = under(x, b, z, half)
  if (low) return low
  if (z > 27.4) {
    if (a > half || z > 31.6 - (b / 11.8) ** 2 * 4) return undefined
    return b < 11.8 ? 'roof' : undefined
  }
  if (a > half || z < 7) return undefined
  if (z < 8.6) return b < 11 ? 'black' : undefined
  if (a > 41) {
    // The open platforms: a railing, and posts that carry the roof
    if (a > half - 1.2 && b > 9.6 && b < 10.8) return 'black'
    if (z < 16 && a > half - 1.2 && b < 10.8)
      return z > 15 || (y + 30) % 3 < 1 ? 'black' : undefined
    return undefined
  }
  if (b > 11) return undefined
  if (a > 40) return b < 3 && z < 24 ? 'wood' : 'paint'
  if (b < 10.2) return 'black'
  if (z > 15.4 && z < 23.6 && (x + 205) % 10 > 3)
    return z > 21.4 ? 'glint' : 'glass'
  if (z > 24.6 && z < 25.8) return 'band'
  if (z > 12.6 && z < 13.6) return 'band'
  return z < 12.6 && (x + 205) % 5 < 0.6 ? 'seam' : 'paint'
})

const STEEL: Tones = ['#a4aab4', '#8a909c', '#6c727e'],
  regio: Record<string, Tones> = {
    paint: ['#f0503a', '#d42a20', '#9a1c16'],
    roof: STEEL,
  },
  loco: Record<string, Tones> = {
    paint: ['#4a8ad8', '#2c66b4', '#1e4882'],
    seam: ['#1e4882', '#1e4882', '#1e4882'],
    roof: STEEL,
  },
  brown: Record<string, Tones> = {
    paint: ['#b0603c', '#8f4a2c', '#68341e'],
    seam: ['#68341e', '#68341e', '#68341e'],
    coal: ['#4a4850', '#34323a', '#24222a'],
    coalDark: ['#2c2a32', '#24222a', '#1a1820'],
    sand: ['#f0d088', '#dcb868', '#b8924a'],
    sandDark: ['#d8b46a', '#c49c50', '#a07c3a'],
    bark: ['#9a6a40', '#7c5230', '#5a3a20'],
    barkDark: ['#7c5230', '#5f3e24', '#442a16'],
    ring: ['#e8c890', '#d8b070', '#b88c50'],
  },
  steam: Record<string, Tones> = {
    paint: ['#4a4c58', '#30323c', '#22232c'],
    spoke: ['#ee5a40', '#cc3424', '#962018'],
    brass: ['#ffe08a', '#e0ac3c', '#a87820'],
    soot: ['#16151a', '#16151a', '#16151a'],
    fire: ['#ffc060', '#ff8a30', '#d85a1c'],
    coal: ['#4a4850', '#34323a', '#24222a'],
    coalDark: ['#2c2a32', '#24222a', '#1a1820'],
  },
  green: Record<string, Tones> = {
    paint: ['#5a8a58', '#3c6a42', '#284a30'],
    seam: ['#284a30', '#284a30', '#1e3a26'],
    band: ['#f0d890', '#dcb85c', '#a8863c'],
    roof: ['#8a8890', '#6e6c76', '#54525c'],
  },
  grey: Record<string, Tones> = {
    paint: ['#d8dce2', '#b4bac4', '#8a909c'],
    seam: ['#8a909c', '#8a909c', '#8a909c'],
    band: ['#f0a030', '#e08a1c', '#a86412'],
    c1: ['#4aa0a8', '#2c8088', '#1e5c64'],
    c1Dark: ['#2c8088', '#236a72', '#184a50'],
    c2: ['#f0903c', '#d8741e', '#a05210'],
    c2Dark: ['#d8741e', '#b86016', '#84420c'],
    c3: ['#5a78b8', '#3f5a94', '#2f4574'],
    c3Dark: ['#3f5a94', '#34497a', '#25355a'],
  }

/** One wagon: what it looks like and how much of the track it takes. */
export interface Wagon {
  model: Model
  colours: Record<string, Tones>
  long: number
}
const wagon = (
  model: Model,
  colours: Record<string, Tones>,
  long: number,
): Wagon => ({ model, colours, long })

/** The trains, from the front to the rear. */
export const PASSENGER: Wagon[] = [
  wagon(coach(1), regio, 125),
  wagon(coach(0), regio, 125),
  wagon(coach(-1), regio, 125),
]
export const FREIGHT: Wagon[] = [
  wagon(engine, loco, 110),
  wagon(hopper('coal', 'coalDark'), brown, 92),
  wagon(flat('c1', 'c2'), grey, 98),
  wagon(logs, brown, 92),
  wagon(tank, grey, 92),
  wagon(hopper('sand', 'sandDark'), brown, 92),
  wagon(flat('c3', 'c1'), grey, 98),
]
const old = wagon(oldCoach, green, 100)
export const STEAM: Wagon[] = [
  wagon(steamer, steam, 103),
  wagon(tender, steam, 56),
  old,
  old,
  old,
  old,
]
/** The top of the chimney: so far before the middle of the engine, and so high. */
export const CHIMNEY = { along: 39, up: 38 }
