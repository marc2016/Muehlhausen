/** Red, green and blue, each from 0 to 255. */
export type Light = readonly [number, number, number]

/** Where Unna-Mühlhausen lies, in degrees. */
const NORTH = 51.55
const EAST = 7.74

const RAD = Math.PI / 180

/** Is it summer time in Germany? `clock` holds the local time in its UTC fields. */
function summerTime(clock: Date): boolean {
  const last = (month: number, hour: number) => {
    const end = new Date(Date.UTC(clock.getUTCFullYear(), month, 31, hour))
    return end.getTime() - end.getUTCDay() * 864e5
  }
  // March and October both have 31 days; the clocks change on their last Sunday.
  return +clock >= last(2, 2) && +clock < last(9, 3)
}

/**
 * How high the sun stands over the village, in degrees; below 0 it has set. And where:
 * 90 degrees is the east, 180 the south and 270 the west.
 */
export function sunAt(clock: Date): { height: number; azimuth: number } {
  const start = Date.UTC(clock.getUTCFullYear(), 0, 1),
    hours = (+clock - start) / 36e5 - (summerTime(clock) ? 2 : 1),
    // The usual approximation, good to a few minutes.
    b = (360 / 365) * (hours / 24 - 80) * RAD,
    early = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b),
    declination = 23.45 * Math.sin(b) * RAD,
    turn = (15 * (hours + early / 60 - 12) + EAST) * RAD
  return {
    height:
      Math.asin(
        Math.sin(NORTH * RAD) * Math.sin(declination) +
          Math.cos(NORTH * RAD) * Math.cos(declination) * Math.cos(turn),
      ) / RAD,
    azimuth:
      180 +
      Math.atan2(
        Math.sin(turn),
        Math.cos(turn) * Math.sin(NORTH * RAD) -
          Math.tan(declination) * Math.cos(NORTH * RAD),
      ) /
        RAD,
  }
}

/** Only how high. */
export const sunHeight = (clock: Date) => sunAt(clock).height

/** The light under the open sky by the height of the sun, from the highest down. */
const SKY: [height: number, light: Light][] = [
  [6, [255, 255, 255]],
  [1, [255, 226, 190]],
  [-2, [214, 170, 172]],
  [-5, [128, 122, 172]],
  [-8, [72, 82, 136]],
]

export function lightOf(height: number): { light: Light; night: number } {
  let light = SKY[0][1]
  for (let i = 1; i < SKY.length; i++) {
    const [above, a] = SKY[i - 1],
      [below, b] = SKY[i],
      part = Math.max(0, Math.min(1, (above - height) / (above - below)))
    if (part > 0)
      light = a.map((v, c) => v + (b[c] - v) * part) as unknown as Light
  }
  return { light, night: Math.max(0, Math.min(1, -height / 6)) }
}
