import { M } from './map'

/** The map is drawn with two pixels per unit. */
export const PX = 2
/** The furthest view shows about so many metres on the longer side of the screen. */
const FIELD = 300

/** One step of the zoom. */
export interface Zoom {
  /** Pixels of the art that one pixel of the reduced picture stands for. */
  coarse: number
  /** Pixels of the screen for one pixel of the picture; always whole. */
  size: number
}

/**
 * The steps from near to far for a screen of this size. Each shows twice as
 * much as the one before. Larger pixels shrink first; pixels as small as those
 * of the page (`ratio`) stay so, and the art is reduced instead.
 */
export function zooms(width: number, height: number, ratio: number): Zoom[] {
  const near = Math.max(
      1,
      Math.round(Math.max(width / 640, height / 420) / PX),
    ),
    least = Math.min(near, Math.max(1, Math.round(ratio))),
    steps: Zoom[] = [{ coarse: 1, size: near }]
  for (;;) {
    const { coarse, size } = steps.at(-1)!,
      metres = ((Math.max(width, height) / size) * coarse) / PX / M
    if (metres >= FIELD || coarse >= 16) return steps
    steps.push(
      size % 2 === 0 && size / 2 >= least
        ? { coarse, size: size / 2 }
        : { coarse: coarse * 2, size },
    )
  }
}
