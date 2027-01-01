import { wrap } from './drive'

type Point = readonly [number, number]

/** Streets are looked up in squares of this size, in metres. */
const CELL = 24
/** So far from its middle line, in metres, a street still leads a vehicle. */
const REACH = 7
/** A main road is wider. */
const WIDE = 12
/** The street leads whoever steers at most this far away from its direction. */
const CONE = 0.62
/** So far from the middle, in units, a vehicle is turned back towards it. */
const LANE = 14
const BACK = 0.3

interface Piece {
  ax: number
  ay: number
  /** Its direction, and how long it is. */
  u: number
  v: number
  length: number
  main: boolean
}

/**
 * Knows where the streets lead. Streets of a real village run in any direction, and
 * keys only know eight: with this, whoever steers roughly along a street follows it.
 */
export class Guide {
  private readonly cells = new Map<number, Piece[]>()
  private readonly unit: number

  /** Lines are in metres, as in the map; `unit` is how many units a metre has. */
  constructor(
    streets: readonly (readonly Point[])[],
    main: readonly (readonly Point[])[],
    unit: number,
  ) {
    this.unit = unit
    const add = (line: readonly Point[], isMain: boolean) => {
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1],
          [bx, by] = line[i],
          length = Math.hypot(bx - ax, by - ay)
        if (!length) continue
        const piece: Piece = {
          ax,
          ay,
          u: (bx - ax) / length,
          v: (by - ay) / length,
          length,
          main: isMain,
        }
        const reach = isMain ? WIDE : REACH
        for (
          let cx = Math.floor((Math.min(ax, bx) - reach) / CELL);
          cx <= Math.floor((Math.max(ax, bx) + reach) / CELL);
          cx++
        )
          for (
            let cy = Math.floor((Math.min(ay, by) - reach) / CELL);
            cy <= Math.floor((Math.max(ay, by) + reach) / CELL);
            cy++
          ) {
            const key = cx * 65536 + cy,
              list = this.cells.get(key)
            if (list) list.push(piece)
            else this.cells.set(key, [piece])
          }
      }
    }
    for (const line of main) add(line, true)
    for (const line of streets) add(line, false)
  }

  /** The pieces of streets that reach the place (x, y), given in metres. */
  private *at(x: number, y: number) {
    const key = Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)
    for (const piece of this.cells.get(key) ?? []) {
      const dx = x - piece.ax,
        dy = y - piece.ay,
        along = Math.max(
          0,
          Math.min(piece.length, dx * piece.u + dy * piece.v),
        ),
        px = dx - piece.u * along,
        py = dy - piece.v * along,
        far = Math.hypot(px, py)
      if (far > (piece.main ? WIDE : REACH)) continue
      // To the right of its direction the side is positive.
      yield { piece, far, side: dy * piece.u - dx * piece.v }
    }
  }

  /** Is this a main road, where vehicles may go at full speed? In units. */
  fast(x: number, y: number) {
    for (const { piece } of this.at(x / this.unit, y / this.unit))
      if (piece.main) return true
    return false
  }

  /**
   * The direction to steer to at (x, y), in units, for whoever wants to go to
   * (dx, dy): that of the street, if one leads roughly there, and a little back
   * towards its middle. Else the wanted direction itself.
   */
  along(x: number, y: number, dx: number, dy: number): [number, number] {
    const push = Math.hypot(dx, dy)
    if (push < 0.15) return [dx, dy]
    const wanted = Math.atan2(dy, dx)
    let best: number | undefined,
      least = CONE
    for (const { piece, side } of this.at(x / this.unit, y / this.unit)) {
      const line = Math.atan2(piece.v, piece.u)
      for (const [angle, right] of [
        [line, side],
        [line + Math.PI, -side],
      ]) {
        const off = Math.abs(wrap(angle - wanted))
        if (off >= least) continue
        least = off
        // Back towards the middle line, the more the further away.
        const units = right * this.unit,
          back =
            Math.abs(units) > LANE
              ? -Math.sign(units) *
                Math.min(BACK, (Math.abs(units) - LANE) / 60)
              : 0
        best = angle + back
      }
    }
    if (best === undefined) return [dx, dy]
    return [Math.cos(best) * push, Math.sin(best) * push]
  }
}
